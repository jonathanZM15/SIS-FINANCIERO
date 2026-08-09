const fs = require('fs');
const categories = [
  { id: '1', nombre: 'Transporte', tipo: 'gasto' },
  { id: '2', nombre: 'Salario', tipo: 'ingreso' },
  { id: '3', nombre: 'Transporte', tipo: 'gasto' },
  { id: '4', nombre: 'Comida', tipo: 'gasto' },
  { id: '5', nombre: 'Préstamos', tipo: 'prestamo' },
  { id: '6', nombre: 'ASDASDASDASD', tipo: 'gasto' }
];

const selectedType = { tipo: 'gasto' };

const filtered = categories.filter(c => c.tipo === selectedType.tipo);
console.log('Filtered for gasto:', filtered.length);

const selectedType2 = { tipo: 'prestamo' };
const filtered2 = categories.filter(c => c.tipo === selectedType2.tipo);
console.log('Filtered for prestamo:', filtered2.length);
