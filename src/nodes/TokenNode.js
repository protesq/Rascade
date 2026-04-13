import { BaseNode } from './BaseNode.js';
import { createHmac } from 'node:crypto';

// --- JWT yardımcı fonksiyonlar ---

function base64urlEncode(str) {
    return Buffer.from(str).toString('base64')
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function base64urlDecode(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(str, 'base64').toString('utf8');
}

function sign(data, secret) {
    return createHmac('sha256', secret).update(data).digest('base64')
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

// Token oluşturur — TokenNode dışında da kullanılabilir
export function createToken(payload, secret, expiresIn = '1h') {
    const header = base64urlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const exp = Date.now() + parseExpiry(expiresIn);
    const body = base64urlEncode(JSON.stringify({ ...payload, exp }));
    const signature = sign(`${header}.${body}`, secret);
    return `${header}.${body}.${signature}`;
}

function parseExpiry(str) {
    const num = parseInt(str);
    const unit = str.slice(-1);
    switch (unit) {
        case 's': return num * 1000;
        case 'm': return num * 60 * 1000;
        case 'h': return num * 60 * 60 * 1000;
        case 'd': return num * 24 * 60 * 60 * 1000;
        default:  return num;
    }
}

// --- TokenNode ---

export class TokenNode extends BaseNode {
    constructor(options) {
        super('TokenNode');
        this.secret = options.secret;
        if (!this.secret) throw new Error('[Rascade] jwt() requires a secret');
    }

    async execute(ctx, next) {
        const authHeader = ctx.headers['authorization'];
        const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

        if (!token) {
            ctx.status(401).json({ error: 'Unauthorized' });
            return;
        }

        const parts = token.split('.');
        if (parts.length !== 3) {
            ctx.status(401).json({ error: 'Invalid token' });
            return;
        }

        const [header, body, signature] = parts;
        const expected = sign(`${header}.${body}`, this.secret);

        if (signature !== expected) {
            ctx.status(401).json({ error: 'Invalid token' });
            return;
        }

        let payload;
        try {
            payload = JSON.parse(base64urlDecode(body));
        } catch {
            ctx.status(401).json({ error: 'Invalid token' });
            return;
        }

        if (payload.exp && Date.now() > payload.exp) {
            ctx.status(401).json({ error: 'Token expired' });
            return;
        }

        ctx.state.user = payload;
        await next();
    }

    static create(options) {
        return new TokenNode(options);
    }
}
