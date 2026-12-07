// Se usa con router.param('id', validarId), el id de la URL debe ser un entero positivo compañeros
const { ErrorApp } = require('../utils/errorApp');

function validarId(req, res, next, valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 1) {
    throw new ErrorApp(400, 'El id debe ser un número entero positivo');
  }
  next();
}

module.exports = validarId;
