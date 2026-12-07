const mongoose = require('mongoose');
const { ROLES, TURNOS, ESTADOS_USUARIO } = require('../utils/constantes');

const UsuarioSchema = new mongoose.Schema({
  _id: { type: Number, required: true },
  nombre: {
    type: String,
    required: [true, 'El nombre es obligatorio'],
    trim: true,
    match: [/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]+$/, 'El nombre solo puede contener letras y espacios']
  },
  rol: {
    type: String,
    required: [true, 'El rol es obligatorio'],
    enum: { values: ROLES, message: `{VALUE} no es un rol válido. Use: ${ROLES.join(', ')}` }
  },
  turno: {
    type: String,
    required: [true, 'El turno es obligatorio'],
    enum: { values: TURNOS, message: `{VALUE} no es un turno válido. Use: ${TURNOS.join(', ')}` }
  },
  estado: {
    type: String,
    default: 'Activo',
    enum: { values: ESTADOS_USUARIO, message: `{VALUE} no es un estado válido. Use: ${ESTADOS_USUARIO.join(', ')}` }
  },
  // Campos agregados para el login simple
  usuario: {
    type: String,
    trim: true,
    lowercase: true,
    match: [/^[a-z0-9._]{3,20}$/, 'El usuario debe tener de 3 a 20 letras minúsculas, números, punto o guion bajo'],
    unique: true,
    sparse: true
  },
  // select: false => nunca se devuelve en las consultas, a menos que se pida
  clave: { type: String, select: false }
}, {
  collection: 'Usuarios',
  versionKey: false,
  // La clave (hash) nunca sale en las respuestas JSON
  toJSON: { transform: (doc, ret) => { delete ret.clave; return ret; } }
});

module.exports = mongoose.model('Usuario', UsuarioSchema);
