import Entity from "./entity.js";

export default class TurnoEntity extends Entity {
    #tur_id;
    #tur_somacartas;
    #tur_status;
    #par_id;
    #rod_id;

    constructor(tur_id, tur_somacartas, tur_status, par_id, rod_id) {
        super();
        this.#tur_id = tur_id;
        this.#tur_somacartas = tur_somacartas;
        this.#tur_status = tur_status;
        this.#par_id = par_id;
        this.#rod_id = rod_id;
    }

    get tur_id() {
        return this.#tur_id;
    }
    get tur_somacartas() {
        return this.#tur_somacartas;
    }
    get tur_status() {
        return this.#tur_status;
    }
    get par_id() {
        return this.#par_id;
    }
    get rod_id() {
        return this.#rod_id;
    }
    set tur_id(valor) {
        this.#tur_id = valor;
    }

    static toMap(row) {
        return new TurnoEntity(row["tur_id"], row["tur_somacartas"], row["tur_status"], row["par_id"], row["rod_id"]);
    }
}