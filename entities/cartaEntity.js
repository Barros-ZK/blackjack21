import Entity from "./entity.js";

export default class CartaEntity extends Entity {
    #car_id;
    #car_codigo;
    #car_imagem;
    #car_ordem;
    #car_visivel;
    #car_valor;
    #car_naipe;
    #par_id;
    #rod_id;

    constructor(car_id, car_codigo, car_imagem, car_ordem, car_visivel, car_valor, car_naipe, par_id, rod_id) {
        super();
        this.car_id = car_id;
        this.car_codigo = car_codigo;
        this.car_imagem = car_imagem;
        this.car_ordem = car_ordem;
        this.car_visivel = car_visivel;
        this.car_valor = car_valor;
        this.car_naipe = car_naipe;
        this.par_id = par_id;
        this.rod_id = rod_id;
    }
    
    get car_id() {
        return this.#car_id;
    }
    get car_codigo() {
        return this.#car_codigo;
    }
    get car_imagem() {
        return this.#car_imagem;
    }
    get car_ordem() {
        return this.#car_ordem;
    }
    get car_visivel() {
        return this.#car_visivel;
    }
    get car_valor() {
        return this.#car_valor;
    }
    get car_naipe() {
        return this.#car_naipe;
    }
    get par_id() {
        return this.#par_id;
    }
    get rod_id() {
        return this.#rod_id;
    }
    set car_id(valor) {
        this.#car_id = valor;
    }
    set car_codigo(valor) {
        this.#car_codigo = valor;
    }
    set car_imagem(valor) {
        this.#car_imagem = valor;
    }
    set car_ordem(valor) {
        this.#car_ordem = valor;
    }
    set car_visivel(valor) {
        this.#car_visivel = valor;
    }
    set car_valor(valor) {
        this.#car_valor = valor;
    }
    set car_naipe(valor) {
        this.#car_naipe = valor;
    }
    set par_id(valor) {
        this.#par_id = valor;
    }
    set rod_id(valor) {
        this.#rod_id = valor;
    }


    static toMap(row) {
        return new CartaEntity(row["car_id"], row["car_codigo"], row["car_imagem"], row["car_ordem"], row["car_visivel"], row["car_valor"], row["car_naipe"], row["par_id"], row["rod_id"]);
    }
}