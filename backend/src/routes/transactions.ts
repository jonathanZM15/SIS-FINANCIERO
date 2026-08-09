import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const createTransactionSchema = z.object({
  transaction_type_id: z.string().uuid(),
  income_source_id: z.string().uuid().optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
  loan_id: z.string().uuid().optional().nullable(),
  savings_goal_id: z.string().uuid().optional().nullable(),
  monto: z.number().or(z.string()),
  moneda: z.string().default('USD'),
  fecha: z.string().datetime().or(z.date()),
  descripcion: z.string().optional().nullable(),
  es_recurrente: z.boolean().default(false),
  metadata: z.record(z.string(), z.any()).optional().nullable(),
  origen: z.string().default('web'),
  evidencia_url: z.string().url().optional().nullable(),
  estado: z.string().default('CONFIRMADO'),
});

const updateTransactionSchema = createTransactionSchema.partial();

interface SchemaField {
  name: string;
  type: string;
  required?: boolean;
}

function validateMetadata(metadata: Record<string, any> | null | undefined, schemaJson: any): string | null {
  if (!Array.isArray(schemaJson) || schemaJson.length === 0) {
    if (metadata && Object.keys(metadata).length > 0) {
      return "Transaction type does not define any metadata fields, but metadata was provided.";
    }
    return null;
  }

  const meta = metadata || {};
  const schemaFields = schemaJson as SchemaField[];
  const allowedKeys = new Set(schemaFields.map(f => f.name));

  // 1. Check for extra fields
  for (const key of Object.keys(meta)) {
    if (!allowedKeys.has(key)) {
      return `Field '${key}' is not defined in the transaction type schema.`;
    }
  }

  // 2. Check for required fields and types
  for (const field of schemaFields) {
    const value = meta[field.name];
    
    if (field.required && (value === undefined || value === null || value === '')) {
      return `Field '${field.name}' is required.`;
    }

    if (value !== undefined && value !== null && value !== '') {
      if (field.type === 'number' && isNaN(Number(value))) {
        return `Field '${field.name}' must be a number.`;
      }
      if (field.type === 'string' && typeof value !== 'string') {
        return `Field '${field.name}' must be a string.`;
      }
      if (field.type === 'boolean' && typeof value !== 'boolean') {
        // Podríamos aceptar 'true'/'false' si queremos ser más laxos
        if (value !== 'true' && value !== 'false' && typeof value !== 'boolean') {
           return `Field '${field.name}' must be a boolean.`;
        }
      }
    }
  }

  return null; // Valid
}

