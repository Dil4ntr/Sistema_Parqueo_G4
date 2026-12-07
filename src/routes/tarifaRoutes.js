const express = require('express');
const router = express.Router();
const controller = require('../controllers/tarifaController');
const validarId = require('../middleware/validarId');
const { permitir } = require('../middleware/auth');
const { PERMISOS } = require('../utils/constantes');

router.param('id', validarId);

router.get('/', controller.listar);
router.get('/:id', controller.obtener);
router.post('/', permitir(...PERMISOS.ADMIN), controller.crear);
router.put('/:id', permitir(...PERMISOS.ADMIN), controller.actualizar);
router.delete('/:id', permitir(...PERMISOS.ADMIN), controller.eliminar);

module.exports = router;
