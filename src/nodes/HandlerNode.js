import { BaseNode } from './BaseNode.js';

  /**
   * HandlerNode — İstek işleyici node
   *
   * Kullanıcının verdiği handler fonksiyonunu execute() ile çalıştırır.
   */

export class HandlerNode extends BaseNode {
    constructor(handler){
        super('HandlerNode');
        this.handler = handler;
    }
    async execute(ctx, next){
        const result = await this.handler(ctx);
        if (result !== undefined) {
            ctx.state.result = result;
        }
        await next();
        // Zincir tamamlandıktan sonra gönder — TransformNode değiştirmiş olabilir
        if (!ctx.res.headersSent && ctx.state.result !== undefined) {
            ctx.json(ctx.state.result);
        }
    }
    toFunction(){
        return async (ctx,next) => {
            return await this.execute(ctx,next);
        }
    }
    static create(handler){
        return new HandlerNode(handler);
    }
}