// public/vistas/entidades.js
// Configuración de cada pantalla CRUD. Cada una usa la fábrica de crud.js.
import { crearVistaCrud } from './crud.js';
import { esc, etiqueta, colones, fecha, badge, placaHtml } from '../ui.js';

const TIPOS = ['Automovil', 'SUV', 'Pickup', 'Motocicleta'];
const METODOS = ['Efectivo', 'Tarjeta', 'SINPE Movil'];
const ROLES_USUARIO = ['Administrador', 'Supervisor', 'Encargado', 'Cajero'];
const TURNOS = ['Diurno', 'Nocturno'];

const TODOS = ROLES_USUARIO;
const GESTION = ['Administrador', 'Supervisor'];
const ADMIN = ['Administrador'];

// Para mostrar la placa en las tablas que solo guardan el id del vehículo
const cargarVehiculos = async (api) => ({ vehiculos: Object.fromEntries((await api('GET', '/vehiculos')).map((v) => [v._id, v])) });

// ------------------------------------------------------------------ Vehículos
export const vistaVehiculos = crearVistaCrud({
  titulo: 'Vehículos', icono: 'bi-car-front', endpoint: '/vehiculos', singular: 'vehículo', etiquetaGuardado: 'Vehículo',
  textoNuevo: 'Nuevo vehículo', textoEditar: (f) => `Editar vehículo ${f.placa}`,
  textoEliminar: (f) => `¿Eliminar el vehículo ${f.placa} de ${f.propietario}? No se puede eliminar si tiene historial de entradas y salidas.`,
  permisos: { crear: TODOS, editar: TODOS, eliminar: GESTION },
  filtros: [{ campo: 'tipo', etiqueta: 'Tipo', opciones: TIPOS }],
  columnas: [
    { campo: '_id', titulo: '#' },
    { campo: 'placa', titulo: 'Placa', formato: (f) => placaHtml(f.placa) },
    { campo: 'marca', titulo: 'Marca' },
    { campo: 'modelo', titulo: 'Modelo' },
    { campo: 'color', titulo: 'Color' },
    { campo: 'tipo', titulo: 'Tipo', formato: (f) => esc(etiqueta(f.tipo)), texto: (f) => etiqueta(f.tipo) },
    { campo: 'propietario', titulo: 'Propietario' }
  ],
  campos: [
    { nombre: 'placa', etiqueta: 'Placa', requerido: true, maxlength: 10, mitad: true, ayuda: 'De 5 a 8 letras o números. Se guarda en mayúsculas y sin guiones.' },
    { nombre: 'tipo', etiqueta: 'Tipo de vehículo', tipo: 'select', opciones: TIPOS, requerido: true, mitad: true },
    { nombre: 'marca', etiqueta: 'Marca', requerido: true, mitad: true },
    { nombre: 'modelo', etiqueta: 'Modelo', requerido: true, mitad: true },
    { nombre: 'color', etiqueta: 'Color', requerido: true, mitad: true },
    { nombre: 'propietario', etiqueta: 'Propietario', requerido: true, mitad: true, ayuda: 'Solo letras y espacios.' }
  ]
});

