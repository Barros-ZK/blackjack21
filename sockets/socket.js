import ParticipanteRepository from "../repositories/participanteRepository.js";
import SalaRepository from "../repositories/salaRepository.js";

export default function socketInit(io) {
    const repoPart = new ParticipanteRepository();
    const repoSala = new SalaRepository();

    io.on('connection', (socket) => {
        // O jogador entra na sala e o servidor guarda quem ele é nesta conexão.
        socket.on('sala:entrar', ({ sala, par_id }) => {
            socket.join(String(sala));
            socket.data.sala = String(sala);
            socket.data.par_id = String(par_id);
        });

        // Responde quais participantes estão conectados na sala agora.
        socket.on('sala:presentes', async ({ sala }, responder) => {
            const sockets = await io.in(String(sala)).fetchSockets();
            responder(sockets.map(s => s.data.par_id).filter(Boolean));
        });

        // Repassa cada evento do jogo para todos da sala, inclusive quem enviou.
        socket.on('sala:evento', (evento) => {
            io.to(String(evento.sala)).emit('sala:evento', evento);
        });

        // Quando a conexão cair, grava a saída do participante e avisa os outros.
        socket.on('disconnect', async () => {
            const { sala, par_id } = socket.data;
            if (!par_id) return;
            try {
                await repoPart.sair(par_id); // mesma operação do controller sair: preenche par_dtsaida
            } catch (ex) {
                console.log(ex);
            }
            io.to(sala).emit('sala:evento', { sala, tipo: 'saiu', par_id });

            // Sem participantes ativos (par_dtsaida nulo) a sala é encerrada, a mesma operação da rota DELETE /sala.
            try {
                const participantes = await repoPart.listarPorSala(sala);
                const restantes = (participantes ?? []).filter(p => p.par_dtsaida == null);
                if (restantes.length == 0) {
                    await repoSala.encerrar(sala);
                }
            } catch (ex) {
                console.log(ex);
            }
        });
    });
}