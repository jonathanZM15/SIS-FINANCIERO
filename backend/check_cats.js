const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const categories = await prisma.category.findMany();
  console.log("ALL CATEGORIES:");
  console.log(categories.map(c => ({ nombre: c.nombre, tipo: c.tipo, user_id: c.user_id })));

  const ttypes = await prisma.transactionType.findMany();
  console.log("ALL TX TYPES:");
  console.log(ttypes.map(t => ({ nombre: t.nombre, tipo: t.tipo, user_id: t.user_id })));
}
check().catch(console.error).finally(() => prisma.$disconnect());
