// Error con código HTTP propio. El middleware de errores lo convierte en respuesta JSON.
class ErrorApp extends Error {
  constructor(estado, mensaje, detalles) {
    super(mensaje);
    this.name = 'ErrorApp';
    this.estado = estado;
    this.detalles = detalles;
  }
}

module.exports = { ErrorApp };
