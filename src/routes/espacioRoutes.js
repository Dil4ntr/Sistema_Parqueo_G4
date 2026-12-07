const express = require('express');
const router = express.Router();
const controller = require('../controllers/espacioController');
const validarId = require('../middleware/validarId');
const { permitir } = require('../middleware/auth');
const { PERMISOS } = require('../utils/constantes');

router.param('id', validarId);

router.get('/', controller.listar);
router.get('/:id', controller.obtener);
router.post('/', permitir(...PERMISOS.GESTION), controller.crear);
router.put('/:id', permitir(...PERMISOS.GESTION), controller.actualizar);
router.delete('/:id', permitir(...PERMISOS.GESTION), controller.eliminar);

module.exports = router;
