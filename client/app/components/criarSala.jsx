'use client'
import Link from "next/link";
import { useRef } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { ApiClient } from "@/utils/apiClient";

export default function CriarSala() {
    const nome = useRef("");

    const router = useRouter();

    async function criar() {
        const obj = {
            nome: nome.current.value
        }
        if(obj.nome) {
            const resposta = await ApiClient.post("/sala", obj);
            if(resposta) {
                toast.success("Sala criada");
                router.replace(`/salas/${resposta.sal_id}`);
            } else {
                alert("Erro ao criar sala, tente novamente")
            }
        } else {
            alert("Todos os campos devem estar preenchidos");
        }
    }

    return (
        <div>
            <h1 className="d-flex justify-content-center">Crie sua sala</h1>
            <br />
            <div className="form-group">
                <label className="d-flex justify-content-center">Nome da sala:</label>
                <input ref={nome} className="form-control w-75 mx-auto" type="text"></input>
            </div>

            <div className="d-flex justify-content-center">
                <button onClick={criar} className="btn btn-primary m-1">Criar</button>
                <Link href="/" className="btn btn-secondary m-1">Voltar</Link>
            </div>
        </div>
    )
}