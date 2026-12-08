'use client'
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { ApiClient } from "@/utils/apiClient";

export default function EntrarSala() {
    const [salas, setSalas] = useState([]);
    async function carregarSalas() {
        let corpo = await ApiClient.get("/sala");
        if(corpo) {                   
            setSalas(corpo);
        }
    }

    useEffect(() => {
        carregarSalas();
    }, [])

    const router = useRouter();

    async function entrar(sala) {
        const obj = {sala: sala}
        if(obj.sala) {
            const resposta = await ApiClient.post("/participante", obj);
            if(resposta) {
                toast.success("Entrou na sala com sucesso!");
                router.replace(`/salas/${resposta.sal_id}`);
            } else {
                alert("Erro ao entrar, tente novamente")
            }
        }
    }

    return (
        <div>
            <table className="table table-striped">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Nome da sala</th>
                        <th>Criador da sala</th>
                        <th> </th>
                    </tr>
                </thead>
                <tbody>
                    {
                        salas.map(function(value, index) {
                            return <tr key={value.sal_id}>
                                <td>{value.sal_id}</td>
                                <td>{value.sal_nome}</td>
                                <td>{value.usu_id}</td>
                                <td><button onClick={() => entrar(value.sal_id)} className="btn btn-success">Entrar</button></td>
                            </tr>
                        })
                    }
                </tbody>
            </table>
        </div>
    )
}