// ------------------------------------------------------------------ Espacios
export const vistaEspacios = crearVistaCrud({
  titulo: 'Espacios', icono: 'bi-p-square', endpoint: '/espacios', singular: 'espacio', etiquetaGuardado: 'Espacio',
  textoNuevo: 'Nuevo espacio', textoEditar: (f) => `Editar espacio ${f.numero}`,
  textoEliminar: (f) => `¿Eliminar el espacio ${f.numero}? No se puede eliminar si está ocupado o si tiene historial de tickets.`,
  nota: 'El estado de cada espacio cambia solo al registrar entradas y salidas.',
  permisos: { crear: GESTION, editar: GESTION, eliminar: GESTION },
  filtros: [
    { campo: 'estado', etiqueta: 'Estado', opciones: ['Disponible', 'Ocupado'] },
    { campo: 'tipo', etiqueta: 'Tipo', opciones: TIPOS }
  ],
  cargarExtra: cargarVehiculos,
  columnas: [
    { campo: '_id', titulo: '#' },
    { campo: 'numero', titulo: 'Número', formato: (f) => `<strong>${esc(f.numero)}</strong>` },
    { campo: 'tipo', titulo: 'Tipo', formato: (f) => esc(etiqueta(f.tipo)), texto: (f) => etiqueta(f.tipo) },
    { campo: 'estado', titulo: 'Estado', formato: (f) => badge(f.estado) },
    { titulo: 'Ocupado por', formato: (f, x) => (f.idVehiculo && x.vehiculos[f.idVehiculo] ? placaHtml(x.vehiculos[f.idVehiculo].placa) : '—'),
      texto: (f, x) => (f.idVehiculo && x.vehiculos[f.idVehiculo] ? x.vehiculos[f.idVehiculo].placa : '') }
  ],
  campos: [
    { nombre: 'numero', etiqueta: 'Número de espacio', requerido: true, maxlength: 3, mitad: true, ayuda: 'Una letra y dos dígitos. Ejemplo: A01.' },
    { nombre: 'tipo', etiqueta: 'Tipo de vehículo', tipo: 'select', opciones: TIPOS, requerido: true, mitad: true }
  ]
});

// ------------------------------------------------------------------ Pagos
export const vistaPagos = crearVistaCrud({
  titulo: 'Pagos', icono: 'bi-cash-coin', endpoint: '/pagos', singular: 'pago', etiquetaGuardado: 'Pago',
  textoNuevo: '', textoEditar: (f) => `Corregir método de pago #${f._id}`,
  nota: 'Los pagos se crean al registrar la entrada y se completan al registrar la salida. Aquí solo se puede corregir el método de un pago realizado.',
  permisos: { crear: [], editar: GESTION, eliminar: [] },
  puedeEditarFila: (f) => f.estado === 'Pagado',
  filtros: [
    { campo: 'estado', etiqueta: 'Estado', opciones: ['Pagado', 'Pendiente'] },
    { campo: 'metodoPago', etiqueta: 'Método', opciones: METODOS }
  ],
  cargarExtra: cargarVehiculos,
  ordenar: (a, b) => b._id - a._id,
  columnas: [
    { campo: '_id', titulo: '#' },
    { campo: 'idEntradaSalida', titulo: 'Ticket', formato: (f) => `#${esc(f.idEntradaSalida)}` },
    { titulo: 'Placa', formato: (f, x) => (x.vehiculos[f.idVehiculo] ? placaHtml(x.vehiculos[f.idVehiculo].placa) : '—'),
      texto: (f, x) => (x.vehiculos[f.idVehiculo] ? x.vehiculos[f.idVehiculo].placa : '') },
    { campo: 'monto', titulo: 'Monto', formato: (f) => esc(colones(f.monto)), texto: (f) => colones(f.monto) },
    { campo: 'metodoPago', titulo: 'Método', formato: (f) => esc(f.metodoPago ? etiqueta(f.metodoPago) : '—'), texto: (f) => etiqueta(f.metodoPago ?? '') },
    { campo: 'estado', titulo: 'Estado', formato: (f) => badge(f.estado) },
    { campo: 'fechaPago', titulo: 'Fecha de pago', formato: (f) => esc(fecha(f.fechaPago)), texto: (f) => fecha(f.fechaPago) }
  ],
  campos: [{ nombre: 'metodoPago', etiqueta: 'Método de pago', tipo: 'select', opciones: METODOS, requerido: true }]
});

