// Cálculo del cobro: se cobra por hora o fracción (se redondea hacia arriba), mínimo 1 hora.
const MS_POR_HORA = 60 * 60 * 1000;

function calcularMonto(fechaEntrada, fechaSalida, precioHora) {
  const ms = new Date(fechaSalida) - new Date(fechaEntrada);
  const horas = Math.max(1, Math.ceil(ms / MS_POR_HORA));
  return { horas, monto: horas * precioHora };
}

module.exports = { calcularMonto };
