import express from 'express';
import UsuarioController from '../controllers/usuarioController.js';
import AutenticacaoMiddleware from '../middlewares/autenticacaoMiddleware.js'

const router = express.Router();
const controladora = new UsuarioController();
let auth = new AutenticacaoMiddleware();
router.get("/:id", auth.validar, (req, res) => {
    // #swagger.tags = ['Usuario']
    // #swagger.summary = "Obter usuário por id"
    controladora.obterPorId(req, res);
})

router.post("/", (req, res) => {
    // #swagger.tags = ['Usuario']
    // #swagger.summary = "Criar novo usuário"
    controladora.cadastrar(req, res);
})

export default router;