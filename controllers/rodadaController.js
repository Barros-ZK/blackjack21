import RodadaRepository from "../repositories/rodadaRepository.js";
import RodadaEntity from "../entities/rodadaEntity.js";
import ParticipanteRepository from "../repositories/participanteRepository.js";
import CartaRepository from "../repositories/cartaRepository.js";
import CartaEntity from "../entities/cartaEntity.js";
import TurnoRepository from "../repositories/turnoRepository.js";
import TurnoEntity from "../entities/turnoEntity.js";
import ApostaEntity from "../entities/apostaEntity.js";
import ApostaRepository from "../repositories/apostaRepository.js";

export default class RodadaController {
    #repoRoda;
    #repoPart;
    #repoCart;
    #repoTurn;
    #repoApos;

    constructor() {
        this.#repoRoda = new RodadaRepository();
        this.#repoPart = new ParticipanteRepository();
        this.#repoCart = new CartaRepository();
        this.#repoTurn = new TurnoRepository();
        this.#repoApos = new ApostaRepository();
    }
    
    async atualizarSoma(participante, rodada) {
        const cartas = participante == null
            ? ((await this.#repoCart.obterPorRodada(rodada)) ?? []).filter(carta => carta.par_id == null)
            : await this.#repoCart.obterPorParticipanteRodada(participante, rodada);
        let soma = 0;
        let As = 0;
        for(let carta of cartas) {
            const valor = String(carta.car_valor).toUpperCase();
            if(valor != 'ACE') {
                if(valor == '10' || valor == 'JACK' || valor == 'QUEEN' || valor == 'KING') {
                    soma += 10;
                } else {
                    soma += Number(valor);
                }
            } else {
                soma += 11;
                As++;
            }
        }
        while(soma > 21 && As > 0) {
            soma -= 10;
            As--;
        }
    
        const turno = await this.#repoTurn.obterPorParticipanteRodada(participante, rodada);
        if(turno) {
            await this.#repoTurn.atualizarSoma(turno.tur_id, soma);
        }
    }

    async listarJogadores(req, res) {
        try {
            const {sala} = req.params;
            const lista = await this.#repoPart.listarPorSala(sala);

            return res.status(200).json(lista ?? []);
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }

    async listarCartas(req, res) {
        try {
            const {rodada} = req.params;
            const lista = await this.#repoCart.obterPorRodada(rodada);
            const ordenada = [...(lista ?? [])].sort((a, b) => Number(a.car_id) - Number(b.car_id));

            return res.status(200).json(ordenada);
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }

    async criar(req, res) {
        try {
            const {sala} = req.body;
            if(sala) {
                const response = await fetch('https://deckofcardsapi.com/api/deck/new/shuffle/?deck_count=1');
                const data = await response.json();
                if (!data.success) {
                    throw new Error("Erro ao buscar o baralho");
                }

                const baralho = data.deck_id;
                if(baralho != null) {
                    const rodada = new RodadaEntity(0, baralho, 0, 0, sala);
                    const result = await this.#repoRoda.criar(rodada);
                    if(result) {
                        return res.status(201).json({rod_id: rodada.rod_id});
                    }

                    throw new Error("Erro ao criar rodada");
                } else {
                    return res.status(500).json({msg: "Erro interno com o baralho!"});
                }
            } else {
                return res.status(400).json({msg: "Por favor preencha os campos corretamente"});
            }
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }

    async criarAposta(req, res) {
        try {
            const {par_id, rod_id, valorAposta} = req.body;
            if(par_id && rod_id && valorAposta) {
                const valor = Number(valorAposta);
                if(!Number.isFinite(valor) || valor <= 0) {
                    return res.status(400).json({msg: "Valor de aposta inválido"});
                }
    
                const participante = await this.#repoPart.obterPorId(par_id);
                if(!participante) {
                    return res.status(404).json({msg: "Participante não encontrado!"});
                }
                if(valor > Number(participante.par_saldo)) {
                    return res.status(400).json({msg: "Saldo insuficiente para essa aposta"});
                }
    
                const aposta = new ApostaEntity(0, valor, par_id, rod_id);
                await this.#repoApos.criar(aposta);
                const result = await this.#repoPart.mudarSaldo(par_id, (valor * -1));
                if(result) {
                    return res.status(201).json({msg: "Aposta criada com sucesso"});
                }
    
                throw new Error("Erro ao criar aposta");
            }
    
            return res.status(400).json({msg: "Por favor preencha os campos corretamente"});
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }

    async pegarPrimeirasCarta(req, res) {
        try {
            const {par_id, rod_id} = req.body;
            if(rod_id) {
                const rodada = await this.#repoRoda.obterPorId(rod_id);
                let participante = null;
                if(par_id != null) {
                    participante = await this.#repoPart.obterPorId(par_id);       
                }
                const response = await fetch(`https://deckofcardsapi.com/api/deck/${rodada.rod_codigobaralho}/draw/?count=2`);
                const data = await response.json();
                if (!data.success) {
                    throw new Error("Erro ao buscar o baralho");
                }
    
                const ordem = participante ? participante.par_ordem : 0;
                const idParticipante = par_id ?? null;

                const turnoExistente = await this.#repoTurn.obterPorParticipanteRodada(idParticipante, rod_id);
                if(!turnoExistente) {
                    await this.#repoTurn.criar(new TurnoEntity(0, 0, "Jogando", idParticipante, rod_id));
                }
    
                const carta = new CartaEntity(0, data.cards[0].code, data.cards[0].image, ordem, (idParticipante != null ? 'S' : 'N'), data.cards[0].value, data.cards[0].suit, idParticipante, rod_id);
                const carta2 = new CartaEntity(0, data.cards[1].code, data.cards[1].image, ordem, 'S', data.cards[1].value, data.cards[1].suit, idParticipante, rod_id);
    
                const result = await this.#repoCart.criar(carta);
                const result2 = await this.#repoCart.criar(carta2);
                if(result && result2) {
                    await this.atualizarSoma(idParticipante, rod_id);
                    return res.status(200).json({msg: "Cartas entregues com sucesso"});
                }
    
                throw new Error("Erro ao pegar cartas");
            }
    
            return res.status(400).json({msg: "Por favor preencha os campos corretamente"});
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }

    async pegarCarta(req, res) {
        try {
            const {par_id, rod_id} = req.body;
            if(rod_id) {
                const rodada = await this.#repoRoda.obterPorId(rod_id);
                let participante = null;
                if(par_id != null) {
                    participante = await this.#repoPart.obterPorId(par_id);
                }
                const response = await fetch(`https://deckofcardsapi.com/api/deck/${rodada.rod_codigobaralho}/draw/?count=1`);
                const data = await response.json();
                if (!data.success) {
                    throw new Error("Erro ao buscar o baralho");
                }
    
                const ordem = participante ? participante.par_ordem : 0;
                const idParticipante = par_id ?? null;
    
                const carta = new CartaEntity(0, data.cards[0].code, data.cards[0].image, ordem, 'S', data.cards[0].value, data.cards[0].suit, idParticipante, rod_id);
    
                const result = await this.#repoCart.criar(carta);
                if(result) {
                    await this.atualizarSoma(idParticipante, rod_id);
                    return res.status(200).json({msg: "Carta pega com sucesso"});
                }
    
                throw new Error("Erro ao pegar carta");
            }
    
            return res.status(400).json({msg: "Por favor preencha os campos corretamente"});
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }   
    
    
    async encerrar(req, res) {
        try {
            const {rod_id, pontuacoes} = req.body;
            if(rod_id && Array.isArray(pontuacoes)) {
                const dealer = pontuacoes.find(pontuacao => pontuacao.par_id == null);
                if(!dealer || dealer.pontos == null) {
                    return res.status(400).json({msg: "Pontuação do dealer não informada"});
                }
                const pontuacaoDealer = dealer.pontos;
                const dealerBlackjack = pontuacaoDealer === "blackjack";
    
                const turnoDealer = await this.#repoTurn.obterPorParticipanteRodada(null, rod_id);
                if(turnoDealer) {
                    await this.#repoTurn.atualizarStatus(turnoDealer.tur_id, !dealerBlackjack && Number(pontuacaoDealer) > 21 ? "Estourou" : "Ganhou");
                }
    
                for(let pontuacao of pontuacoes) {
                    if(pontuacao.par_id == null) continue;
    
                    const turno = await this.#repoTurn.obterPorParticipanteRodada(pontuacao.par_id, rod_id);
                    const aposta = await this.#repoApos.obterPorParticipanteRodada(pontuacao.par_id, rod_id);
                    if(!aposta) continue;
    
                    const definirStatus = async status => {
                        if(turno) await this.#repoTurn.atualizarStatus(turno.tur_id, status);
                    };
    
                    const blackjack = pontuacao.pontos === "blackjack";
                    const pontosJogador = Number(pontuacao.pontos);
                    const pontosDealer = Number(pontuacaoDealer);
    
                    if(!blackjack && pontosJogador > 21) {
                        await definirStatus("Estourou");
                    } else {
                        if(blackjack && !dealerBlackjack) {
                            await definirStatus("Ganhou");
                            await this.#repoPart.mudarSaldo(pontuacao.par_id, aposta.apo_valor * 2.5);
                        } else if(!blackjack && dealerBlackjack) {
                            await definirStatus("Perdeu");
                        } else if(blackjack && dealerBlackjack) {
                            await definirStatus("Ganhou");
                            await this.#repoPart.mudarSaldo(pontuacao.par_id, aposta.apo_valor);
                        } else {
                            if(pontosDealer > 21) {
                                await definirStatus("Ganhou");
                                await this.#repoPart.mudarSaldo(pontuacao.par_id, aposta.apo_valor * 2);
                            } else {
                                if(pontosJogador > pontosDealer) {
                                    await definirStatus("Ganhou");
                                    await this.#repoPart.mudarSaldo(pontuacao.par_id, aposta.apo_valor * 2);
                                } else if(pontosJogador == pontosDealer) {
                                    await definirStatus("Ganhou");
                                    await this.#repoPart.mudarSaldo(pontuacao.par_id, aposta.apo_valor);
                                } else {
                                    await definirStatus("Perdeu");
                                }
                            }
                        }
                    }
                }
    
                const result = await this.#repoRoda.terminar(rod_id);
                if(result) {
                    return res.status(200).json({msg: "Rodada terminada"});
                }
    
                throw new Error("Erro ao terminar rodada");
            }
    
            return res.status(400).json({msg: "Por favor preencha os campos corretamente"});
        } catch(ex) {
            console.log(ex);
            return res.status(500).json({msg: "Erro interno no servidor!"});
        }
    }    
}