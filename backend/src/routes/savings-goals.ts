import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const createSavingsGoalSchema = z.object({
  nombre: z.string().min(1),
  monto_objetivo: z.number().positive(),
  fecha_limite: z.string().datetime().optional().nullable(),
});

const updateSavingsGoalSchema = z.object({
  nombre: z.string().min(1).optional(),
  monto_objetivo: z.number().positive().optional(),
  fecha_limite: z.string().datetime().optional().nullable(),
});

export default async function savingsGoalsRoutes(fastify: FastifyInstance) {
  fastify.addHook('preValidation', fastify.authenticate);

  fastify.get('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const querySchema = z.object({
      estado: z.enum(['activa', 'completada']).optional(),
    });

    const { estado } = querySchema.parse(request.query);

    const goals = await fastify.prisma.savingsGoal.findMany({
      where: {
        user_id: user.id,
        ...(estado ? { estado } : {}),
      },
      orderBy: { created_at: 'desc' },
    });
    return goals;
  });

  fastify.post('/', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    try {
      const data = createSavingsGoalSchema.parse(request.body);
      const goal = await fastify.prisma.savingsGoal.create({
        data: {
          user_id: user.id,
          nombre: data.nombre,
          monto_objetivo: data.monto_objetivo,
          fecha_limite: data.fecha_limite ? new Date(data.fecha_limite) : null,
          monto_actual: 0,
          estado: 'activa',
        }
      });
      return reply.code(201).send(goal);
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
      const data = updateSavingsGoalSchema.parse(request.body);
      
      const existing = await fastify.prisma.savingsGoal.findUnique({ where: { id } });
      if (!existing || existing.user_id !== user.id) {
        return reply.code(404).send({ error: 'Savings Goal not found' });
      }

      const updateData: any = { ...data };

      if (data.fecha_limite !== undefined) {
        updateData.fecha_limite = data.fecha_limite ? new Date(data.fecha_limite) : null;
      }

      const goal = await fastify.prisma.savingsGoal.update({
        where: { id },
        data: updateData,
      });
      return goal;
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

    const existing = await fastify.prisma.savingsGoal.findUnique({ where: { id } });
    if (!existing || existing.user_id !== user.id) {
      return reply.code(404).send({ error: 'Savings Goal not found' });
    }

    if (Number(existing.monto_actual) > 0) {
      return reply.code(400).send({ error: 'No se puede eliminar una meta que ya tiene depósitos.' });
    }

    await fastify.prisma.savingsGoal.delete({ where: { id } });
    return reply.code(204).send();
  });
}
