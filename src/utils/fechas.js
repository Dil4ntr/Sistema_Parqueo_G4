// Manejo de fechas para los reportes..
const { ErrorApp } = require('./errorApp');

const TZ = 'America/Costa_Rica';
const OFFSET = '-06:00';
const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

// Valida que sea una fecha real con formato AAAA-MM-DD (rechaza 2026-02-31, por ejemplo)
function validarFecha(texto, campo) {
  const partes = typeof texto === 'string' ? texto.match(FORMATO_FECHA) : null;
  if (!partes) throw new ErrorApp(400, `${campo} debe tener el formato AAAA-MM-DD`);
  const [, a, m, d] = partes.map(Number);
  const f = new Date(Date.UTC(a, m - 1, d));
  if (f.getUTCFullYear() !== a || f.getUTCMonth() !== m - 1 || f.getUTCDate() !== d) {
    throw new ErrorApp(400, `${campo} no es una fecha válida`);
  }
  return texto;
}

// Fecha (AAAA-MM-DD) de hoy 
function hoy(ahora = new Date()) {
  return new Date(ahora.getTime() - 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function sumarDias(ymd, dias) {
  const [a, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

// Hora 00:00 
function inicioDelDia(ymd) {
  return new Date(`${ymd}T00:00:00${OFFSET}`);
}

// Convierte desde/hasta (ambos incluidos, opcionales) en un filtro de fechas para MongoDB.
// Devuelve null si no se indicó ninguno.
function rango(desde, hasta) {
  const filtro = {};
  if (desde !== undefined) filtro.$gte = inicioDelDia(validarFecha(desde, 'desde'));
  if (hasta !== undefined) filtro.$lt = inicioDelDia(sumarDias(validarFecha(hasta, 'hasta'), 1));
  if (desde !== undefined && hasta !== undefined && desde > hasta) {
    throw new ErrorApp(400, 'La fecha "desde" no puede ser posterior a "hasta"');
  }
  return Object.keys(filtro).length ? filtro : null;
}

// Primer día del mes de una fecha AAAA-MM-DD, y primer día del mes siguiente
function limitesDelMes(ymd) {
  const inicio = ymd.slice(0, 8) + '01';
  const [a, m] = inicio.split('-').map(Number);
  const siguiente = new Date(Date.UTC(a, m, 1)).toISOString().slice(0, 10);
  return { inicio, siguiente };
}

module.exports = { TZ, validarFecha, hoy, sumarDias, inicioDelDia, rango, limitesDelMes };
