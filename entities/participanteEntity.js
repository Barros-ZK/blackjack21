import Entity from "./entity.js";

export default class ParticipanteEntity extends Entity {
    #par_id;
    #par_dtentrada;
    #par_dtsaida;
    #par_ordem;
    #par_saldo;
    #sal_id;
    #usu_id;

    constructor(par_id, par_dtentrada, par_dtsaida, par_ordem, par_saldo, sal_id, usu_id) {
        super();
        this.#par_id = par_id;
        this.#par_dtentrada = par_dtentrada;
        this.#par_dtsaida = par_dtsaida;
        this.#par_ordem = par_ordem;
        this.#par_saldo = par_saldo;
        this.#sal_id = sal_id;
        this.#usu_id = usu_id;
    }

    get par_id() {
        return this.#par_id;
    }
    get par_dtentrada() {
        return this.#par_dtentrada;
    }
    get par_dtsaida() {
        return this.#par_dtsaida;
    }
    get par_ordem() {
        return this.#par_ordem;
    }
    get par_saldo() {
        return this.#par_saldo;
    }
    get sal_id() {
        return this.#sal_id;
    }
    get usu_id() {
        return this.#usu_id;
    }
    set par_id(valor) {
        this.#par_id = valor;
    }
    set par_saldo(valor) {
        this.#par_saldo = valor;
    }

    static toMap(row) {
        return new ParticipanteEntity(row["par_id"], row["par_dtentrada"], row["par_dtsaida"], row["par_ordem"], row["par_saldo"], row["sal_id"], row["usu_id"]);
    }
}