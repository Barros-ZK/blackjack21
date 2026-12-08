import EntrarSala from "@/app/components/entrarSala";
import Link from "next/link";

export default function SalasListar() {
    return (
        <div>
            <div className="d-flex justify-content-between">
                <h1>Salas disponíveis</h1>
                <Link href="/" className="btn my-auto">Voltar</Link>
            </div>
            <EntrarSala></EntrarSala>
        </div>
    )
}