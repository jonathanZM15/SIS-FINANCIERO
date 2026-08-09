const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  const user = await prisma.user.findFirst();
  const email = user.email;
  if (!user) throw new Error("Test user not found");

  const resAuth = await fetch('http://localhost:3001/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'password123' })
  });
  const { token } = await resAuth.json();
  const headers = {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  };

  console.log("1. Creating Loan with $0 paid...");
  let res = await fetch('http://localhost:3001/api/loans', {
    method: 'POST',
    headers,
    body: JSON.stringify({ persona: "Bob (Atomic Test)", monto: 200, direccion: "dado", fecha_prestamo: new Date().toISOString() })
  });
  const loan = await res.json();
  console.log("Loan Created:", loan.id, "- Monto Pagado:", loan.monto_pagado, "- Estado:", loan.estado);

  console.log("\n2. Finding Transaction Type 'prestamo'...");
  const typeRes = await fetch('http://localhost:3001/api/transaction-types', { headers });
  const types = await typeRes.json();
  let prestamoType = types.find(t => t.tipo === 'prestamo');
  if (!prestamoType) {
    console.log("Creating 'prestamo' transaction type...");
    const createTypeRes = await fetch('http://localhost:3001/api/transaction-types', {
      method: 'POST',
      headers,
      body: JSON.stringify({ nombre: "Abono Préstamo", tipo: "prestamo", schema_json: [] })
    });
    prestamoType = await createTypeRes.json();
  }

  console.log("\n3. Creating Transaction of $50 for the Loan...");
  res = await fetch('http://localhost:3001/api/transactions', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      transaction_type_id: prestamoType.id,
      loan_id: loan.id,
      monto: 50,
      fecha: new Date().toISOString(),
      descripcion: "Abono inicial"
    })
  });
  const tx = await res.json();
  console.log("Transaction Created:", tx.id, "- Monto:", tx.monto);

  console.log("\n4. Verifying Loan Update...");
  const verifyRes = await fetch('http://localhost:3001/api/loans', { headers });
  const allLoans = await verifyRes.json();
  const updatedLoan = allLoans.find(l => l.id === loan.id);
  console.log("Updated Loan:", updatedLoan.id, "- Monto Pagado:", updatedLoan.monto_pagado, "- Estado:", updatedLoan.estado);

}
test().catch(console.error).finally(() => prisma.$disconnect());