export default async function transactionRoutes(fastify: FastifyInstance) {
  fastify.addHook('preValidation', fastify.authenticate);

  fastify.get('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const transactions = await fastify.prisma.transaction.findMany({
      where: { user_id: user.id },
      include: {
        category: true,
        income_source: true,
        transaction_type: true
      },
      orderBy: [
        { fecha: 'desc' },
        { created_at: 'desc' }
      ],
    });
    return transactions;
  });

  fastify.post('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    try {
      const data = createTransactionSchema.parse(request.body);
      
      // Verificar dependencias y recuperar esquema
      const type = await fastify.prisma.transactionType.findUnique({
        where: { id: data.transaction_type_id }
      });

      if (!type || type.user_id !== user.id) {
        return reply.code(400).send({ error: 'Invalid transaction_type_id' });
      }

      if (data.category_id) {
        const cat = await fastify.prisma.category.findUnique({ where: { id: data.category_id }});
        if (!cat || cat.user_id !== user.id) return reply.code(400).send({ error: 'Invalid category_id' });
      }

      if (data.income_source_id) {
        const source = await fastify.prisma.incomeSource.findUnique({ where: { id: data.income_source_id }});
        if (!source || source.user_id !== user.id) return reply.code(400).send({ error: 'Invalid income_source_id' });
      }

      if (data.loan_id) {
        const loan = await fastify.prisma.loan.findUnique({ where: { id: data.loan_id } });
        if (!loan || loan.user_id !== user.id) return reply.code(400).send({ error: 'Invalid loan_id' });
      }

      if (data.savings_goal_id) {
        const goal = await fastify.prisma.savingsGoal.findUnique({ where: { id: data.savings_goal_id } });
        if (!goal || goal.user_id !== user.id) return reply.code(400).send({ error: 'Invalid savings_goal_id' });
        // Check if deposit would exceed remaining amount
        const remaining = Number(goal.monto_objetivo) - Number(goal.monto_actual);
        const depositAmount = Number(data.monto);
        if (depositAmount > remaining) {
          return reply.code(400).send({ 
            error: `El monto máximo de depósito para esta meta es $${remaining.toFixed(2)}` 
          });
        }
      }

      // Validación estricta de metadata
      const validationError = validateMetadata(data.metadata, type.schema_json);
      if (validationError) {
        return reply.code(400).send({ error: 'Metadata validation failed', details: validationError });
      }

      const transaction = await fastify.prisma.$transaction(async (tx) => {
        const createdTx = await tx.transaction.create({
          data: {
            ...data,
            user_id: user.id,
            fecha: new Date(data.fecha),
            monto: Number(data.monto),
            metadata: data.metadata as any,
          }
        });

        if (data.loan_id) {
          const loan = await tx.loan.findUnique({ where: { id: data.loan_id } });
          if (loan) {
            const numericMonto = typeof data.monto === 'string' ? parseFloat(data.monto) : data.monto;
            
            // Si el préstamo es "dado", un ingreso (pago del deudor) suma al monto pagado.
            // Si el préstamo es "dado", un gasto (aumentarle deuda) resta al monto pagado (aunque usualmente no se usa así).
            // Simplificación: Siempre que haya una transacción asociada, suma al monto_pagado.
            const newMontoPagado = Number(loan.monto_pagado) + numericMonto;
            
            let nuevoEstado = loan.estado;
            if (newMontoPagado >= Number(loan.monto)) {
              nuevoEstado = 'pagado';
            } else if (newMontoPagado > 0) {
              nuevoEstado = 'parcial';
            } else {
              nuevoEstado = 'pendiente';
            }

            await tx.loan.update({
              where: { id: loan.id },
              data: {
                monto_pagado: newMontoPagado,
                estado: nuevoEstado
              }
            });
          }
        }

        if (data.savings_goal_id) {
          const goal = await tx.savingsGoal.findUnique({ where: { id: data.savings_goal_id } });
          if (goal) {
            const numericMonto = Number(data.monto);
            const newMontoActual = Number(goal.monto_actual) + numericMonto;
            await tx.savingsGoal.update({
              where: { id: goal.id },
              data: {
                monto_actual: newMontoActual,
                estado: newMontoActual >= Number(goal.monto_objetivo) ? 'completada' : 'activa'
              }
            });
          }
        }

        return createdTx;
      });

      return reply.code(201).send(transaction);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.issues });
      }
      throw error;
    }
  });

  fastify.put('/:id', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const { id } = request.params as { id: string };
    
    try {
      const data = updateTransactionSchema.parse(request.body);
      
      const existing = await fastify.prisma.transaction.findUnique({ where: { id } });
      if (!existing || existing.user_id !== user.id) {
        return reply.code(404).send({ error: 'Transaction not found' });
      }

      const typeId = data.transaction_type_id || existing.transaction_type_id;
      const type = await fastify.prisma.transactionType.findUnique({
        where: { id: typeId }
      });

      if (!type || type.user_id !== user.id) {
        return reply.code(400).send({ error: 'Invalid transaction_type_id' });
      }

      // Solo validar metadata si se envía en la petición, si no se envía, asumimos que no cambia.
      // Pero si se envía metadata, la validamos completamente contra el esquema.
      if (data.metadata !== undefined) {
        const validationError = validateMetadata(data.metadata, type.schema_json);
        if (validationError) {
          return reply.code(400).send({ error: 'Metadata validation failed', details: validationError });
        }
      }

      // Validar otras relaciones si se actualizan...
      if (data.category_id) {
        const cat = await fastify.prisma.category.findUnique({ where: { id: data.category_id }});
        if (!cat || cat.user_id !== user.id) return reply.code(400).send({ error: 'Invalid category_id' });
      }

      if (data.income_source_id) {
        const source = await fastify.prisma.incomeSource.findUnique({ where: { id: data.income_source_id }});
        if (!source || source.user_id !== user.id) return reply.code(400).send({ error: 'Invalid income_source_id' });
      }

      const updateData: any = { ...data };
      if (data.fecha) {
        updateData.fecha = new Date(data.fecha);
      }

      const transaction = await fastify.prisma.transaction.update({
        where: { id },
        data: updateData,
      });
      return transaction;
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.issues });
      }
      throw error;
    }
  });

  fastify.delete('/:id', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const { id } = request.params as { id: string };

    const existing = await fastify.prisma.transaction.findUnique({ where: { id } });
    if (!existing || existing.user_id !== user.id) {
      return reply.code(404).send({ error: 'Transaction not found' });
    }

    await fastify.prisma.transaction.delete({ where: { id } });
    return reply.code(204).send();
  });
}
