import express from 'express';
import RodadaController from '../controllers/rodadaController.js';
import AutenticacaoMiddleware from '../middlewares/autenticacaoMiddleware.js'

const router = express.Router();
const controladora = new RodadaController();
let auth = new AutenticacaoMiddleware();
router.get("/jogadores/:sala", auth.validar, (req, res) => {
    // #swagger.tags = ['Rodada']
    // #swagger.summary = "Pegar jogadores"
    controladora.listarJogadores(req, res);
})

router.get("/cartas/:rodada", auth.validar, (req, res) => {
    // #swagger.tags = ['Rodada']
    // #swagger.summary = "Pegar cartas"
    controladora.listarCartas(req, res);
})

router.post("/criar", auth.validar, (req, res) => {
    // #swagger.tags = ['Rodada']
    // #swagger.summary = "Criar rodada"
    controladora.criar(req, res);
})

router.post("/aposta", auth.validar, (req, res) => {
    // #swagger.tags = ['Rodada']
    // #swagger.summary = "Criar aposta"
    controladora.criarAposta(req, res);
})

router.post("/primeirasCarta", auth.validar, (req, res) => {
    // #swagger.tags = ['Rodada']
    // #swagger.summary = "Pegar primeiras carta"
    controladora.pegarPrimeirasCarta(req, res);
})

router.post("/carta", auth.validar, (req, res) => {
    // #swagger.tags = ['Rodada']
    // #swagger.summary = "Pegar uma carta"
    controladora.pegarCarta(req, res);
})

router.post("/encerrar", auth.validar, (req, res) => {
    // #swagger.tags = ['Rodada']
    // #swagger.summary = "Encerrar rodada"
    controladora.encerrar(req, res);
})

export default router;