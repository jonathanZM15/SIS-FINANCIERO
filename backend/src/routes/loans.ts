import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const createLoanSchema = z.object({
  persona: z.string().min(1),
  monto: z.number().positive(),
  direccion: z.enum(['dado', 'recibido']).optional().default('dado'),
  fecha_prestamo: z.string().datetime(),
  fecha_devolucion_esperada: z.string().datetime().optional().nullable(),
  notas: z.string().optional(),
});

const updateLoanSchema = z.object({
  persona: z.string().min(1).optional(),
  monto: z.number().positive().optional(),
  monto_pagado: z.number().min(0).optional(),
  direccion: z.enum(['dado', 'recibido']).optional(),
  fecha_prestamo: z.string().datetime().optional(),
  fecha_devolucion_esperada: z.string().datetime().optional().nullable(),
  estado: z.enum(['pendiente', 'pagado', 'parcial']).optional(),
  notas: z.string().optional(),
});

export default async function loansRoutes(fastify: FastifyInstance) {
  fastify.addHook('preValidation', fastify.authenticate);

  fastify.get('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const querySchema = z.object({
      estado: z.enum(['pendiente', 'pagado', 'parcial']).optional(),
    });

    const { estado } = querySchema.parse(request.query);

    const loans = await fastify.prisma.loan.findMany({
      where: {
        user_id: user.id,
        ...(estado ? { estado } : {}),
      },
      orderBy: { created_at: 'desc' },
    });
    return loans;
  });

  fastify.post('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    try {
      const data = createLoanSchema.parse(request.body);
      const loan = await fastify.prisma.loan.create({
        data: {
          user_id: user.id,
          persona: data.persona,
          monto: data.monto,
          direccion: data.direccion,
          fecha_prestamo: new Date(data.fecha_prestamo),
          fecha_devolucion_esperada: data.fecha_devolucion_esperada ? new Date(data.fecha_devolucion_esperada) : null,
          monto_pagado: 0,
          estado: 'pendiente',
          notas: data.notas,
        }
      });
      return reply.code(201).send(loan);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ error: 'Validation error', details: error.issues });
      }
      throw error;
    }
  });

  fastify.patch('/:id', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const { id } = request.params as { id: string };
    
    try {
      const data = updateLoanSchema.parse(request.body);
      
      const existing = await fastify.prisma.loan.findUnique({ where: { id } });
      if (!existing || existing.user_id !== user.id) {
        return reply.code(404).send({ error: 'Loan not found' });
      }

      // Validaciones adicionales de negocio
      let nuevoEstado = data.estado || existing.estado;
      let nuevoMontoPagado = data.monto_pagado !== undefined ? data.monto_pagado : Number(existing.monto_pagado);
      const montoTotal = data.monto !== undefined ? data.monto : Number(existing.monto);

      // Si nos pasan un nuevo monto pagado, ajustar estado automáticamente si no se proveyó
      if (data.monto_pagado !== undefined && !data.estado) {
        if (data.monto_pagado >= montoTotal) {
          nuevoEstado = 'pagado';
          nuevoMontoPagado = montoTotal; // No permitir sobrepagos lógicos
        } else if (data.monto_pagado > 0) {
          nuevoEstado = 'parcial';
        } else {
          nuevoEstado = 'pendiente';
        }
      } 
      // Si nos pasan estado explícito pero no monto, inicializar monto según el estado (comodidad de UI rápida)
      else if (data.estado && data.monto_pagado === undefined) {
        if (data.estado === 'pagado') {
          nuevoMontoPagado = montoTotal;
        } else if (data.estado === 'pendiente') {
          nuevoMontoPagado = 0;
        }
        // Si mandan estado parcial explícito pero sin monto, asumimos que no cambia el monto (solo cambian el estado, lo cual es raro pero posible)
      }

      const updateData: any = {
        ...data,
        estado: nuevoEstado,
        monto_pagado: nuevoMontoPagado,
      };

      if (data.fecha_prestamo) updateData.fecha_prestamo = new Date(data.fecha_prestamo);
      if (data.fecha_devolucion_esperada !== undefined) {
        updateData.fecha_devolucion_esperada = data.fecha_devolucion_esperada ? new Date(data.fecha_devolucion_esperada) : null;
      }

      const loan = await fastify.prisma.loan.update({
        where: { id },
        data: updateData,
      });
      return loan;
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

    const existing = await fastify.prisma.loan.findUnique({ where: { id } });
    if (!existing || existing.user_id !== user.id) {
      return reply.code(404).send({ error: 'Loan not found' });
    }

    if (existing.estado === 'parcial' || existing.estado === 'pagado' || Number(existing.monto_pagado) > 0) {
      return reply.code(400).send({ error: 'No se puede eliminar un préstamo que ya tiene abonos. Debes cambiar su estado a pendiente y monto pagado a 0 primero si fue un error.' });
    }

    await fastify.prisma.loan.delete({ where: { id } });
    return reply.code(204).send();
  });
}
