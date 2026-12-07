// Manejo centralizado de errores que convierte cualquier error en una respuesta JSON con el código HTTP adecuado
const { ErrorApp } = require('../utils/errorApp');

function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
}

function manejarErrores(err, req, res, next) {
  if (err instanceof ErrorApp) {
    const cuerpo = { error: err.message };
    if (err.detalles) cuerpo.detalles = err.detalles;
    return res.status(err.estado).json(cuerpo);
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: 'Datos inválidos', detalles: Object.values(err.errors).map((e) => e.message) });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `El valor del campo "${err.path}" tiene un formato inválido` });
  }
  if (err.code === 11000) {
    const campos = Object.keys(err.keyPattern || {}).join(', ');
    return res.status(409).json({ error: `Ya existe un registro con el mismo valor en: ${campos}` });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { rutaNoEncontrada, manejarErrores };
