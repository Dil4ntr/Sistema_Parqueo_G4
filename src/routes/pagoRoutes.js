const express = require('express');
const router = express.Router();
const controller = require('../controllers/pagoController');
const validarId = require('../middleware/validarId');
const { permitir } = require('../middleware/auth');
const { PERMISOS } = require('../utils/constantes');

router.param('id', validarId);

router.get('/', controller.listar);                                        // ?estado=Pagado&idVehiculo=3
router.get('/:id', controller.obtener);
router.put('/:id', permitir(...PERMISOS.GESTION), controller.actualizar); // corregir método de pago

module.exports = router;
