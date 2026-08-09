import fastify from 'fastify';
import dotenv from 'dotenv';
import prismaPlugin from './plugins/prisma';
import corsPlugin from './plugins/cors';
import authPlugin from './plugins/auth';
import formBodyPlugin from '@fastify/formbody';

import authRoutes from './routes/auth';
import sourceRoutes from './routes/sources';
import categoryRoutes from './routes/categories';
import transactionTypeRoutes from './routes/transaction-types';
import transactionRoutes from './routes/transactions';
import reportsRoutes from './routes/reports';
import loansRoutes from './routes/loans';
import savingsGoalsRoutes from './routes/savings-goals';
import notificationsRoutes from './routes/notifications';

// Cargamos variables de entorno
dotenv.config();

export const buildApp = async () => {
  const app = fastify({
    logger: true,
  });

  // Plugins básicos
  await app.register(formBodyPlugin);
  await app.register(corsPlugin);

  // Plugins de la aplicación
  await app.register(prismaPlugin);
  await app.register(authPlugin);

  // Rutas
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(sourceRoutes, { prefix: '/api/sources' });
  await app.register(categoryRoutes, { prefix: '/api/categories' });
  await app.register(transactionTypeRoutes, { prefix: '/api/transaction-types' });
  await app.register(transactionRoutes, { prefix: '/api/transactions' });
  await app.register(reportsRoutes, { prefix: '/api/reports' });
  await app.register(loansRoutes, { prefix: '/api/loans' });
  await app.register(savingsGoalsRoutes, { prefix: '/api/savings-goals' });
  await app.register(notificationsRoutes, { prefix: '/api/notifications' });

  // Rutas de prueba
  app.get('/health', async () => {
    return { status: 'ok' };
  });

  return app;
};
