import { BaseNode } from './BaseNode.js';

export class TransformNode extends BaseNode {
    constructor(transform){
        super('TransformNode');
        this.transform = transform;
    }
    async execute(ctx,next){
        ctx.state.result = await this.transform(ctx.state.result);
        await next();
    }
    toFunction(){
        return async (ctx,next) => {
            return await this.execute(ctx,next);
        }
    }
    static create(transform){
        return new TransformNode(transform);
    }
}