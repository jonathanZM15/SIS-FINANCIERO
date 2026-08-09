import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const createSourceSchema = z.object({
  nombre: z.string().min(1),
  tipo: z.enum(['fijo', 'variable']),
});

const updateSourceSchema = z.object({
  nombre: z.string().min(1).optional(),
  tipo: z.enum(['fijo', 'variable']).optional(),
  activo: z.boolean().optional(),
});

export default async function sourceRoutes(fastify: FastifyInstance) {
  // Todas las rutas aquí requieren autenticación
  fastify.addHook('preValidation', fastify.authenticate);

  fastify.get('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const sources = await fastify.prisma.incomeSource.findMany({
      where: { user_id: user.id },
      orderBy: { created_at: 'desc' },
    });
    return sources;
  });

  fastify.post('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    try {
      const data = createSourceSchema.parse(request.body);
      const source = await fastify.prisma.incomeSource.create({
        data: {
          user_id: user.id,
          nombre: data.nombre,
          tipo: data.tipo,
        }
      });
      return reply.code(201).send(source);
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
      const data = updateSourceSchema.parse(request.body);
      
      // Verificar existencia y propiedad
      const existing = await fastify.prisma.incomeSource.findUnique({ where: { id } });
      if (!existing || existing.user_id !== user.id) {
        return reply.code(404).send({ error: 'Source not found' });
      }

      const source = await fastify.prisma.incomeSource.update({
        where: { id },
        data,
      });
      return source;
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

    const existing = await fastify.prisma.incomeSource.findUnique({ where: { id } });
    if (!existing || existing.user_id !== user.id) {
      return reply.code(404).send({ error: 'Source not found' });
    }

    // Verificar si hay transacciones vinculadas
    const count = await fastify.prisma.transaction.count({
      where: { income_source_id: id }
    });

    if (count > 0) {
      return reply.code(400).send({ error: 'Cannot delete source with linked transactions' });
    }

    await fastify.prisma.incomeSource.delete({ where: { id } });
    return reply.code(204).send();
  });
}
