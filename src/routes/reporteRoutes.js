const express = require('express');
const router = express.Router();
const controller = require('../controllers/reporteController');
const { permitir } = require('../middleware/auth');
const { PERMISOS } = require('../utils/constantes');

// Para todos los usuarios con sesión (el panel del encargado los necesita)
router.get('/resumen', controller.resumen);
router.get('/ocupacion', controller.ocupacion);

// Reportes financieros y de análisis: solo Administrador y Supervisor
router.use(permitir(...PERMISOS.GESTION));
router.get('/ingresos', controller.ingresos);  
router.get('/ingresos/metodo-pago', controller.ingresosPorMetodo); 
router.get('/por-tipo', controller.porTipo);  
router.get('/vehiculos-frecuentes', controller.vehiculosFrecuentes); 

module.exports = router;
