// Inserta un documento con el siguiente _id numérico. Si varias peticiones calculan el
// mismo número a la vez, el índice único de _id rechaza a las que llegan tarde
// en ese caso se espera un instante al azar y se reintenta con el número siguiente.
const siguienteId = require('./siguienteId');

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

async function crearConId(Modelo, datos, intentos = 15) {
  for (let i = 1; i <= intentos; i++) {
    const _id = await siguienteId(Modelo);
    try {
      return await Modelo.create({ ...datos, _id });
    } catch (err) {
      const choqueDeId = err.code === 11000 && err.keyPattern && err.keyPattern._id;
      if (!choqueDeId || i === intentos) throw err;
      await esperar(Math.random() * 40);
    }
  }
}

module.exports = crearConId;
