import { PrismaClient } from '@prisma/client';
import * as readline from 'readline';

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function main() {
  const email = process.argv[2] || 'juan@example.com';
  
  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    console.error(`Usuario con email ${email} no encontrado.`);
    process.exit(1);
  }

  console.log(`\n=== LIMPIEZA DE DATOS DE PRUEBA ===`);
  console.log(`Usuario: ${user.nombre} (${user.email})`);
  console.log(`Se eliminarán:`);
  console.log(`- Todas las Transacciones (incluye pagos de préstamos y depósitos de ahorro)`);
  console.log(`- Todos los Préstamos (Loans)`);
  console.log(`- Todas las Metas de Ahorro (SavingsGoals)`);
  console.log(`\nNO se eliminarán: Categorías, Fuentes de Ingreso ni Tipos de Transacción.\n`);

  const isConfirmed = process.argv.includes('--confirm');

  if (isConfirmed) {
    await executeCleanup(user);
    rl.close();
    await prisma.$disconnect();
  } else {
    rl.question('Escribe "CONFIRMAR" para proceder con el borrado: ', async (answer) => {
      if (answer.trim() === 'CONFIRMAR') {
        await executeCleanup(user);
      } else {
        console.log('Operación cancelada.');
      }
      
      rl.close();
      await prisma.$disconnect();
    });
  }
}

async function executeCleanup(user: any) {
  try {
    // Envolver el borrado en una transacción para asegurar atomicidad
    const result = await prisma.$transaction(async (tx) => {
      // Primero borramos las transacciones (hijas)
      const deletedTxs = await tx.transaction.deleteMany({
        where: { user_id: user.id }
      });
      
      // Luego los préstamos
      const deletedLoans = await tx.loan.deleteMany({
        where: { user_id: user.id }
      });

      // Finalmente las metas de ahorro
      const deletedSavings = await tx.savingsGoal.deleteMany({
        where: { user_id: user.id }
      });

      return {
        transactions: deletedTxs.count,
        loans: deletedLoans.count,
        savingsGoals: deletedSavings.count
      };
    });

    console.log(`\n✅ Limpieza completada con éxito.`);
    console.log(`Resumen de registros eliminados:`);
    console.log(`- Transacciones: ${result.transactions}`);
    console.log(`- Préstamos: ${result.loans}`);
    console.log(`- Metas de Ahorro: ${result.savingsGoals}`);
    
  } catch (error) {
    console.error('❌ Error durante el borrado:', error);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
