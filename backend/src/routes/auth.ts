import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { registerUser, loginUser, generateResetToken, resetPassword } from '../services/auth.service';
import { sendWelcomeEmail } from '../services/email.service';

export default async function authRoutes(fastify: FastifyInstance) {
  // Configuración de validaciones (usaremos Zod manual para simplificar en lugar de type-providers complicados)
  const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    nombre: z.string().min(2)
  });

  const loginSchema = z.object({
    email: z.string().email(),
    password: z.string()
  });

  const forgotPasswordSchema = z.object({
    email: z.string().email()
  });

  const resetPasswordSchema = z.object({
    token: z.string(),
    password: z.string().min(8)
  });

  // Endpoints
  fastify.post('/register', async (request, reply) => {
    try {
      const data = registerSchema.parse(request.body);
      const user = await registerUser(fastify.prisma, data.email, data.password, data.nombre);
      const token = fastify.jwt.sign({ id: user.id, email: user.email });
      
      // Enviar correo de bienvenida (sin bloquear la respuesta)
      sendWelcomeEmail(user.email, user.nombre).catch(err => {
        fastify.log.error('Error enviando correo de bienvenida:', err);
      });
      
      return { token, user: { id: user.id, email: user.email, nombre: user.nombre } };
    } catch (error: any) {
      if (error instanceof z.ZodError) return reply.code(400).send({ error: 'Validation error', details: error.issues });
      if (error.message === 'Email already in use') return reply.code(409).send({ error: error.message });
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal Server Error' });
    }
  });

  fastify.post('/login', async (request, reply) => {
    try {
      const data = loginSchema.parse(request.body);
      const user = await loginUser(fastify.prisma, data.email, data.password);
      if (!user) {
        return reply.code(401).send({ error: 'Invalid email or password' });
      }
      const token = fastify.jwt.sign({ id: user.id, email: user.email });
      return { token, user: { id: user.id, email: user.email, nombre: user.nombre } };
    } catch (error: any) {
      if (error instanceof z.ZodError) return reply.code(400).send({ error: 'Validation error', details: error.issues });
      fastify.log.error(error);
      return reply.code(500).send({ error: 'Internal Server Error' });
    }
  });

  fastify.get('/me', { preValidation: [fastify.authenticate] }, async (request, reply) => {
    const payload = (request as any).jwtUser as { id: string, email: string };
    const user = await fastify.prisma.user.findUnique({ where: { id: payload.id } });
    if (!user) return reply.code(404).send({ error: 'User not found' });
    return { user: { id: user.id, email: user.email, nombre: user.nombre } };
  });

  fastify.post('/forgot-password', async (request, reply) => {
    try {
      const data = forgotPasswordSchema.parse(request.body);
      await generateResetToken(fastify.prisma, data.email);
      // Siempre devolvemos 200 aunque no exista para no filtrar emails
      return { message: 'If the email exists, a reset link has been sent' };
    } catch (error: any) {
      if (error instanceof z.ZodError) return reply.code(400).send({ error: 'Validation error', details: error.issues });
      return reply.code(500).send({ error: 'Internal Server Error' });
    }
  });

  fastify.post('/reset-password', async (request, reply) => {
    try {
      const data = resetPasswordSchema.parse(request.body);
      await resetPassword(fastify.prisma, data.token, data.password);
      return { message: 'Password has been reset successfully' };
    } catch (error: any) {
      if (error instanceof z.ZodError) return reply.code(400).send({ error: 'Validation error', details: error.issues });
      if (error.message === 'Invalid or expired token') return reply.code(400).send({ error: error.message });
      return reply.code(500).send({ error: 'Internal Server Error' });
    }
  });

  // El frontend maneja el logout borrando el token de sessionStorage, pero podemos tener el endpoint por completitud
  fastify.post('/logout', async (request, reply) => {
    return { message: 'Logged out successfully' };
  });
}
