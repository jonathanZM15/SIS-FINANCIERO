const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcryptjs');

async function test() {
  const email = "test_script@test.com";
  const password = "password123";
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    const hash = await bcrypt.hash(password, 10);
    user = await prisma.user.create({ data: { email, password_hash: hash, name: 'Test' } });
  }

  const resAuth = await fetch('http://localhost:3001/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const { token } = await resAuth.json();
  const headers = {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  };

  console.log("Creating dado...");
  let res = await fetch('http://localhost:3001/api/loans', {
    method: 'POST',
    headers,
    body: JSON.stringify({ persona: "Alice", monto: 100, direccion: "dado", fecha_prestamo: new Date().toISOString() })
  });
  console.log(await res.json());

  console.log("Creating recibido...");
  res = await fetch('http://localhost:3001/api/loans', {
    method: 'POST',
    headers,
    body: JSON.stringify({ persona: "Bank", monto: 500, direccion: "recibido", fecha_prestamo: new Date().toISOString() })
  });
  console.log(await res.json());

  console.log("Summary:");
  res = await fetch('http://localhost:3001/api/reports/summary', { headers });
  const data = await res.json();
  console.log(JSON.stringify(data.loans, null, 2));
}
test().catch(console.error).finally(() => prisma.$disconnect());
