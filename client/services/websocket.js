import { io } from "socket.io-client";

export const socket = io("http://localhost:5000", {
    autoConnect: true
});

socket.on("connect", () => {
    console.log("Conectado ao servidor!");
});

socket.on("disconnect", () => {
    console.log("Desconectado do servidor!");
});

socket.on("resposta", (data) => {
    console.log(data);
});