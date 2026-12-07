const express = require('express');
const router = express.Router();
const controller = require('../controllers/vehiculoController');
const validarId = require('../middleware/validarId');
const { permitir } = require('../middleware/auth');
const { PERMISOS } = require('../utils/constantes');

router.param('id', validarId);

router.get('/', controller.listar);
router.get('/:id', controller.obtener);
router.post('/', controller.crear);
router.put('/:id', controller.actualizar);
router.delete('/:id', permitir(...PERMISOS.GESTION), controller.eliminar);

module.exports = router;
