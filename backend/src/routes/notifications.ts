import { FastifyInstance } from 'fastify';
import { sendLoanSummaryEmail } from '../services/email.service';

export default async function notificationsRoutes(fastify: FastifyInstance) {
  // Solo usuarios autenticados
  fastify.addHook('preValidation', fastify.authenticate);

  fastify.post('/send-summary', async (request, reply) => {
    try {
      const payload = (request as any).jwtUser as { id: string, email: string };
      
      // Obtener el usuario completo para el nombre
      const user = await fastify.prisma.user.findUnique({ 
        where: { id: payload.id } 
      });

      if (!user) {
        return reply.code(404).send({ error: 'User not found' });
      }

      // Obtener préstamos pendientes o parciales
      const loans = await fastify.prisma.loan.findMany({
        where: {
          user_id: user.id,
          estado: { in: ['pendiente', 'parcial'] }
        }
      });

      // Enviar el correo
      await sendLoanSummaryEmail(user.email, user.nombre, loans);

      return { message: 'Resumen enviado exitosamente' };
    } catch (error: any) {
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Error interno del servidor al enviar el resumen' });
    }
  });
}
