import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const createCategorySchema = z.object({
  nombre: z.string().min(1),
  tipo: z.enum(['ingreso', 'gasto', 'prestamo', 'ahorro']),
  color: z.string().optional(),
  icono: z.string().optional(),
});

const updateCategorySchema = z.object({
  nombre: z.string().min(1).optional(),
  tipo: z.enum(['ingreso', 'gasto', 'prestamo', 'ahorro']).optional(),
  color: z.string().optional(),
  icono: z.string().optional(),
});

export default async function categoryRoutes(fastify: FastifyInstance) {
  fastify.addHook('preValidation', fastify.authenticate);

  fastify.get('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const categories = await fastify.prisma.category.findMany({
      where: { user_id: user.id },
      orderBy: { created_at: 'desc' },
    });
    return categories;
  });

  fastify.post('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    try {
      const data = createCategorySchema.parse(request.body);
      const category = await fastify.prisma.category.create({
        data: {
          user_id: user.id,
          nombre: data.nombre,
          tipo: data.tipo,
          color: data.color || '#6366f1',
          icono: data.icono || '📌',
        }
      });
      return reply.code(201).send(category);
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
      const data = updateCategorySchema.parse(request.body);
      
      const existing = await fastify.prisma.category.findUnique({ where: { id } });
      if (!existing || existing.user_id !== user.id) {
        return reply.code(404).send({ error: 'Category not found' });
      }

      const category = await fastify.prisma.category.update({
        where: { id },
        data,
      });
      return category;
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

    const existing = await fastify.prisma.category.findUnique({ where: { id } });
    if (!existing || existing.user_id !== user.id) {
      return reply.code(404).send({ error: 'Category not found' });
    }

    const count = await fastify.prisma.transaction.count({
      where: { category_id: id }
    });

    if (count > 0) {
      return reply.code(400).send({ error: 'Cannot delete category with linked transactions' });
    }

    await fastify.prisma.category.delete({ where: { id } });
    return reply.code(204).send();
  });
}
