'use client'
import Link from "next/link";
import { useRef } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { ApiClient } from "@/utils/apiClient";



export default function FormSignin() {
    const email = useRef("");
    const senha = useRef("");
    const senha2 = useRef("");

    const router = useRouter();

    async function entrar() {
        const obj = {
            email: email.current.value,
            senha: senha.current.value,
            senha2: senha2.current.value
        }
        if(obj.email && obj.senha && obj.senha2) {
            if(obj.senha == obj.senha2) {
                const resposta = await ApiClient.post("/login", obj);
                if(resposta) {
                    toast.success("Bem-vindo!");
                    router.replace("/");
                } else {
                    alert("Erro ao entrar, tente novamente")
                }
                const response = await fetch("http://localhost:5000/login", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(obj)
                });
            } else {
                alert("As senhas informadas são diferentes");
            }
        } else {
            alert("Todos os campos devem estar preenchidos");
        }
    }

    return (
        <div>
            <h1 className="d-flex justify-content-center">Entrar na sua conta</h1>
            <div className="d-flex justify-content-center">
                <div className="col-md-6">
                    <div className="form-group">
                        <label>Email:</label>
                        <input ref={email} className="form-control" type="email"></input>
                    </div>
                    <div className="form-group">
                        <label>Senha:</label>
                        <input ref={senha} className="form-control" type="password"></input>
                    </div>
                    <div className="form-group">
                        <label>Confirmar senha:</label>
                        <input ref={senha2} className="form-control" type="password"></input>
                    </div>
                </div>
            </div>

            <div className="d-flex justify-content-center">
                <button onClick={entrar} className="btn btn-primary m-1">Entrar</button>
                <Link href="/login/signin" className="btn btn-secondary m-1">Criar uma conta</Link>
            </div>
        </div>
    )
}