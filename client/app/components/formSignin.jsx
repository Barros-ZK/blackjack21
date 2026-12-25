'use client'
import Link from "next/link";
import { useRef } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { ApiClient } from "@/utils/apiClient";

export default function FormSignin() {
    const nome = useRef("");
    const email = useRef("");
    const senha = useRef("");

    const router = useRouter();

    async function criar() {
        const obj = {
            nome: nome.current.value,
            email: email.current.value,
            senha: senha.current.value
        }

        if(obj.nome && obj.email && obj.senha) {
            const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(obj.email);
            if(emailValido) {
                const resposta = await ApiClient.post("/usuario", obj);
                if(resposta) {
                    toast.success("Usuário criado");
                    nome.current.value = "";
                    email.current.value = "";
                    senha.current.value = "";
                    router.replace("/login");
                } else {
                    alert("Erro ao criar usuário, tente novamente")
                }
            } else {
                alert("Digite um e-mail válido, possuindo os caracteres @ e . em ordem");
            }
        } else {
            alert("Todos os campos devem estar preenchidos");
        }
    }

    return (
        <div>
            <h1 className="d-flex justify-content-center">Criar uma conta</h1>
            <div className="d-flex justify-content-center">
                <div className="col-md-6">
                    <div className="form-group">
                        <label>Nome:</label>
                        <input ref={nome} className="form-control" type="text"></input>
                    </div>
                    <div className="form-group">
                        <label>Email:</label>
                        <input ref={email} className="form-control" type="email"></input>
                    </div>
                    <div className="form-group">
                        <label>Senha:</label>
                        <input ref={senha} className="form-control" type="password"></input>
                    </div>
                </div>
            </div>

            <div className="d-flex justify-content-center">
                <button onClick={criar} className="btn btn-primary m-1">Criar</button>
                <Link href="/login" className="btn btn-secondary m-1">Entrar em uma conta</Link>
            </div>
        </div>
    )
}