import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_TYPES = [
  { nombre: 'Ingreso Normal', tipo: 'ingreso' },
  { nombre: 'Gasto Normal', tipo: 'gasto' },
  { nombre: 'Abono Préstamo', tipo: 'prestamo' },
  { nombre: 'Depósito a Ahorro', tipo: 'ahorro' }
];

async function main() {
  console.log('Iniciando backfill de Tipos de Transacción...');
  
  const users = await prisma.user.findMany({
    include: {
      transaction_types: true
    }
  });

  let usersUpdated = 0;
  let typesAdded = 0;

  for (const user of users) {
    const existingTypes = new Set(user.transaction_types.map(t => t.tipo));
    const typesToCreate = DEFAULT_TYPES.filter(t => !existingTypes.has(t.tipo));

    if (typesToCreate.length > 0) {
      await prisma.transactionType.createMany({
        data: typesToCreate.map(t => ({
          user_id: user.id,
          nombre: t.nombre,
          tipo: t.tipo,
          schema_json: {}
        }))
      });
      usersUpdated++;
      typesAdded += typesToCreate.length;
      console.log(`Usuario ${user.email}: Añadidos ${typesToCreate.length} tipos faltantes.`);
    }
  }

  console.log(`\nBackfill completado:`);
  console.log(`- Usuarios actualizados: ${usersUpdated}`);
  console.log(`- Tipos creados: ${typesAdded}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
