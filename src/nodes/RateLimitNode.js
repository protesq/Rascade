import { BaseNode } from './BaseNode.js';

export class RateLimitNode extends BaseNode {
    constructor(options){
        super('RateLimitNode');
        this.max = options.max || 100;
        this.window = this._parseWindow(options.window || '1m');
        this.store = new Map(); // key: ip, value: [timestamp, count]
    }
    _parseWindow(str){
        const num = parseInt(str);
        const unit = str.slice(-1);
        switch(unit){
            case 's' : return num * 1000;
            case 'm' : return num * 60 * 1000;
            case 'h' : return num * 60 * 60 * 1000;
            case 'd' : return num * 24 * 60 * 60 * 1000;
            default: return num;
        }
    }
    async execute(ctx, next){
        const ip = ctx.headers['x-forwarded-for'] || ctx.req.socket.remoteAddress;
        const now = Date.now();
        const entry = this.store.get(ip);
        if (!entry || now > entry.resetAt){
            this.store.set(ip, {count: 1, resetAt: now + this.window});
        } else if (entry.count >= this.max){
            ctx.status(429).json({ error: 'Too Many Requests' });
            return;
        } else {
            entry.count++;
        }
        await next();
    }
    static create(options){
        return new RateLimitNode(options);
    }
}