const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { autenticar } = require('../middleware/auth');

router.post('/login', authController.login);
router.post('/logout', autenticar, authController.logout);
router.get('/yo', autenticar, authController.yo);
router.put('/clave', autenticar, authController.cambiarClave);

module.exports = router;
