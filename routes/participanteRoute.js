import express from 'express';
import ParticipanteController from '../controllers/participanteController.js';
import AutenticacaoMiddleware from '../middlewares/autenticacaoMiddleware.js'

const router = express.Router();
const controladora = new ParticipanteController();
let auth = new AutenticacaoMiddleware();
router.post("/", auth.validar, (req, res) => {
    // #swagger.tags = ['Participante']
    // #swagger.summary = "Criar novo participante"
    controladora.entrar(req, res);
})

router.get("/:usuario/:sala", auth.validar, (req, res) => {
    // #swagger.tags = ['Participante']
    // #swagger.summary = "Obter participante por id de usuário e sala"
    controladora.procurarUsuarioSala(req, res);
})

export default router;