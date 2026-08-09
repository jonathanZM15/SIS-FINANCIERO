import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Buscar un usuario existente
  const user = await prisma.user.findFirst();
  if (!user) {
    console.error('No hay usuarios en la base de datos. Registra uno primero.');
    return;
  }

  console.log(`Poblando datos para el usuario: ${user.nombre} (${user.id})`);

  // Limpiar datos anteriores (opcional, pero útil para evitar duplicados en desarrollo)
  await prisma.transaction.deleteMany({ where: { user_id: user.id } });
  await prisma.loan.deleteMany({ where: { user_id: user.id } });
  
  // Categorías
  const catSalario = await prisma.category.create({
    data: { user_id: user.id, nombre: 'Salario', tipo: 'ingreso', color: '#10b981', icono: '💵' }
  });
  const catTransporte = await prisma.category.create({
    data: { user_id: user.id, nombre: 'Transporte', tipo: 'gasto', color: '#f59e0b', icono: '🚗' }
  });
  const catComida = await prisma.category.create({
    data: { user_id: user.id, nombre: 'Comida', tipo: 'gasto', color: '#ef4444', icono: '🍔' }
  });
  const catPrestamo = await prisma.category.create({
    data: { user_id: user.id, nombre: 'Préstamos', tipo: 'prestamo', color: '#8b5cf6', icono: '🤝' }
  });

  // Fuentes de Ingreso
  const srcTrabajo = await prisma.incomeSource.create({
    data: { user_id: user.id, nombre: 'Trabajo Principal', tipo: 'fijo' }
  });
  const srcFreelance = await prisma.incomeSource.create({
    data: { user_id: user.id, nombre: 'Freelance', tipo: 'variable' }
  });

  // Tipos de Transacción
  const typeIngreso = await prisma.transactionType.create({
    data: { user_id: user.id, nombre: 'Ingreso Normal', tipo: 'ingreso', schema_json: [] }
  });
  const typeGasto = await prisma.transactionType.create({
    data: { user_id: user.id, nombre: 'Gasto Normal', tipo: 'gasto', schema_json: [] }
  });
  const typePrestamo = await prisma.transactionType.create({
    data: { user_id: user.id, nombre: 'Préstamo', tipo: 'prestamo', schema_json: [] }
  });

  // Fechas base
  const hoy = new Date();
  const mesActual = new Date(hoy.getFullYear(), hoy.getMonth(), 15);
  const mesPasado = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 15);
  const mesTraspasado = new Date(hoy.getFullYear(), hoy.getMonth() - 2, 15);

  // Sembrar Préstamos (para métricas de Dashboard)
  await prisma.loan.create({
    data: { user_id: user.id, persona: 'Carlos', monto: 150.0, fecha_prestamo: mesPasado, estado: 'pendiente' }
  });
  await prisma.loan.create({
    data: { user_id: user.id, persona: 'Ana', monto: 50.0, fecha_prestamo: mesTraspasado, estado: 'pagado' }
  });
  await prisma.loan.create({
    data: { user_id: user.id, persona: 'Miguel', monto: 300.0, fecha_prestamo: mesActual, estado: 'pendiente' }
  });

  // Transacciones: Mes Actual
  await prisma.transaction.createMany({
    data: [
      { user_id: user.id, transaction_type_id: typeIngreso.id, income_source_id: srcTrabajo.id, category_id: catSalario.id, monto: 2000, moneda: 'USD', fecha: mesActual, descripcion: 'Salario de la quincena', origen: 'web', estado: 'CONFIRMADO' },
      { user_id: user.id, transaction_type_id: typeIngreso.id, income_source_id: srcFreelance.id, category_id: catSalario.id, monto: 350, moneda: 'USD', fecha: new Date(hoy.getFullYear(), hoy.getMonth(), 20), descripcion: 'Logo para cliente', origen: 'web', estado: 'CONFIRMADO' },
      { user_id: user.id, transaction_type_id: typeGasto.id, category_id: catTransporte.id, monto: 45, moneda: 'USD', fecha: new Date(hoy.getFullYear(), hoy.getMonth(), 5), descripcion: 'Gasolina', origen: 'web', estado: 'CONFIRMADO' },
      { user_id: user.id, transaction_type_id: typeGasto.id, category_id: catComida.id, monto: 120, moneda: 'USD', fecha: new Date(hoy.getFullYear(), hoy.getMonth(), 10), descripcion: 'Supermercado', origen: 'web', estado: 'CONFIRMADO' },
      { user_id: user.id, transaction_type_id: typeGasto.id, category_id: catComida.id, monto: 30, moneda: 'USD', fecha: new Date(hoy.getFullYear(), hoy.getMonth(), 12), descripcion: 'Cena fuera', origen: 'web', estado: 'CONFIRMADO' },
      { user_id: user.id, transaction_type_id: typePrestamo.id, category_id: catPrestamo.id, monto: 150, moneda: 'USD', fecha: new Date(hoy.getFullYear(), hoy.getMonth(), 25), descripcion: 'Préstamo a Carlos', origen: 'web', estado: 'CONFIRMADO' },
    ]
  });

  // Transacciones: Mes Pasado
  await prisma.transaction.createMany({
    data: [
      { user_id: user.id, transaction_type_id: typeIngreso.id, income_source_id: srcTrabajo.id, category_id: catSalario.id, monto: 2000, moneda: 'USD', fecha: mesPasado, descripcion: 'Salario de la quincena', origen: 'web', estado: 'CONFIRMADO' },
      { user_id: user.id, transaction_type_id: typeIngreso.id, income_source_id: srcFreelance.id, category_id: catSalario.id, monto: 150, moneda: 'USD', fecha: new Date(hoy.getFullYear(), hoy.getMonth() - 1, 20), descripcion: 'Soporte web', origen: 'web', estado: 'CONFIRMADO' },
      { user_id: user.id, transaction_type_id: typeGasto.id, category_id: catTransporte.id, monto: 60, moneda: 'USD', fecha: new Date(hoy.getFullYear(), hoy.getMonth() - 1, 5), descripcion: 'Gasolina', origen: 'web', estado: 'CONFIRMADO' },
      { user_id: user.id, transaction_type_id: typeGasto.id, category_id: catComida.id, monto: 180, moneda: 'USD', fecha: new Date(hoy.getFullYear(), hoy.getMonth() - 1, 10), descripcion: 'Supermercado', origen: 'web', estado: 'CONFIRMADO' },
    ]
  });

  // Transacciones: Hace 2 Meses
  await prisma.transaction.createMany({
    data: [
      { user_id: user.id, transaction_type_id: typeIngreso.id, income_source_id: srcTrabajo.id, category_id: catSalario.id, monto: 2000, moneda: 'USD', fecha: mesTraspasado, descripcion: 'Salario de la quincena', origen: 'web', estado: 'CONFIRMADO' },
      { user_id: user.id, transaction_type_id: typeGasto.id, category_id: catComida.id, monto: 200, moneda: 'USD', fecha: new Date(hoy.getFullYear(), hoy.getMonth() - 2, 10), descripcion: 'Supermercado', origen: 'web', estado: 'CONFIRMADO' },
    ]
  });

  console.log('¡Datos de prueba sembrados exitosamente!');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
