const express = require('express');
const router = express.Router();
const { verificarToken, verificarRol } = require('../middlewares/auth.middleware');
const { validar } = require('../middlewares/validar.middleware');
const { validarIdParam, validarCrearMovimiento, validarActualizarMovimiento } = require('../utils/validators');
const { obtenerTodos, obtenerCategorias, obtenerBalance, obtenerResumen, crear, actualizar, anular } = require('../controllers/gasto.controller');

const soloFinanzas = verificarRol('Superadmin', 'Administrador', 'Tesorero');

router.use(verificarToken);

router.get('/',          soloFinanzas, obtenerTodos);
router.get('/categorias', soloFinanzas, obtenerCategorias);
router.get('/balance',   soloFinanzas, obtenerBalance);
router.get('/resumen',   soloFinanzas, obtenerResumen);
router.post('/',         soloFinanzas, validarCrearMovimiento, validar, crear);
router.put('/:id',       soloFinanzas, validarActualizarMovimiento, validar, actualizar);
router.post('/:id/anular', verificarRol('Superadmin', 'Administrador'), validarIdParam, validar, anular);

module.exports = router;

