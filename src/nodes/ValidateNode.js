import {BaseNode} from './BaseNode.js';

export class ValidateNode extends BaseNode {
    constructor(schema){
        super('ValidateNode');
        this.schema = schema;
    }

    _validateField(key, value, rules) {
        const ruleList = rules.split('|');
        const type = ruleList.find(r => ['string', 'number', 'boolean'].includes(r));

        for (const rule of ruleList) {
            if (rule === 'required') {
                if (value === undefined || value === null || value === '') {
                    return `${key} is required`;
                }
            }

            if (value === undefined || value === null) continue;

            if (rule === 'string' && typeof value !== 'string') {
                return `${key} must be a string`;
            }
            if (rule === 'number' && typeof value !== 'number') {
                return `${key} must be a number`;
            }
            if (rule === 'boolean' && typeof value !== 'boolean') {
                return `${key} must be a boolean`;
            }
            if (rule === 'email') {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(value)) {
                    return `${key} must be a valid email`;
                }
            }
            if (rule.startsWith('min:')) {
                const min = Number(rule.split(':')[1]);
                if (type === 'number' && value < min) {
                    return `${key} must be at least ${min}`;
                }
                if (type === 'string' && value.length < min) {
                    return `${key} must be at least ${min} characters`;
                }
            }
            if (rule.startsWith('max:')) {
                const max = Number(rule.split(':')[1]);
                if (type === 'number' && value > max) {
                    return `${key} must be at most ${max}`;
                }
                if (type === 'string' && value.length > max) {
                    return `${key} must be at most ${max} characters`;
                }
            }
        }

        return null;
    }

    async execute(ctx, next){
        const errors = {};

        for (const [key, rules] of Object.entries(this.schema)) {
            const error = this._validateField(key, ctx.body?.[key], rules);
            if (error) errors[key] = error;
        }

        if (Object.keys(errors).length > 0) {
            ctx.status(422).json({ errors });
            return;
        }

        await next();
    }

    toFunction(){
        return async (ctx, next) => {
            return await this.execute(ctx, next);
        }
    }

    static create(schema){
        return new ValidateNode(schema);
    }
}
