// El middleware de autenticación verifica que la petición tenga un token válido y que el usuario tenga el rol adecuado para acceder al recurso, 
// esto lo tuve que investigar por afuera gracias a la necesidad de implementar un login sencillo para las rutas de la API
const authService = require('../services/authService');
const { ErrorApp } = require('../utils/errorApp');

// Exige una sesión válida: encabezado  Authorization: Bearer <token>
function autenticar(req, res, next) {
  const encabezado = req.headers.authorization || '';
  const token = encabezado.startsWith('Bearer ') ? encabezado.slice(7) : null;
  const sesion = token ? authService.verificarToken(token) : null;
  if (!sesion) {
    throw new ErrorApp(401, 'Debe iniciar sesión');
  }
  req.token = token;
  req.usuario = sesion;
  next();
}

// Exige que el rol del usuario esté entre los permitidos
function permitir(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario.rol)) {
      throw new ErrorApp(403, `Su rol (${req.usuario.rol}) no tiene permiso para esta operación`);
    }
    next();
  };
}

module.exports = { autenticar, permitir };
