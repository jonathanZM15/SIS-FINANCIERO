import fp from 'fastify-plugin';
import fastifyJwt from '@fastify/jwt';
import { FastifyRequest, FastifyReply } from 'fastify';

export default fp(async (fastify) => {
  // Configuración de JWT
  await fastify.register(fastifyJwt, {
    secret: process.env.JWT_SECRET || 'super-secret',
    sign: {
      expiresIn: process.env.JWT_EXPIRES_IN || '60m',
    },
    decoratorName: 'jwtUser',
  });

  // Decorador para autenticar rutas con JWT
  fastify.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.code(401).send({ error: 'Unauthorized' });
    }
  });
});

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}
