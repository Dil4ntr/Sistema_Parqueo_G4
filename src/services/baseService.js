// CRUD genérico reutilizado por los servicios de cada colección para ahorrarnos tiempo y codigo repetido 
// Cada servicio hijo puede sobrescribir los "ganchos" para agregar sus propias reglas.
class BaseService {
  constructor(Modelo) {
    this.Modelo = Modelo;
  }

  // Quita campos que el cliente no debe controlar
  limpiar(datos) {
    const { _id, __v, ...resto } = datos || {};
    return resto;
  }

  // Ganchos (se sobrescriben en los servicios hijos) ---
  async prepararCreacion(datos, actor) { return datos; }
  async prepararActualizacion(datos, doc, actor) { return datos; }
  async validarEliminacion(doc, actor) {}

  // Operaciones CRUD ---
  async listar(filtro = {}, orden = { _id: 1 }) {
    return this.Modelo.find(filtro).sort(orden);
  }

  async obtener(id) {
    return this.Modelo.findById(id);
  }

  async crear(datos, actor) {
    const crearConId = require('../utils/crearConId');
    const preparados = await this.prepararCreacion(this.limpiar(datos), actor);
    return crearConId(this.Modelo, preparados);
  }

  // Se carga el documento, se modifica y se guarda con save(): así corren todas las validaciones del modelo
  async actualizar(id, datos, actor) {
    const doc = await this.Modelo.findById(id);
    if (!doc) return null;
    const preparados = await this.prepararActualizacion(this.limpiar(datos), doc, actor);
    doc.set(preparados);
    await doc.save();
    return doc;
  }

  async eliminar(id, actor) {
    const doc = await this.Modelo.findById(id);
    if (!doc) return null;
    await this.validarEliminacion(doc, actor);
    await doc.deleteOne();
    return doc;
  }
}

module.exports = BaseService;
