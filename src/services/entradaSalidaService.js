// Lógica central del parqueo: registrar entrada, calcular cobro, registrar salida y anular tickets
// MongoDB local (standalone) no ofrece transacciones, así que cada paso se protege con
// operaciones atómicas, los índices únicos parciales y, si algo falla, se deshace lo anterior.
const { Vehiculo, Espacio, EntradaSalida, Pago, Tarifa } = require('../models');
const crearConId = require('../utils/crearConId');
const siguienteId = require('../utils/siguienteId');
const { calcularMonto } = require('../utils/cobro');
const { ErrorApp } = require('../utils/errorApp');
const { PERMISOS } = require('../utils/constantes');

const liberarEspacio = (idEspacio) =>
  Espacio.updateOne({ _id: idEspacio }, { $set: { estado: 'Disponible', idVehiculo: null } });

const aNumero = (valor, campo) => {
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 1) throw new ErrorApp(400, `${campo} debe ser un número entero positivo`);
  return n;
};

class EntradaSalidaService {

//Consultas 

// Tickets con los datos del vehículo, del espacio y del pago unidos con $lookup
  detalle(match = {}) {
    return EntradaSalida.aggregate([
      { $match: match },
      { $lookup: { from: Vehiculo.collection.name, localField: 'idVehiculo', foreignField: '_id', as: 'vehiculo' } },
      { $lookup: { from: Espacio.collection.name, localField: 'idEspacio', foreignField: '_id', as: 'espacio' } },
      { $lookup: { from: Pago.collection.name, localField: '_id', foreignField: 'idEntradaSalida', as: 'pago' } },
      { $unwind: { path: '$vehiculo', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$espacio', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$pago', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          idVehiculo: 1, idEspacio: 1, fechaEntrada: 1, fechaSalida: 1, estado: 1,
          'vehiculo.placa': 1, 'vehiculo.marca': 1, 'vehiculo.modelo': 1, 'vehiculo.color': 1,
          'vehiculo.tipo': 1, 'vehiculo.propietario': 1,
          'espacio.numero': 1, 'espacio.tipo': 1,
          'pago._id': 1, 'pago.monto': 1, 'pago.metodoPago': 1, 'pago.estado': 1, 'pago.fechaPago': 1
        }
      },
      { $sort: { fechaEntrada: -1 } }
    ]);
  }

  async listar(query = {}) {
    const match = {};
    if (typeof query.estado === 'string' && query.estado) match.estado = query.estado;
    if (query.idVehiculo) match.idVehiculo = aNumero(query.idVehiculo, 'idVehiculo');
    if (query.idEspacio) match.idEspacio = aNumero(query.idEspacio, 'idEspacio');
    if (typeof query.placa === 'string' && query.placa) {
      const vehiculo = await Vehiculo.findOne({ placa: query.placa });
      if (!vehiculo) return [];
      match.idVehiculo = vehiculo._id;
    }
    return this.detalle(match);
  }

  async obtener(id) {
    const [ticket] = await this.detalle({ _id: aNumero(id, 'id') });
    return ticket || null;
  }

  async vehiculoPorPlaca(placa) {
    if (typeof placa !== 'string' || !placa.trim()) throw new ErrorApp(400, 'Debe indicar la placa');
    const vehiculo = await Vehiculo.findOne({ placa: placa.replace(/[-\s]/g, '').toUpperCase() });
    if (!vehiculo) {
      throw new ErrorApp(404, `El vehículo con placa ${placa.toUpperCase()} no está registrado. Regístrelo primero`);
    }
    return vehiculo;
  }

  // Entrada 

  // Reserva de forma atómica un espacio libre del mismo tipo que el vehículo.
  // Con findOneAndUpdate la búsqueda y la ocupación ocurren en un solo paso,
  // por lo que dos carros no pueden quedarse con el mismo espacio.
  async reservarEspacio(vehiculo, idEspacio) {
    const filtro = { tipo: vehiculo.tipo, estado: 'Disponible' };
    const pidioEspacio = idEspacio !== undefined && idEspacio !== null && idEspacio !== '';
    if (pidioEspacio) filtro._id = aNumero(idEspacio, 'idEspacio');

    const espacio = await Espacio.findOneAndUpdate(
      filtro,
      { $set: { estado: 'Ocupado', idVehiculo: vehiculo._id } },
      { sort: { numero: 1 }, returnDocument: 'after' }
    );
    if (espacio) return espacio;

    // No se pudo reservarse ningún espacio: si el cliente pidió uno específico, se verifica que exista y sea del tipo correcto
    if (pidioEspacio) {
      const pedido = await Espacio.findById(filtro._id);
      if (!pedido) throw new ErrorApp(404, 'El espacio indicado no existe');
      if (pedido.tipo !== vehiculo.tipo) {
        throw new ErrorApp(409, `El espacio ${pedido.numero} es para ${pedido.tipo} y el vehículo es ${vehiculo.tipo}`);
      }
      throw new ErrorApp(409, `El espacio ${pedido.numero} no está disponible`);
    }
    throw new ErrorApp(409, `No hay espacios disponibles para ${vehiculo.tipo}`);
  }

