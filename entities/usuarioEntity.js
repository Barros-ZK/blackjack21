import Entity from "./entity.js";

export default class UsuarioEntity extends Entity {
    #usu_id;
    #usu_nome;
    #usu_email;
    #usu_senha;

    constructor(usu_id, usu_nome, usu_email, usu_senha) {
        super();
        this.#usu_id = usu_id;
        this.#usu_nome = usu_nome;
        this.#usu_email = usu_email;
        this.#usu_senha = usu_senha;
    }

    get usu_id() {
        return this.#usu_id;
    }
    get usu_nome() {
        return this.#usu_nome;
    }
    get usu_email() {
        return this.#usu_email;
    }
    get usu_senha() {
        return this.#usu_senha;
    }
    set usu_id(valor) {
        this.#usu_id = valor;
    }

    static toMap(row) {
        return new UsuarioEntity(row["usu_id"], row["usu_nome"], row["usu_email"], row["usu_senha"]);
    }
}