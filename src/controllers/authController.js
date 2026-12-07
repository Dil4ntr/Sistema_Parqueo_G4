const authService = require('../services/authService');

class AuthController {
  login = async (req, res) => {
    const { usuario, clave } = req.body || {};
    res.json(await authService.login(usuario, clave));
  };

  logout = async (req, res) => {
    authService.logout(req.token);
    res.json({ mensaje: 'Sesión cerrada' });
  };

  yo = async (req, res) => {
    res.json(authService.publica(req.usuario));
  };

  cambiarClave = async (req, res) => {
    const { claveActual, claveNueva } = req.body || {};
    await authService.cambiarClave(req.usuario._id, claveActual, claveNueva);
    res.json({ mensaje: 'Clave actualizada' });
  };
}

module.exports = new AuthController();
