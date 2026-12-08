import jwt from 'jsonwebtoken';
import SalaRepository from "../repositories/salaRepository.js";
import SalaEntity from "../entities/salaEntity.js";
import ParticipanteRepository from "../repositories/participanteRepository.js";
import ParticipanteEntity from "../entities/participanteEntity.js";

export default class SalaController {
    #repoSala;
    #repoPart;

    constructor() {
        this.#repoSala = new SalaRepository();
        this.#repoPart = new ParticipanteRepository();
    }

    async listar(req, res) {
        try {
            const lista = await this.#repoSala.listar();
            if(lista.length == 0) 
                return res.status(204).json({msg: "Nenhuma sala encontrada!"});

            return res.status(200).json(lista);
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }

    async criar(req, res) {
        try {
            const {nome} = req.body;
            if(nome) {
                const token = req.cookies['token-blackjack'];
                if(token) {
                    const payload = jwt.verify(token, "jackpot");
                    const idUsuario = payload.id;
                    const sala = new SalaEntity(0, nome, idUsuario);
                    let result = await this.#repoSala.criar(sala);
                    if(!result) {
                        throw new Error("Erro ao criar sala");
                    }

                    const participante = new ParticipanteEntity(0, 0, 0, 0, 1000, sala.sal_id, idUsuario);
                    result = await this.#repoPart.criar(participante);
                    if(!result) {
                        throw new Error("Erro ao criar dono da sala");
                    }
                    
                    return res.status(201).json({sal_id: sala.sal_id});
                }

                return res.status(401).json({msg: "Token inexistente!"});
            } else {
                return res.status(400).json({msg: "Por favor preencha os campos corretamente"});
            }
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }

    async encerrar(req, res) {
        try {
            const {id} = req.body;
            const result = await this.#repoSala.encerrar(id);
            if(result) {
                return res.status(200).json({msg: "Sala encerrada"});
            }

            throw new Error("Erro ao encerrar sala");
            
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }
}