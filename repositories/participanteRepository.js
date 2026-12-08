import Database from "../db/database.js";
import ParticipanteEntity from "../entities/participanteEntity.js";

export default class ParticipanteRepository {
    #banco;

    constructor() {
        this.#banco = new Database();
    }

    
    async criar(participante) {
        let sql = "select par_saldo from tb_participante where usu_id = ? and sal_id = ?";
        let valores = [participante.usu_id, participante.sal_id];
    
        const registros = await this.#banco.ExecutaComando(sql, valores);
    
        if(registros.length > 0) {
            participante.par_saldo = registros[0].par_saldo;
        } else {
            participante.par_saldo = 1000;
        }
    
        sql = "select coalesce(max(par_ordem), 0) + 1 as ordem from tb_participante where sal_id = ?";
        valores = [participante.sal_id];
    
        const resultadoOrdem = await this.#banco.ExecutaComando(sql, valores);
        const proximaOrdem = resultadoOrdem[0].ordem;
    
        sql = "insert into tb_participante (par_dtentrada, par_dtsaida, par_ordem, par_saldo, sal_id, usu_id) values (sysdate(), null, ?, ?, ?, ?)";
        valores = [proximaOrdem, participante.par_saldo, participante.sal_id, participante.usu_id];
    
        const idGerado = await this.#banco.ExecutaComandoLastInserted(sql, valores);
    
        if (idGerado) {
            participante.par_id = idGerado;
            return true;
        }
    
        return false;
    }
    

    async sair(id) {
        const sql = "update tb_participante set par_dtsaida = sysdate() where par_id = ?";
        const valores = [id];

        const result = await this.#banco.ExecutaComandoNonQuery(sql, valores);

        return result;
    }

    async obterPorId(id) {
        const sql = "select * from tb_participante where par_id = ?";
        const valores = [id];

        const rows = await this.#banco.ExecutaComando(sql, valores);
        if(rows.length > 0) {
            return ParticipanteEntity.toMap(rows[0]);
        }

        return null;
    }

    async obterPorUsuarioId(id) {
        const sql = "select * from tb_participante where usu_id = ? and par_dtsaida is null";
        const valores = [id];

        const rows = await this.#banco.ExecutaComando(sql, valores);
        if(rows.length > 0) {
            return ParticipanteEntity.toMap(rows[0]);
        }

        return null;
    }

    async obterPorUsuarioIdSalaId(usu_id, sal_id) {
        const sql = "select * from tb_participante where usu_id = ? and sal_id = ?";
        const valores = [usu_id, sal_id];

        const rows = await this.#banco.ExecutaComando(sql, valores);
        if(rows.length > 0) {
            return ParticipanteEntity.toMap(rows[0]);
        }

        return null;
    }

    async listarPorSala(id) {
        const sql = "select * from tb_participante where sal_id = ?";
        const valores = [id];

        const rows = await this.#banco.ExecutaComando(sql, valores);
        let lista = [];
        if(rows.length > 0) {
            for(let row of rows) {
                lista.push(ParticipanteEntity.toMap(row));
            }
        }

        return lista;
    }

    async mudarSaldo(id, diferenca) {
        const sql = "update tb_participante set par_saldo = par_saldo + ? where par_id = ?";
        const valores = [diferenca, id];

        const result = await this.#banco.ExecutaComandoNonQuery(sql, valores);

        return result;
    }
}