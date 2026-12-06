// src/utils/clave.js
// Guarda las claves con hash (scrypt, incluido en Node) y no en texto plano.
const crypto = require('crypto');

function hashClave(clave) {
  const sal = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(clave, sal, 64).toString('hex');
  return `${sal}:${hash}`;
}

function verificarClave(clave, guardada) {
  const [sal, hash] = (guardada || '').split(':');
  if (!sal || !hash) return false;
  const calculado = crypto.scryptSync(clave, sal, 64);
  const original = Buffer.from(hash, 'hex');
  return original.length === calculado.length && crypto.timingSafeEqual(original, calculado);
}

module.exports = { hashClave, verificarClave };
