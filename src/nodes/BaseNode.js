/**
 * BaseNode — Node temel sınıfı
 *
 * Tüm node'ların temel sınıfıdır.
 * Alt sınıfların implemente etmesi gereken method'dur.
 */

export class BaseNode {
    constructor(name) {
        this.name = name;
    }

    // Alt sınıfların implemente etmesi gereken method
    async execute(ctx,next){
        throw new Error(`[Rascade] ${this.name} node must implement execute() method`);
    }
    toFunction(){
        return async (ctx,next) => {
            return await this.execute(ctx,next);
        }
    }
}
