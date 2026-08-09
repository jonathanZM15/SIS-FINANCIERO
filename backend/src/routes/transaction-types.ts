import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const createTypeSchema = z.object({
  nombre: z.string().min(1),
  tipo: z.enum(['ingreso', 'gasto', 'prestamo', 'ahorro']).default('gasto'),
  schema_json: z.any(), // Podríamos validar que sea un JSON schema válido, por ahora aceptamos cualquier JSON
});

const updateTypeSchema = z.object({
  nombre: z.string().min(1).optional(),
  tipo: z.enum(['ingreso', 'gasto', 'prestamo', 'ahorro']).optional(),
  schema_json: z.any().optional(),
});

export default async function transactionTypeRoutes(fastify: FastifyInstance) {
  fastify.addHook('preValidation', fastify.authenticate);

  fastify.get('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const types = await fastify.prisma.transactionType.findMany({
      where: { user_id: user.id },
      orderBy: { created_at: 'desc' },
    });
    return types;
  });

  fastify.post('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    try {
      const data = createTypeSchema.parse(request.body);
      
      // Validación extra: asegurarse que schema_json es un array de objetos (nuestro formato base)
      if (!Array.isArray(data.schema_json)) {
        return reply.code(400).send({ error: 'schema_json must be an array of field definitions' });
      }

      const type = await fastify.prisma.transactionType.create({
        data: {
          user_id: user.id,
          nombre: data.nombre,
          tipo: data.tipo,
          schema_json: data.schema_json,
        }
      });
      return reply.code(201).send(type);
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
      const data = updateTypeSchema.parse(request.body);
      
      if (data.schema_json && !Array.isArray(data.schema_json)) {
        return reply.code(400).send({ error: 'schema_json must be an array of field definitions' });
      }
      
      const existing = await fastify.prisma.transactionType.findUnique({ where: { id } });
      if (!existing || existing.user_id !== user.id) {
        return reply.code(404).send({ error: 'Transaction Type not found' });
      }

      const type = await fastify.prisma.transactionType.update({
        where: { id },
        data,
      });
      return type;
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

    const existing = await fastify.prisma.transactionType.findUnique({ where: { id } });
    if (!existing || existing.user_id !== user.id) {
      return reply.code(404).send({ error: 'Transaction Type not found' });
    }

    const count = await fastify.prisma.transaction.count({
      where: { transaction_type_id: id }
    });

    if (count > 0) {
      return reply.code(400).send({ error: 'No se puede eliminar un tipo de transacción que ya tiene movimientos asociados' });
    }

    await fastify.prisma.transactionType.delete({ where: { id } });
    return reply.code(204).send();
  });
}
