import { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

const reportsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('preValidation', fastify.authenticate);

  fastify.get('/monthly', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    const querySchema = z.object({
      year: z.string().transform(Number),
      month: z.string().transform(Number),
    });
    
    const { year, month } = querySchema.parse(request.query);
    
    // Calcular inicio y fin del mes
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    
    const transactions = await fastify.prisma.transaction.findMany({
      where: {
        user_id: user.id,
        fecha: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        category: true,
        transaction_type: true,
      }
    });

    let totalIngresos = 0;
    let totalGastos = 0;
    let totalAhorros = 0;
    const categoriasGasto: Record<string, number> = {};
    const categoriasColor: Record<string, string> = {};

    transactions.forEach(tx => {
      const amount = Number(tx.monto);
      if (tx.transaction_type.tipo === 'ingreso') {
        totalIngresos += amount;
      } else if (tx.transaction_type.tipo === 'gasto') {
        totalGastos += amount;
        
        if (tx.category) {
          categoriasGasto[tx.category.nombre] = (categoriasGasto[tx.category.nombre] || 0) + amount;
          categoriasColor[tx.category.nombre] = tx.category.color;
        }
      } else if (tx.transaction_type.tipo === 'ahorro') {
        totalAhorros += amount;
      }
    });

    const balance = totalIngresos - totalGastos - totalAhorros;
    const categoryDistribution = Object.keys(categoriasGasto).map(name => ({
      name,
      value: categoriasGasto[name],
      fill: categoriasColor[name],
    }));

    // Loans summary
    const loans = await fastify.prisma.loan.findMany({
      where: { user_id: user.id }
    });
    
    // Lo que me deben (yo di)
    const loansDado = loans.filter(l => l.direccion === 'dado');
    const totalDado = loansDado.reduce((acc, l) => acc + Number(l.monto), 0);
    const pagadoDado = loansDado.reduce((acc, l) => acc + Number(l.monto_pagado), 0);
    const pendientesDado = totalDado - pagadoDado;

    // Lo que debo (recibí)
    const loansRecibido = loans.filter(l => l.direccion === 'recibido');
    const totalRecibido = loansRecibido.reduce((acc, l) => acc + Number(l.monto), 0);
    const pagadoRecibido = loansRecibido.reduce((acc, l) => acc + Number(l.monto_pagado), 0);
    const pendientesRecibido = totalRecibido - pagadoRecibido;

    const savingsGoals = await fastify.prisma.savingsGoal.findMany({
      where: { user_id: user.id, estado: 'activa' }
    });

    // Calculate total saved this month (only ahorro transactions in current period)
    const totalAhorradoMes = totalAhorros;

    return {
      totalIngresos,
      totalGastos,
      totalAhorros,
      balance,
      categoryDistribution,
      loans: {
        dado: { total: totalDado, pendientes: pendientesDado, pagados: pagadoDado },
        recibido: { total: totalRecibido, pendientes: pendientesRecibido, pagados: pagadoRecibido }
      },
      savings: {
        totalAhorradoMes,
        goals: savingsGoals.map(g => ({
          id: g.id,
          nombre: g.nombre,
          monto_objetivo: Number(g.monto_objetivo),
          monto_actual: Number(g.monto_actual),
          fecha_limite: g.fecha_limite,
          estado: g.estado
        }))
      }
    };
  });

  fastify.get('/summary', async (request, reply) => {
    const user = (request as any).jwtUser as { id: string };
    
    // Resumen de ingresos vs gastos últimos 6 meses
    const hoy = new Date();
    const result = [];
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = d.getMonth() + 1; // 1-12
      
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0, 23, 59, 59, 999);
      
      const txs = await fastify.prisma.transaction.findMany({
        where: {
          user_id: user.id,
          fecha: {
            gte: startDate,
            lte: endDate,
          }
        },
        include: { transaction_type: true, income_source: true }
      });
      
      let ingresos = 0;
      let gastos = 0;
      let ingresosFijos = 0;
      let ingresosVariables = 0;
      
      txs.forEach(tx => {
        const val = Number(tx.monto);
        if (tx.transaction_type.tipo === 'ingreso') {
          ingresos += val;
          if (tx.income_source?.tipo === 'fijo') ingresosFijos += val;
          else if (tx.income_source?.tipo === 'variable') ingresosVariables += val;
        } else if (tx.transaction_type.tipo === 'gasto') {
          gastos += val;
        }
        // tipo 'ahorro' transactions are neither ingresos nor gastos here, so they are naturally excluded from 'gastos'
      });
      
      const monthName = d.toLocaleString('es-ES', { month: 'short' });
      
      result.push({
        name: `${monthName} ${year}`,
        ingresos,
        gastos,
        ingresosFijos,
        ingresosVariables
      });
    }

    return { monthlyTrend: result };
  });
};

export default reportsRoutes;
