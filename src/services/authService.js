// Login simple: usuario + clave. Las sesiones se guardan en memoria (se pierden al reiniciar el servidor).
const crypto = require('crypto');
const { Usuario } = require('../models');
const { verificarClave, hashClave } = require('../utils/clave');
const { ErrorApp } = require('../utils/errorApp');

const DURACION_MS = 8 * 60 * 60 * 1000; // 8 horas
const sesiones = new Map(); // token -> datos de la sesión

class AuthService {
  async login(usuario, clave) {
    if (typeof usuario !== 'string' || typeof clave !== 'string' || !usuario || !clave) {
      throw new ErrorApp(400, 'Debe indicar usuario y clave');
    }
    // La clave tiene select:false, por eso se pide explícitamente con +clave
    const u = await Usuario.findOne({ usuario: usuario.trim().toLowerCase() }).select('+clave');
    // Mismo mensaje si falla el usuario o la clave, para no revelar cuál fue
    if (!u || u.estado !== 'Activo' || !verificarClave(clave, u.clave)) {
      throw new ErrorApp(401, 'Usuario o clave incorrectos');
    }
    const token = crypto.randomBytes(32).toString('hex');
    const sesion = { _id: u._id, nombre: u.nombre, usuario: u.usuario, rol: u.rol, turno: u.turno, expira: Date.now() + DURACION_MS };
    sesiones.set(token, sesion);
    return { token, usuario: this.publica(sesion), expira: new Date(sesion.expira) };
  }

  verificarToken(token) {
    const sesion = sesiones.get(token);
    if (!sesion) return null;
    if (sesion.expira < Date.now()) {
      sesiones.delete(token);
      return null;
    }
    return sesion;
  }

  logout(token) {
    sesiones.delete(token);
  }

  async cambiarClave(idUsuario, claveActual, claveNueva) {
    if (typeof claveNueva !== 'string' || claveNueva.length < 6) {
      throw new ErrorApp(400, 'La clave nueva debe tener al menos 6 caracteres');
    }
    const u = await Usuario.findById(idUsuario).select('+clave');
    if (!u || !verificarClave(String(claveActual), u.clave)) {
      throw new ErrorApp(401, 'La clave actual es incorrecta');
    }
    u.clave = hashClave(claveNueva);
    await u.save();
  }

  publica(sesion) {
    const { _id, nombre, usuario, rol, turno } = sesion;
    return { _id, nombre, usuario, rol, turno };
  }
}

module.exports = new AuthService();
