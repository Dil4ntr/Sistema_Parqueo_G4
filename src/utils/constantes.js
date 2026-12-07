// Valores permitidos (enum) compartidos por los modelos, servicios y el frontend.
module.exports = {
  TIPOS_VEHICULO: ['Automovil', 'SUV', 'Pickup', 'Motocicleta'],
  ESTADOS_ESPACIO: ['Disponible', 'Ocupado'],
  ESTADOS_TICKET: ['Activo', 'Finalizado'],
  METODOS_PAGO: ['Efectivo', 'Tarjeta', 'SINPE Movil'],
  ESTADOS_PAGO: ['Pagado', 'Pendiente'],
  ROLES: ['Administrador', 'Supervisor', 'Encargado', 'Cajero'],
  TURNOS: ['Diurno', 'Nocturno'],
  ESTADOS_USUARIO: ['Activo', 'Inactivo'],
  // Grupos de roles para los permisos de las rutas
  PERMISOS: {
    TODOS: ['Administrador', 'Supervisor', 'Encargado', 'Cajero'],
    GESTION: ['Administrador', 'Supervisor'],
    ADMIN: ['Administrador']
  }
};
