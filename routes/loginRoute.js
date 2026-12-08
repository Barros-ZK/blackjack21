import express from 'express';
import LoginController from '../controllers/loginController.js';
import AutenticacaoMiddleware from '../middlewares/autenticacaoMiddleware.js';

const router = express.Router();
const auth = new AutenticacaoMiddleware();
const controladora = new LoginController();
router.get("/cookie", auth.validar, (req, res) => {
    // #swagger.tags = ['Login']
    // #swagger.summary = "Obtém o usuário logado a partir do cookie de autenticação"
    controladora.usuario(req, res);
})

router.post("/", (req, res) => {
    // #swagger.tags = ['Login']
    // #swagger.summary = "Gera a autenticação via JWT na cookie do navegador"
    controladora.validar(req, res);
})

export default router;