import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'path';
import loginRoute from './routes/loginRoute.js';
import participanteRoute from './routes/participanteRoute.js';
import rodadaRoute from './routes/rodadaRoute.js';
import salaRoute from './routes/salaRoute.js';
import usuarioRoute from './routes/usuarioRoute.js';
import swaggerUi from 'swagger-ui-express';
import {createRequire} from 'module';
const require = createRequire(import.meta.url);
const outputJson = require("./swagger-output.json");
import { fileURLToPath } from 'url';
const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import http from 'http';
const server = http.createServer(app);
import { Server } from 'socket.io';
import socketInit from './sockets/socket.js';
const io = new Server(server, { cors: { origin: ['http://localhost:3000', 'https://blackjack21-nu.vercel.app'], credentials: true } });
socketInit(io);

app.use(express.json());
app.use(cookieParser());
app.use(cors({origin: ['http://localhost:3000', 'https://blackjack21-nu.vercel.app'], credentials: true}))
app.use("/docs", swaggerUi.serve, swaggerUi.setup(outputJson));
app.use(express.static(__dirname + '/public'));

app.use("/login", loginRoute);
app.use("/participante", participanteRoute);
app.use("/rodada", rodadaRoute);
app.use("/sala", salaRoute);
app.use("/usuario", usuarioRoute);

server.listen('5000', function() {
    console.log('backend em execução');
})