// ------------------------------------------------------------------ Tarifas
export const vistaTarifas = crearVistaCrud({
  titulo: 'Tarifas', icono: 'bi-tags', endpoint: '/tarifas', singular: 'tarifa', etiquetaGuardado: 'Tarifa',
  textoNuevo: 'Nueva tarifa', textoEditar: (f) => `Editar tarifa de ${etiqueta(f.tipo)}`,
  textoEliminar: (f) => `¿Eliminar la tarifa de ${etiqueta(f.tipo)}? No se puede eliminar si hay vehículos de ese tipo.`,
  nota: 'Se cobra por hora o fracción, con un mínimo de una hora. Solo el Administrador puede cambiar las tarifas.',
  permisos: { crear: ADMIN, editar: ADMIN, eliminar: ADMIN },
  columnas: [
    { campo: '_id', titulo: '#' },
    { campo: 'tipo', titulo: 'Tipo de vehículo', formato: (f) => esc(etiqueta(f.tipo)), texto: (f) => etiqueta(f.tipo) },
    { campo: 'precioHora', titulo: 'Precio por hora', formato: (f) => `<strong>${esc(colones(f.precioHora))}</strong>`, texto: (f) => colones(f.precioHora) }
  ],
  campos: [
    { nombre: 'tipo', etiqueta: 'Tipo de vehículo', tipo: 'select', opciones: TIPOS, requerido: true, mitad: true },
    { nombre: 'precioHora', etiqueta: 'Precio por hora (₡)', tipo: 'number', min: 0, paso: 1, requerido: true, mitad: true }
  ]
});

// ------------------------------------------------------------------ Usuarios
export const vistaUsuarios = crearVistaCrud({
  titulo: 'Usuarios', icono: 'bi-people', endpoint: '/usuarios', singular: 'usuario', etiquetaGuardado: 'Usuario',
  textoNuevo: 'Nuevo usuario', textoEditar: (f) => `Editar usuario ${f.usuario || f.nombre}`,
  textoEliminar: (f) => `¿Eliminar al usuario ${f.nombre}? Para impedir su acceso sin borrarlo, cambie su estado a Inactivo.`,
  permisos: { crear: ADMIN, editar: ADMIN, eliminar: ADMIN },
  filtros: [
    { campo: 'rol', etiqueta: 'Rol', opciones: ROLES_USUARIO },
    { campo: 'estado', etiqueta: 'Estado', opciones: ['Activo', 'Inactivo'] }
  ],
  columnas: [
    { campo: '_id', titulo: '#' },
    { campo: 'nombre', titulo: 'Nombre' },
    { campo: 'usuario', titulo: 'Usuario' },
    { campo: 'rol', titulo: 'Rol', formato: (f) => badge(f.rol), texto: (f) => f.rol },
    { campo: 'turno', titulo: 'Turno' },
    { campo: 'estado', titulo: 'Estado', formato: (f) => badge(f.estado, f.estado === 'Activo' ? 'success' : 'secondary') }
  ],
  campos: [
    { nombre: 'nombre', etiqueta: 'Nombre completo', requerido: true, mitad: true, ayuda: 'Solo letras y espacios.' },
    { nombre: 'usuario', etiqueta: 'Usuario', requerido: true, mitad: true, maxlength: 20, ayuda: '3 a 20 letras minúsculas, números, punto o guion bajo.' },
    { nombre: 'rol', etiqueta: 'Rol', tipo: 'select', opciones: ROLES_USUARIO, requerido: true, mitad: true },
    { nombre: 'turno', etiqueta: 'Turno', tipo: 'select', opciones: TURNOS, requerido: true, mitad: true },
    { nombre: 'estado', etiqueta: 'Estado', tipo: 'select', opciones: ['Activo', 'Inactivo'], valorInicial: 'Activo', requerido: true, mitad: true },
    { nombre: 'clave', etiqueta: 'Clave', tipo: 'password', requeridoCrear: true, requeridoEditar: false, mitad: true,
      ayuda: 'Mínimo 6 caracteres. Al editar, déjela vacía para no cambiarla.' }
  ]
});