  async registrarEntrada({ placa, idEspacio }) {
    const vehiculo = await this.vehiculoPorPlaca(placa);

    if (await EntradaSalida.exists({ idVehiculo: vehiculo._id, estado: 'Activo' })) {
      throw new ErrorApp(409, `El vehículo ${vehiculo.placa} ya tiene un ticket activo`);
    }

    const espacio = await this.reservarEspacio(vehiculo, idEspacio);

    let ticket;
    try {
      ticket = await crearConId(EntradaSalida, {
        idVehiculo: vehiculo._id, idEspacio: espacio._id, fechaEntrada: new Date(), estado: 'Activo'
      });
    } catch (err) {
      await liberarEspacio(espacio._id);
      throw err;
    }

    try {
      await crearConId(Pago, { idEntradaSalida: ticket._id, idVehiculo: vehiculo._id, estado: 'Pendiente' });
    } catch (err) {
      await EntradaSalida.deleteOne({ _id: ticket._id });
      await liberarEspacio(espacio._id);
      throw err;
    }

    return this.obtener(ticket._id);
  }

  //Cobro y salida 

  async ticketActivoDe(vehiculo) {
    const ticket = await EntradaSalida.findOne({ idVehiculo: vehiculo._id, estado: 'Activo' });
    if (!ticket) throw new ErrorApp(404, `El vehículo ${vehiculo.placa} no tiene un ticket activo`);
    return ticket;
  }

  async tarifaDe(vehiculo) {
    const tarifa = await Tarifa.findOne({ tipo: vehiculo.tipo });
    if (!tarifa) throw new ErrorApp(409, `No hay una tarifa configurada para ${vehiculo.tipo}`);
    return tarifa;
  }

  // Fecha de salida: ahora, o la indicada a mano (solo Administrador y Supervisor, para correcciones)
  fechaDeSalida(fechaSalida, ticket, actor) {
    if (fechaSalida === undefined || fechaSalida === null || fechaSalida === '') return new Date();
    if (!PERMISOS.GESTION.includes(actor.rol)) {
      throw new ErrorApp(403, 'Solo un Administrador o Supervisor puede indicar la fecha de salida manualmente');
    }
    const manual = new Date(fechaSalida);
    if (isNaN(manual)) throw new ErrorApp(400, 'La fecha de salida no es válida');
    if (manual < ticket.fechaEntrada) throw new ErrorApp(400, 'La fecha de salida no puede ser anterior a la de entrada');
    if (manual > new Date(Date.now() + 60000)) throw new ErrorApp(400, 'La fecha de salida no puede estar en el futuro');
    return manual;
  }

  // Cuánto se debe pagar, sin cerrar el ticket (con la hora actual o con la fecha de salida indicada)
  async calcularCobro(placa, fechaSalida, actor) {
    const vehiculo = await this.vehiculoPorPlaca(placa);
    const ticket = await this.ticketActivoDe(vehiculo);
    const tarifa = await this.tarifaDe(vehiculo);
    const espacio = await Espacio.findById(ticket.idEspacio);
    const salida = this.fechaDeSalida(fechaSalida, ticket, actor);
    const { horas, monto } = calcularMonto(ticket.fechaEntrada, salida, tarifa.precioHora);
    return {
      idTicket: ticket._id, placa: vehiculo.placa, tipo: vehiculo.tipo, espacio: espacio ? espacio.numero : null,
      fechaEntrada: ticket.fechaEntrada, fechaCalculo: salida, horas, precioHora: tarifa.precioHora, monto
    };
  }

  async registrarSalida({ placa, metodoPago, fechaSalida }, actor) {
    const vehiculo = await this.vehiculoPorPlaca(placa);
    const ticket = await this.ticketActivoDe(vehiculo);
    const tarifa = await this.tarifaDe(vehiculo);

    const salida = this.fechaDeSalida(fechaSalida, ticket, actor);

    const { horas, monto } = calcularMonto(ticket.fechaEntrada, salida, tarifa.precioHora);

    // Se prepara y se valida el pago ANTES de modificar nada
    let pago = await Pago.findOne({ idEntradaSalida: ticket._id });
    if (!pago) {
      pago = new Pago({ _id: await siguienteId(Pago), idEntradaSalida: ticket._id, idVehiculo: vehiculo._id });
    }
    pago.set({ monto, metodoPago, estado: 'Pagado', fechaPago: salida });
    await pago.validate();

    // Cierre atómico del ticket que significa que si otro cajero ya lo cerró, no coincide el filtro
    const cerrado = await EntradaSalida.findOneAndUpdate(
      { _id: ticket._id, estado: 'Activo' },
      { $set: { fechaSalida: salida, estado: 'Finalizado' } },
      { returnDocument: 'after' }
    );
    if (!cerrado) throw new ErrorApp(409, 'El ticket ya fue cerrado');

    await pago.save();
    await liberarEspacio(ticket.idEspacio);

    const espacio = await Espacio.findById(ticket.idEspacio);
    return {
      mensaje: 'Salida registrada y pago realizado',
      comprobante: {
        idTicket: ticket._id, placa: vehiculo.placa, tipo: vehiculo.tipo, espacio: espacio ? espacio.numero : null,
        fechaEntrada: ticket.fechaEntrada, fechaSalida: salida, horas, precioHora: tarifa.precioHora,
        monto, metodoPago: pago.metodoPago
      }
    };
  }
  // Anulación que permite solo tickets activos 
  async anular(id) {
    const ticket = await EntradaSalida.findById(id);
    if (!ticket) return null;
    if (ticket.estado !== 'Activo') {
      throw new ErrorApp(409, 'Solo se pueden anular tickets activos; los finalizados forman parte del historial de ingresos');
    }
    await Pago.deleteOne({ idEntradaSalida: ticket._id, estado: 'Pendiente' });
    await liberarEspacio(ticket.idEspacio);
    await ticket.deleteOne();
    return ticket;
  }
}

module.exports = new EntradaSalidaService();
