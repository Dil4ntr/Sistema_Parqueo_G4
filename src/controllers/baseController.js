// Este es un controlador generico que implementa CRUD  
// Los errores se lanzan y los atrapa el middleware de errores (respondiendo a la pregunta de sharon)
const { ErrorApp } = require('../utils/errorApp');

class BaseController {
  constructor(service, etiqueta) {
    this.service = service;
    this.etiqueta = etiqueta;
  }

  // Convierte ?campo=valor de la URL en un filtro, solo con campos que existen en el modelo
  filtroDesdeQuery(query) {
    const permitidos = Object.keys(this.service.Modelo.schema.paths).filter((p) => p !== 'clave' && p !== '__v');
    const filtro = {};
    for (const [campo, valor] of Object.entries(query)) {
      if (permitidos.includes(campo) && typeof valor === 'string') filtro[campo] = valor;
    }
    return filtro;
  }

  listar = async (req, res) => {
    res.json(await this.service.listar(this.filtroDesdeQuery(req.query)));
  };

  obtener = async (req, res) => {
    const doc = await this.service.obtener(req.params.id);
    if (!doc) throw new ErrorApp(404, `${this.etiqueta} no encontrado`);
    res.json(doc);
  };

  crear = async (req, res) => {
    res.status(201).json(await this.service.crear(req.body, req.usuario));
  };

  actualizar = async (req, res) => {
    const doc = await this.service.actualizar(req.params.id, req.body, req.usuario);
    if (!doc) throw new ErrorApp(404, `${this.etiqueta} no encontrado`);
    res.json(doc);
  };

  eliminar = async (req, res) => {
    const doc = await this.service.eliminar(req.params.id, req.usuario);
    if (!doc) throw new ErrorApp(404, `${this.etiqueta} no encontrado`);
    res.json({ mensaje: `${this.etiqueta} eliminado`, eliminado: doc });
  };
}

module.exports = BaseController;
