'use client'
import { Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { ApiClient } from "@/utils/apiClient";
import { socket } from "@/services/websocket";

const participante = "token-blackjack";
const pausa_entre_etapas = 1100;        
const pausa_nova_rodada = 6000;         
const chave_dealer = "dealer";
const saldo_minimo = 10;


const esperar = ms => new Promise(resolver => setTimeout(resolver, ms));

function lerCookie(nome) {
    if (typeof document === "undefined") return null;
    const achado = document.cookie.split("; ").find(c => c.startsWith(`${nome}=`));
    return achado ? decodeURIComponent(achado.split("=")[1]) : null;
}

// O cookie guarda um JWT com o id do USUÁRIO (não o do participante). Aqui o payload só é lido; a validação continua no backend.
function idUsuarioDoToken(token) {
    try {
        const carga = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        return String(JSON.parse(atob(carga)).id);
    } catch {
        return null;
    }
}

// Id sempre como string para comparar cookie, API e websocket sem surpresa.
function idDe(participante) {
    const bruto = participante?.par_id;
    return bruto == null ? null : String(bruto);
}

// A deckofcardsapi devolve value: "ACE" | "KING" | "QUEEN" | "JACK" | "10" | "2".."9"
// e suit: "SPADES" | "HEARTS" | "DIAMONDS" | "CLUBS". Aqui aceito também o formato curto (A, K, Q, J, 0).
const ROTULOS = { ACE: "A", KING: "K", QUEEN: "Q", JACK: "J", "0": "10" };
const NAIPES = { SPADES: "♠", HEARTS: "♥", DIAMONDS: "♦", CLUBS: "♣" };

function rotuloValor(valor) {
    const texto = String(valor).toUpperCase();
    return ROTULOS[texto] ?? texto;
}

function pontosDaCarta(valor) {
    const rotulo = rotuloValor(valor);
    if (rotulo === "A") return 11;
    if (["K", "Q", "J"].includes(rotulo)) return 10;
    return Number(rotulo) || 0;
}

function calcularMao(cartas = []) {
    let soma = 0;
    let ases = 0;
    for (const carta of cartas) {
        const pontos = pontosDaCarta(carta.valor);
        soma += pontos;
        if (pontos === 11) ases++;
    }
    while (soma > 21 && ases > 0) {
        soma -= 10;
        ases--;
    }
    return soma;
}

// Converte uma carta vinda do backend para o formato usado na tela.
function normalizarCarta(bruta) {
    return {
        id: bruta.car_codigo,
        valor: String(bruta.car_valor),               // value da API de cartas
        naipe: NAIPES[String(bruta.car_naipe).toUpperCase()] ?? bruta.car_naipe ?? "", // suit da API de cartas
        imagem: bruta.car_imagem,                     // image da API (não usada no layout atual)
        participante: bruta.par_id == null ? chave_dealer : String(bruta.par_id), // par_id null = carta do dealer
        visivel: bruta.car_visivel,                   
    };
}


function CartasAnimadas({ cartas = [] }) {
    const assinatura = JSON.stringify(cartas);
    const [visiveis, setVisiveis] = useState(() => cartas.map((carta, indice) => ({
        carta,
        chave: carta.id ?? `${carta.valor}-${carta.naipe}-${indice}`,
        saindo: false,
    })));

    useEffect(() => {
        const novasCartas = cartas.map((carta, indice) => ({
            carta,
            chave: carta.id ?? `${carta.valor}-${carta.naipe}-${indice}`,
            saindo: false,
        }));
        setVisiveis(atuais => {
            const chavesNovas = new Set(novasCartas.map(item => item.chave));
            const removidas = atuais
                .filter(item => !chavesNovas.has(item.chave))
                .map(item => ({ ...item, saindo: true }));
            return [...removidas, ...novasCartas];
        });
        const timer = setTimeout(() => setVisiveis(atuais => atuais.filter(item => !item.saindo)), 460);
        return () => clearTimeout(timer);
        // A assinatura evita reiniciar a animação em cada renderização.
    }, [assinatura]);

    if (!visiveis.length) return <span className="sem-cartas">Aguardando cartas</span>;

    return (
        <div className="cartas">
            {visiveis.map(({ carta, chave, saindo }, indice) => {
                const vermelho = /♥|♦/.test(carta.naipe);
                const classes = `carta ${vermelho ? "vermelha" : ""} ${carta.oculta ? "carta-verso" : ""} ${saindo ? "carta-saindo" : "carta-entrando"}`;
                return (
                    <div className={classes} key={chave} style={saindo ? undefined : { animationDelay: `${indice * 0.12}s` }}>
                        {carta.oculta ? null : (
                            <>
                                <span>{rotuloValor(carta.valor)}</span>
                                <small>{carta.naipe}</small>
                            </>
                        )}
                    </div>
                );
            })}

            <style jsx>{`
                .cartas { min-height: clamp(54px, 9vh, 82px); display: flex; justify-content: center; align-items: center; gap: clamp(4px, .8vh, 9px); }
                .carta { width: clamp(38px, 6.4vh, 58px); height: clamp(54px, 9vh, 82px); padding: clamp(4px, .9vh, 8px); display: flex; flex-direction: column; justify-content: space-between; border: 1px solid #e8e4d7; border-radius: 8px; color: #20231f; background: linear-gradient(145deg, #fffef9, #e8e5da); box-shadow: 0 5px 12px #0005; font-size: clamp(12px, 2vh, 17px); font-weight: 700; }
                .carta small { align-self: flex-end; font-size: clamp(10px, 1.6vh, 13px); }
                .carta.vermelha { color: #b52e35; }
                .carta.carta-verso { border-color: #e0c779; background: repeating-linear-gradient(45deg, #174d3c 0 6px, #0f3a2d 6px 12px); }
                .carta-entrando { animation: entrar .42s cubic-bezier(.2,.8,.2,1) both; }
                .carta-saindo { animation: sair .38s ease-in both; }
                @keyframes entrar { from { opacity: 0; transform: translateY(-18px) rotate(-5deg) scale(.8); } to { opacity: 1; transform: translateY(0) rotate(0) scale(1); } }
                @keyframes sair { to { opacity: 0; transform: translateY(-16px) rotate(8deg) scale(.75); } }
                @media (prefers-reduced-motion: reduce) { .carta-entrando, .carta-saindo { animation-duration: .01s; animation-delay: 0s; } }
            `}</style>
        </div>
    );
}

function JogoConteudo() {
    const { id: salaId } = useParams();
    const router = useRouter();

    const [usuarioId, setUsuarioId] = useState(null);
    const [meuId, setMeuId] = useState(null);
    const [jogadores, setJogadores] = useState([]);
    const [rodadaId, setRodadaId] = useState(null);       // id da rodada atual (estado)
    const [ativos, setAtivos] = useState([]);              // ids dos jogadores que participam da rodada atual
    const [fase, setFase] = useState("espera");            // espera | apostas | distribuindo | decisoes | dealer | resultado
    const [jaAgi, setJaAgi] = useState(false);             // já apostei / já decidi nesta etapa
    const [vezDe, setVezDe] = useState(null);              // id do jogador que decide agora (um por vez, na ordem de ativos)
    const [maos, setMaos] = useState({});                  // { [par_id]: carta[] }
    const [mensagens, setMensagens] = useState(["Bem-vindo à mesa. Aguardando a próxima rodada."]);
    const [aposta, setAposta] = useState("");
    const [carregando, setCarregando] = useState(true);
    const [ocupado, setOcupado] = useState(false);

    const ctx = useRef({ meuId: null, rodadaId: null, ativos: [], fase: "espera" });
    const apostasRef = useRef(new Set());
    const decisoesRef = useRef(new Set());
    const tratarEventoRef = useRef(() => {});


    function mudarFase(nova) {
        ctx.current.fase = nova;
        setFase(nova);
    }

    function addMsg(texto) {
        setMensagens(atuais => [texto, ...atuais].slice(0, 30));
    }

    function emitir(tipo, dados = {}) {
        socket.emit("sala:evento", { sala: salaId, rod_id: ctx.current.rodadaId, tipo, ...dados });
    }

    // Define de quem é a vez de decidir: o primeiro jogador ativo que ainda não decidiu (os ativos já vêm na ordem da mesa).
    function atualizarVez() {
        const c = ctx.current;
        const proximo = c.fase === "decisoes" ? (c.ativos.find(id => !decisoesRef.current.has(id)) ?? null) : null;
        if (proximo !== null && proximo !== c.vez && proximo === c.meuId) addMsg("Sua vez de jogar.");
        c.vez = proximo;
        setVezDe(proximo);
    }


    // Pede ao servidor os par_id de quem está conectado na sala agora. Quem tem linha no banco mas não está na página não joga.
    function pedirPresentes() {
        return new Promise(resolver => {
            socket.timeout(3000).emit("sala:presentes", { sala: salaId }, (erro, ids) => resolver(erro ? null : ids));
        });
    }

    async function validarEntrada() {
        let usuario = await ApiClient.get("/login/cookie");
        usuario = usuario.usu_id;
        const resposta = await ApiClient.get(`/participante/${usuario}/${salaId}`);
        if(!resposta) {
            router.replace("/");
            return false;
        }
        return true;
    }

    async function carregarJogadores() {
        const resposta = await ApiClient.get(`/rodada/jogadores/${salaId}`);
        const todos = Array.isArray(resposta) ? resposta.filter(j => j.par_dtsaida == null) : [];
        
        let lista = [...todos].sort((a, b) => ((a.par_ordem ?? 0) - (b.par_ordem ?? 0)) || (Number(a.par_id) - Number(b.par_id)));
        
        for (let i = 0; i < lista.length; i++) {
            const usuario = await ApiClient.get(`/usuario/${lista[i].usu_id}`);
        
            lista[i].usu_nome = usuario.usu_nome;
        }
        
        setJogadores(lista);
        return { lista };
    }

    async function carregarMaos() {
        const rod = ctx.current.rodadaId;
        if (!rod) return {};
        const resposta = await ApiClient.get(`/rodada/cartas/${rod}`);
        const lista = (resposta?.cartas ?? resposta ?? []).map(normalizarCarta);
        const agrupado = {};
        for (const carta of lista) (agrupado[carta.participante] ??= []).push(carta);
        setMaos(agrupado);
        return agrupado;
    }

    // etapas da rodada (executadas só pelo coordenador)
    // Coordenador = primeiro jogador ativo. Só ele chama a API de cada etapa, senão todos os clientes
    // repetiriam a mesma chamada. Os demais apenas reagem aos eventos do websocket.
    function souCoordenador() {
        const { ativos: lista, meuId: eu } = ctx.current;
        return lista.length > 0 && lista[0] === eu;
    }

    async function iniciarRodada() {
        try {
            const { lista } = await carregarJogadores();
            if (!lista.length) return;
            const presentes = await pedirPresentes();
            const conectados = presentes ? lista.filter(j => presentes.includes(idDe(j))) : lista;
            if (!conectados.length) return;
            // Saldo abaixo do mínimo não joga. A conferência usa o saldo já atualizado pelo pagamento da rodada anterior.
            const semSaldo = conectados.filter(j => Number(j.par_saldo) < saldo_minimo);
            const aptos = conectados.filter(j => !semSaldo.includes(j));
            if (aptos.length) {
                const resposta = await ApiClient.post("/rodada/criar", { sala: salaId });
                const rodId = resposta?.rod_id;
                emitir("nova-rodada", { rod_id: rodId, ativos: aptos.map(idDe) });
            }
            // O aviso de expulsão vai depois da nova rodada, e com rod_id null para não ser ignorado pelo filtro de rodada.
            if (semSaldo.length) emitir("expulso", { rod_id: null, par_ids: semSaldo.map(idDe) });
        } catch {
            toast.error("Não foi possível iniciar a rodada.");
        }
    }

    async function distribuirCartas() {
        const { rodadaId: rod, ativos: lista } = ctx.current;
        try {
            // Cada chamada entrega 2 cartas a UM participante. par_id null = dealer (vai primeiro).
            for (const parId of [null, ...lista]) {
                await ApiClient.post("/rodada/primeirasCarta", { par_id: parId, rod_id: rod });
            }
            emitir("cartas-distribuidas");
        } catch {
            toast.error("Não foi possível distribuir as cartas.");
        }
    }

    async function vezDoDealer() {
        const { rodadaId: rod, ativos: lista } = ctx.current;
        try {
            emitir("dealer"); // revela a carta oculta para todos
            await esperar(pausa_entre_etapas);

            let todas = await carregarMaos();

            // Dealer compra com 16 ou menos e para com 17 ou mais.
            while (calcularMao(todas[chave_dealer]) <= 16) {
                await ApiClient.post("/rodada/carta", { par_id: null, rod_id: rod });
                todas = await carregarMaos();
                emitir("maos", { par_id: null });
                await esperar(pausa_entre_etapas);
            }

            const descrever = chave => {
                const cartas = todas[chave] ?? [];
                const pontos = calcularMao(cartas);
                return {
                    par_id: chave === chave_dealer ? null : chave,
                    pontos: cartas.length === 2 && pontos === 21 ? "blackjack" : pontos,
                };
            };
            
            const pontuacoes = [descrever(chave_dealer), ...lista.map(id => descrever(id))];

            await ApiClient.post("/rodada/encerrar", { rod_id: rod, pontuacoes });
            emitir("resultado", { pontuacoes });

            await esperar(pausa_nova_rodada);
            iniciarRodada();
        } catch {
            toast.error("Erro ao finalizar a rodada.");
        }
    }

    // Chamada sempre que um contador muda: se todos os ativos já agiram, avança para a próxima etapa.
    function verificarEtapa() {
        const c = ctx.current;
        if (!souCoordenador()) return;
        const todosAgiram = conjunto => c.ativos.every(id => conjunto.has(id));

        if (c.fase === "apostas" && todosAgiram(apostasRef.current)) {
            mudarFase("distribuindo"); // trava local para não disparar duas vezes
            distribuirCartas();
        } else if (c.fase === "decisoes" && todosAgiram(decisoesRef.current)) {
            mudarFase("dealer");
            vezDoDealer();
        }
    }


    function mensagemDeResultado(pontuacoes = []) {
        const dealer = pontuacoes[0];
        const eu = pontuacoes.find(p => String(p.par_id) === ctx.current.meuId);
        if (!dealer || !eu) return "Rodada encerrada.";
        const bjEu = eu.pontos === "blackjack";
        const bjDealer = dealer.pontos === "blackjack";
        if (!bjEu && eu.pontos > 21) return "Você estourou e perdeu a aposta.";
        if (bjEu && !bjDealer) return "Blackjack! Você ganhou.";
        if (!bjEu && bjDealer) return "O dealer fez blackjack. Você perdeu.";
        if (bjEu && bjDealer) return "Empate com blackjack. Aposta devolvida.";
        if (dealer.pontos > 21) return "O dealer estourou. Você ganhou!";
        if (eu.pontos > dealer.pontos) return "Você ganhou!";
        if (eu.pontos === dealer.pontos) return "Empate. Aposta devolvida.";
        return "Você perdeu esta rodada.";
    }


    async function tratarEvento(evento) {
        const c = ctx.current;
        // Ignora eventos de uma rodada que não é a atual (exceto o início de uma nova).
        if (evento.tipo !== "nova-rodada" && evento.rod_id != null && String(evento.rod_id) !== c.rodadaId) return;

        try {
            switch (evento.tipo) {
                case "nova-rodada": {
                    apostasRef.current = new Set();
                    decisoesRef.current = new Set();
                    const lista = (evento.ativos ?? []).map(String);
                    c.rodadaId = String(evento.rod_id);
                    c.ativos = lista;
                    c.vez = null;
                    setRodadaId(c.rodadaId);
                    setAtivos(lista);
                    setVezDe(null);
                    setMaos({});          // as cartas da rodada anterior saem com animação
                    setJaAgi(false);
                    mudarFase("apostas");
                    await carregarJogadores(); // atualiza lista de jogadores e saldos
                    addMsg(lista.includes(c.meuId)
                        ? "Nova rodada. Faça sua aposta."
                        : "Rodada em andamento. Você entra na próxima.");
                    break;
                }
                case "aposta":
                    apostasRef.current.add(String(evento.par_id));
                    verificarEtapa();
                    break;
                case "cartas-distribuidas": {
                    mudarFase("decisoes");
                    setJaAgi(false);
                    const todas = await carregarMaos();
                    addMsg("Cartas distribuídas.");
                    // Blackjack natural: não há o que decidir.
                    for (const id of c.ativos) {
                        if ((todas[id] ?? []).length === 2 && calcularMao(todas[id]) === 21) decisoesRef.current.add(id);
                    }
                    if (decisoesRef.current.has(c.meuId)) {
                        addMsg("Blackjack!");
                        setJaAgi(true);
                    }
                    atualizarVez();
                    verificarEtapa();
                    break;
                }
                case "maos":
                    if (String(evento.par_id) !== c.meuId) await carregarMaos();
                    break;
                case "decisao":
                    decisoesRef.current.add(String(evento.par_id));
                    atualizarVez();
                    verificarEtapa();
                    break;
                case "dealer":
                    mudarFase("dealer");
                    await carregarMaos();
                    addMsg("Vez do dealer.");
                    break;
                case "resultado":
                    mudarFase("resultado");
                    await Promise.all([carregarMaos(), carregarJogadores()]);
                    addMsg(mensagemDeResultado(evento.pontuacoes));
                    break;
                case "expulso":
                    if ((evento.par_ids ?? []).map(String).includes(c.meuId)) {
                        toast.error(`Saldo abaixo de ${saldo_minimo}. Você foi retirado da sala.`);
                        router.replace('/salas');
                    }
                    break;
                case "saiu": {
                    const sai = String(evento.par_id);
                    c.ativos = c.ativos.filter(id => id !== sai);
                    setAtivos(c.ativos);
                    atualizarVez();
                    verificarEtapa();
                    break;
                }
                default:
                    break;
            }
        } catch {
            toast.error("Erro ao sincronizar a mesa.");
        }
    }
    tratarEventoRef.current = tratarEvento;

    // ações do jogador
    async function enviarAposta(evento) {
        evento.preventDefault();
        const valor = Number(aposta);
        if (!Number.isFinite(valor) || valor <= 0) {
            toast.error("Informe um valor de aposta válido.");
            return;
        }
        if (saldo != null && valor > Number(saldo)) {
            toast.error("Saldo insuficiente para essa aposta.");
            return;
        }
        setOcupado(true);
        try {
            await ApiClient.post("/rodada/aposta", { par_id: meuId, rod_id: rodadaId, valorAposta: valor });
            setJaAgi(true);
            setAposta("");
            addMsg(`Aposta de ${valor.toLocaleString("pt-BR")} registrada.`);
            emitir("aposta", { par_id: meuId });
            await carregarJogadores(); // saldo já descontado
        } catch {
            toast.error("Não foi possível registrar a aposta.");
        } finally {
            setOcupado(false);
        }
    }

    function finalizarMinhaVez(acao) {
        setJaAgi(true);
        emitir("decisao", { par_id: ctx.current.meuId, acao });
    }

    async function pegarCarta() {
        setOcupado(true);
        try {
            await ApiClient.post("/rodada/carta", { par_id: meuId, rod_id: rodadaId });
            const todas = await carregarMaos();
            emitir("maos", { par_id: meuId }); // os outros jogadores atualizam as cartas
            const pontos = calcularMao(todas[meuId]);
            if (pontos > 21) {
                addMsg("Você estourou.");
                finalizarMinhaVez("estourou");
            } else if (pontos === 21) {
                finalizarMinhaVez("manter");
            }
        } catch {
            toast.error("Não foi possível pegar a carta.");
        } finally {
            setOcupado(false);
        }
    }

    // ciclo de vida
    useEffect(() => {
        async function carregarUsuario() {
            try {
                const usuario = await ApiClient.get("/login/cookie");
                setUsuarioId(usuario?.usu_id != null ? String(usuario.usu_id) : null);
            } catch {
                toast.error("Não foi possível identificar o usuário.");
            }
        }
        carregarUsuario();
    }, []);

    useEffect(() => {
        if (!usuarioId || !salaId) return;
        let ativa = true;
        const aoReceber = dados => tratarEventoRef.current(dados);
        socket.on("sala:evento", aoReceber);
        
        (async () => {
            try {
                if (!(await validarEntrada())) return;
                const { lista } = await carregarJogadores();
                if (!ativa) return;
                // O token guarda o id do usuário; o participante é o da lista cujo usu_id é o dele.
                const eu = lista.find(j => String(j.usu_id) === usuarioId);
                if (!eu) {
                    toast.error("Você não é um participante desta sala.");
                    return;
                }
                const id = idDe(eu);
                ctx.current.meuId = id;
                setMeuId(id);
                if (!socket.connected) socket.connect();
                socket.emit("sala:entrar", { sala: salaId, par_id: id });
                // O jogador mais antigo da sala (menor par_ordem) inicia a primeira rodada.
                const presentes = await pedirPresentes();
                const maisAntigo = presentes ? lista.find(j => presentes.includes(idDe(j))) : lista[0];
                if (!ativa) return;
                if (maisAntigo && idDe(maisAntigo) === id) {
                    iniciarRodada();
                }
            } catch {
                if (ativa) toast.error("Não foi possível carregar a sala.");
            } finally {
                if (ativa) setCarregando(false);
            }
        })();

        return () => {
            ativa = false;
            socket.off("sala:evento", aoReceber);
            socket.disconnect(); // sair da página conta como sair da sala e dispara o "saiu"
        };
    }, [usuarioId, salaId]);

    // valores derivados para a tela
    const participando = ativos.includes(meuId);
    const meuJogador = jogadores.find(j => idDe(j) === meuId);
    const saldo = meuJogador?.par_saldo ?? null;    
    const saldoFormatado = saldo != null ? `R$ ${Number(saldo).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—";
    const minhaMao = maos[meuId] ?? [];
    const valorMinhaMao = calcularMao(minhaMao);

    const dealerRevelado = fase === "dealer" || fase === "resultado";
    const maoDealer = maos[chave_dealer] ?? [];
    const cartasDealer = maoDealer.map((carta, indice) => ({
        ...carta,
        // A carta oculta (visivel === 'N') fica virada até a vez do dealer.
        oculta: !dealerRevelado && carta.visivel === 'N',
    }));
    const textoDealer = !cartasDealer.length ? null
        : dealerRevelado ? String(calcularMao(maoDealer))
        : `? + ${calcularMao(cartasDealer.filter(carta => !carta.oculta))}`;

    const jogadoresVisiveis = rodadaId ? jogadores.filter(j => ativos.includes(idDe(j))) : jogadores;

    const mostrarAposta = participando && fase === "apostas" && !jaAgi;
    const mostrarDecisao = participando && fase === "decisoes" && vezDe === meuId && !jaAgi;

    function textoDeEspera() {
        if (!participando && rodadaId) return "Aguarde: você entra na próxima rodada.";
        if (fase === "apostas") return "Aposta enviada. Aguardando os outros jogadores.";
        if (fase === "distribuindo") return "Distribuindo as cartas.";
        if (fase === "decisoes") return jaAgi ? "Decisão enviada. Aguardando os outros jogadores." : "Aguarde a sua vez de jogar.";
        if (fase === "dealer") return "O dealer está jogando.";
        if (fase === "resultado") return "Rodada encerrada. Uma nova rodada começa em instantes.";
        return "Aguardando a próxima rodada.";
    }

    return (
        <main className="pagina-jogo">
            <header className="cabecalho">
                <div>
                    <span className="sobretitulo">BLACKJACK · 21</span>
                    <h1>Mesa de jogo</h1>
                </div>
                <div className="info-topo">
                    <span className="saldo-atual">Saldo: <strong>{saldoFormatado}</strong></span>
                    <span className="sala-id">Sala {salaId}</span>
                </div>
            </header>

            <div className="mesa">
                <section className="area-dealer" aria-label="Cartas do dealer">
                    <div className="identificacao">
                        <span className="icone-dealer">♠</span>
                        <div>
                            <h2>Dealer</h2>
                            <p>{textoDealer ? `Pontos: ${textoDealer}` : "Crupiê"}</p>
                        </div>
                    </div>
                    <CartasAnimadas cartas={cartasDealer} />
                </section>

                <section className="area-jogadores" aria-label="Jogadores">
                    {carregando ? <p className="aviso">Carregando jogadores...</p> : jogadoresVisiveis.length === 0 ? (
                        <p className="aviso">Ainda não há jogadores nesta sala.</p>
                    ) : jogadoresVisiveis.map((jogador, indice) => {
                        const jogadorId = idDe(jogador);
                        const ehEu = jogadorId === meuId;
                        const nome = jogador.usu_nome;
                        return (
                            <article className={`jogador ${ehEu ? "jogador-ativo" : ""}`} key={jogadorId ?? indice}>
                                <div className="jogador-info">
                                    <span className="avatar">{String(nome).slice(0, 1).toUpperCase()}</span>
                                    <div>
                                        <h3>{nome}</h3>
                                        {(maos[jogadorId] ?? []).length > 0 ? <p>Pontos: {calcularMao(maos[jogadorId])}</p> : null}
                                        {ehEu ? <p>Você</p> : null}
                                        {fase === "decisoes" && jogadorId === vezDe ? <p>Jogando agora</p> : null}
                                    </div>
                                </div>
                                <CartasAnimadas cartas={maos[jogadorId] ?? []} />
                            </article>
                        );
                    })}
                </section>
            </div>

            <section className="painel-inferior" aria-label="Mensagens, apostas e decisões">
                {mostrarAposta ? (
                    <form className="form-aposta" onSubmit={enviarAposta}>
                        <label htmlFor="valor-aposta">Sua aposta</label>
                        <div className="campo-aposta">
                            <span>R$</span>
                            <input id="valor-aposta" type="number" min="1" step="1" placeholder="0" value={aposta} onChange={evento => setAposta(evento.target.value)} disabled={ocupado} autoFocus />
                            <button type="submit" disabled={ocupado}>Apostar</button>
                        </div>
                        <small>Faça sua aposta para começar.</small>
                    </form>
                ) : mostrarDecisao ? (
                    <div className="decisao">
                        <h2>Sua decisão</h2>
                        <div className="botoes">
                            <button type="button" className="botao-pegar" onClick={pegarCarta} disabled={ocupado}>Pegar carta</button>
                            <button type="button" className="botao-manter" onClick={() => finalizarMinhaVez("manter")} disabled={ocupado}>Manter</button>
                        </div>
                        <div className="resumo">
                            <span>Valor da mão: <strong>{valorMinhaMao}</strong></span>
                            <span>Saldo: <strong>{saldoFormatado}</strong></span>
                        </div>
                    </div>
                ) : (
                    <div className="mensagens">
                        <h2>Mensagens da mesa</h2>
                        <p className="status-espera">{textoDeEspera()}</p>
                        <div className="lista-mensagens">
                            {mensagens.map((mensagem, indice) => (
                                <p key={indice} className={indice === 0 ? "mensagem-recente" : undefined}>{mensagem}</p>
                            ))}
                        </div>
                    </div>
                )}
            </section>

            <style jsx>{`
                :global(html), :global(body) { margin: 0; overflow: hidden; }
                * { box-sizing: border-box; }
                .pagina-jogo { position: fixed; inset: 0; display: flex; flex-direction: column; gap: clamp(8px, 1.6vh, 18px); padding: clamp(10px, 2vh, 28px) clamp(16px, 4vw, 56px); overflow: hidden; color: #f4f3ec; background: radial-gradient(ellipse at 50% 30%, #174d3c 0%, #0c3028 48%, #091d19 100%); font-family: Arial, sans-serif; }
                .cabecalho { flex: 0 0 auto; width: 100%; max-width: 1200px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; }
                .sobretitulo { color: #d7bc73; font-size: 11px; font-weight: 700; letter-spacing: .2em; }
                h1 { margin: 5px 0 0; font-size: clamp(20px, 4vh, 34px); }
                .info-topo { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
                .saldo-atual { color: #e5d39a; font-size: 13px; }
                .saldo-atual strong { color: #f4f3ec; font-size: clamp(15px, 2.4vh, 20px); }
                .sala-id { color: #d5dfd8; font-size: 13px; }
                .mesa { flex: 1 1 0; min-height: 0; width: 100%; max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; overflow: hidden; border: 1px solid rgba(220, 196, 123, .45); border-radius: 22px; background: linear-gradient(145deg, rgba(20, 92, 67, .92), rgba(11, 57, 43, .97)); box-shadow: inset 0 0 45px rgba(0, 0, 0, .18), 0 20px 50px #06171280; }
                .area-dealer { flex: 1 1 0; min-height: 0; padding: clamp(8px, 1.8vh, 22px) 26px; display: flex; flex-direction: column; align-items: center; justify-content: center; border-bottom: 1px solid rgba(220, 196, 123, .28); }
                .identificacao { display: flex; align-items: center; gap: 10px; margin-bottom: clamp(6px, 1.2vh, 12px); text-align: left; }
                .icone-dealer { display: grid; width: 38px; height: 38px; place-items: center; border-radius: 50%; color: #12392d; background: #d7bc73; font-size: 20px; }
                .identificacao h2, .identificacao p, .jogador h3, .jogador p { margin: 0; }
                .identificacao h2 { font-size: 16px; }
                .identificacao p, .jogador p { margin-top: 4px; color: #c4d2c9; font-size: 12px; }
                .area-jogadores { flex: 1.25 1 0; min-height: 0; padding: clamp(8px, 1.8vh, 22px); display: flex; align-items: stretch; gap: 16px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
                .area-jogadores::-webkit-scrollbar { display: none; }
                .jogador { min-width: 130px; min-height: 0; flex: 1; padding: clamp(8px, 1.6vh, 16px); display: flex; flex-direction: column; justify-content: space-between; border: 1px solid rgba(234, 232, 209, .2); border-radius: 14px; background: rgba(3, 32, 24, .28); }
                .jogador-ativo { border-color: #e0c779; box-shadow: 0 0 0 1px #e0c77950, 0 0 22px #dfc67520; }
                .jogador-info { display: flex; align-items: center; gap: 10px; margin-bottom: clamp(8px, 2vh, 20px); }
                .avatar { display: grid; width: 36px; height: 36px; place-items: center; border-radius: 50%; color: #15382d; background: #e8dfc1; font-weight: 700; }
                .jogador h3 { font-size: 14px; }
                .aviso { margin: auto; color: #c3d2c8; font-size: 13px; }
                .painel-inferior { flex: 0 0 auto; width: 100%; max-width: 1200px; height: clamp(150px, 24vh, 200px); margin: 0 auto; padding: clamp(8px, 1.6vh, 18px) 22px; display: grid; grid-template-columns: 1fr; overflow: hidden; border: 1px solid rgba(220, 196, 123, .22); border-radius: 16px; background: rgba(5, 24, 20, .74); }
                .mensagens { display: flex; flex-direction: column; min-height: 0; }
                .mensagens h2, .decisao h2 { margin: 0 0 clamp(4px, 1vh, 9px); color: #e5d39a; font-size: 13px; }
                .status-espera { margin: 0 0 clamp(4px, .8vh, 8px); color: #f4f3ec; font-size: 14px; font-weight: 700; }
                .lista-mensagens { flex: 1; min-height: 0; overflow-y: auto; scrollbar-width: none; }
                .lista-mensagens::-webkit-scrollbar { display: none; }
                .lista-mensagens p { margin: 0 0 5px; color: #d4dfd8; font-size: 13px; }
                .lista-mensagens p.mensagem-recente { color: #f4f3ec; font-size: 15px; font-weight: 700; }
                .form-aposta { width: 100%; max-width: 420px; margin: auto; display: flex; flex-direction: column; justify-content: center; gap: 7px; }
                .form-aposta label { color: #e5d39a; font-size: 13px; font-weight: 700; }
                .campo-aposta { display: flex; align-items: center; overflow: hidden; border: 1px solid #63776c; border-radius: 8px; background: #102b23; }
                .campo-aposta span { padding-left: 11px; color: #b9c9bd; }
                .campo-aposta input { width: 100%; min-width: 0; padding: 11px 8px; border: 0; outline: 0; color: #fff; background: transparent; }
                .campo-aposta button { align-self: stretch; padding: 0 14px; border: 0; color: #172a20; background: #d7bc73; font-weight: 700; cursor: pointer; }
                .campo-aposta button:disabled, .campo-aposta input:disabled { opacity: .55; cursor: not-allowed; }
                .form-aposta > small { color: #afc0b5; font-size: 11px; }
                .decisao { display: flex; flex-direction: column; gap: clamp(6px, 1.2vh, 14px); min-height: 0; justify-content: space-between; }
                .botoes { display: flex; gap: 12px; flex-wrap: wrap; }
                .botoes button { min-width: 140px; padding: clamp(8px, 1.4vh, 12px) 20px; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; }
                .botoes button:disabled { opacity: .55; cursor: not-allowed; }
                .botao-pegar { border: 0; color: #172a20; background: #d7bc73; }
                .botao-manter { border: 1px solid #d7bc73; color: #e5d39a; background: transparent; }
                .resumo { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding-top: clamp(6px, 1vh, 12px); border-top: 1px solid rgba(220, 196, 123, .22); color: #c4d2c9; font-size: 13px; }
                .resumo strong { color: #f4f3ec; font-size: 15px; }
                @media (max-width: 680px) { .pagina-jogo { padding-left: 12px; padding-right: 12px; } .painel-inferior { padding-left: 14px; padding-right: 14px; } }
            `}</style>
        </main>
    );
}

export default function Jogo() {
    return (
        <Suspense fallback={<div>Carregando jogo...</div>}>
            <JogoConteudo />
        </Suspense>
    );
}