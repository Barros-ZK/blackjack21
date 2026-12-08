import express from 'express';
import SalaController from '../controllers/salaController.js';
import AutenticacaoMiddleware from '../middlewares/autenticacaoMiddleware.js'

const router = express.Router();
const controladora = new SalaController();
let auth = new AutenticacaoMiddleware();
router.get("/", auth.validar, (req, res) => {
    // #swagger.tags = ['Sala']
    // #swagger.summary = "Listar salas disponíveis"
    controladora.listar(req, res);
})

router.post("/", auth.validar, (req, res) => {
    // #swagger.tags = ['Sala']
    // #swagger.summary = "Criar uma sala"
    controladora.criar(req, res);
})

router.delete("/", auth.validar, (req, res) => {
    // #swagger.tags = ['Sala']
    // #swagger.summary = "Encerrar uma sala"
    controladora.encerrar(req, res);
})



export default router;