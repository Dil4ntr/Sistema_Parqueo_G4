// Compañeros este lo tienen que ejecutar con npm run preparar para crear la colección Tarifas, agregar usuario y clave a los Usuarios 
// que aún no tienen, y crear los índices de todos los modelos.
//  Crea la colección Tarifas (precio por hora según tipo de vehículo)
//  Agrega usuario y clave (con hash) a los Usuarios que aún no tienen
//  Crea los índices definidos en los modelos
require('dotenv').config();
const mongoose = require('mongoose');
const conectarDB = require('../src/config/db');
const { Vehiculo, Espacio, EntradaSalida, Pago, Usuario, Tarifa } = require('../src/models');
const { hashClave } = require('../src/utils/clave');

const quitarTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

async function main() {
  await conectarDB();

  // 1. Tarifas (coinciden con los montos que ya tienen los pagos existentes)
  const tarifas = [
    { _id: 1, tipo: 'Automovil', precioHora: 1000 },
    { _id: 2, tipo: 'SUV', precioHora: 1000 },
    { _id: 3, tipo: 'Pickup', precioHora: 1000 },
    { _id: 4, tipo: 'Motocicleta', precioHora: 500 }
  ];
  for (const { _id, ...resto } of tarifas) {
    await Tarifa.updateOne({ _id }, { $setOnInsert: resto }, { upsert: true });
  }
  console.log('Tarifas listas:', await Tarifa.countDocuments());

  // Login simple: usuario = primer nombre en minúsculas, clave inicial = usuario + "123"
  const sinLogin = await Usuario.find({ usuario: { $exists: false } }).lean();
  for (const u of sinLogin) {
    const login = quitarTildes(u.nombre.split(' ')[0]).toLowerCase();
    await Usuario.updateOne({ _id: u._id }, { $set: { usuario: login, clave: hashClave(login + '123') } });
    console.log(`  Usuario ${u._id}: ${login} / ${login}123  (${u.rol})`);
  }

  // Índices
  for (const M of [Vehiculo, Espacio, EntradaSalida, Pago, Usuario, Tarifa]) {
    await M.createIndexes();
    const indices = await M.collection.indexes();
    console.log(`Índices de ${M.collection.name}: ${indices.map((i) => i.name).join(', ')}`);
  }

  await mongoose.disconnect();
  console.log('Base de datos preparada.');
}

main().catch((err) => {
  console.error('Error preparando la base:', err.message);
  process.exit(1);
});
