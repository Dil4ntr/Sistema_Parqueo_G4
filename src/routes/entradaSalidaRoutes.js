const express = require('express');
const router = express.Router();
const controller = require('../controllers/entradaSalidaController');
const validarId = require('../middleware/validarId');
const { permitir } = require('../middleware/auth');
const { PERMISOS } = require('../utils/constantes');

router.param('id', validarId);

router.get('/', controller.listar);                                  // ?estado=Activo&placa=ABC123
router.get('/cobro/:placa', controller.cobro);                       // cuánto pagar ahora (no cierra el ticket)
router.get('/:id', controller.obtener);
router.post('/entrada', controller.entrada);                         // { placa, idEspacio? }
router.post('/salida', controller.salida);                           // { placa, metodoPago }
router.delete('/:id', permitir(...PERMISOS.ADMIN), controller.anular);

module.exports = router;
