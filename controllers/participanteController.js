import jwt from 'jsonwebtoken';
import ParticipanteRepository from "../repositories/participanteRepository.js";
import ParticipanteEntity from "../entities/participanteEntity.js";

export default class ParticipanteController {
    #repoPart;

    constructor() {
        this.#repoPart = new ParticipanteRepository();
    }
    
    async entrar(req, res) {
        try {
            const token = req.cookies['token-blackjack'];
            const {sala} = req.body;
            if(token) {
                const payload = jwt.verify(token, "jackpot");
                const idUsuario = payload.id;
                const participante = new ParticipanteEntity(0, 0, 0, 0, 1000, sala, idUsuario);
                const result = await this.#repoPart.criar(participante);
                if(result) {
                    return res.status(201).json({sal_id: sala});
                }
    
                throw new Error("Erro ao criar participante");
            }
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }

    async sair(req, res) {
        try {
            const {id} = req.body;
            const result = await this.#repoPart.sair(id);
            if(result) {
                return res.status(200).json({msg: "Participante saiu da sala"});
            }

            throw new Error("Erro ao retirar participante");
            
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }

    async procurarUsuarioSala(req, res) {
        try {
            const {usuario, sala} = req.params;
            if(usuario && sala) {
                const participante = await this.#repoPart.obterPorUsuarioIdSalaId(usuario, sala);
                if(participante == null) 
                    return res.status(404).json({msg: "Nenhum participante encontrado!"});
    
                return res.status(200).json(usuario);
            } else {
                return res.status(400).json({msg: "Por favor preencha os campos corretamente"});
            }
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }
}