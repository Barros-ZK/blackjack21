import Entity from "./entity.js";

export default class RodadaEntity extends Entity {
    #rod_id;
    #rod_codigobaralho;
    #rod_dtinicio;
    #rod_dtfim;
    #sal_id;

    constructor(rod_id, rod_codigobaralho, rod_dtinicio, rod_dtfim, sal_id) {
        super();
        this.#rod_id = rod_id;
        this.#rod_codigobaralho = rod_codigobaralho;
        this.#rod_dtinicio = rod_dtinicio;
        this.#rod_dtfim = rod_dtfim;
        this.#sal_id = sal_id;
    }

    get rod_id() {
        return this.#rod_id;
    }
    get rod_codigobaralho() {
        return this.#rod_codigobaralho;
    }
    get rod_dtinicio() {
        return this.#rod_dtinicio;
    }
    get rod_dtfim() {
        return this.#rod_dtfim;
    }
    get sal_id() {
        return this.#sal_id;
    }
    set rod_id(valor) {
        this.#rod_id = valor;
    }

    static toMap(row) {
        return new RodadaEntity(row["rod_id"], row["rod_codigobaralho"], row["rod_dtinicio"], row["rod_dtfim"], row["sal_id"]);
    }
}