const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const cats = await prisma.category.findMany({
    where: { tipo: 'ingreso' }
  });
  console.log('Categories (ingreso):', cats.length);

  const sources = await prisma.incomeSource.findMany();
  console.log('Income Sources:', sources.length);
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
