export class Flow {
    constructor(path, method = 'ALL') {
        this.path = path; // flow'un yolunu belirler
        this.method = method.toUpperCase(); // flow'un methodunu belirler
        this._nodes = []; // flow'un node'larını tutar
        this._errorHandler = null; // flow'un hata handler'ını tutar
    }

    // Zincire node ekle
    pipe(node) {
        if (typeof node !== 'function') {
            throw new Error(`[Rascade] pipe() expects a function, got ${typeof node}`);
        }
        this._nodes.push(node);
        return this; // chainable
    }

    // Hata yakalama node'u
    catch(handler) {
        this._errorHandler = handler;
        return this;
    }

    // Flow'u çalıştır
    async execute(ctx) {
        let index = 0;
        const next = async (err) => {
            if (err){
                if (this._errorHandler) {
                    return await this._errorHandler(err, ctx);
                }
                // Default error handler
                ctx.status(err.status || 500).json({
                    error: err.message || 'Internal Server Error'
                });
                return;
            }
            
            if (index >= this._nodes.length) return; // mantığı şu ki: eğer index, nodes'un length'ından büyükse return;
            const node = this._nodes[index++];
            
            // Node'u çalıştır
            try {
                await node(ctx, next);
            } catch (error) {
                await next(error);
            }
        };
        await next();
    }

    // Router için: bu flow bu request'e uyuyor mu?
    matches(method, path) {
        const methodMatch = this.method === 'ALL' || this.method === method;
        const pathMatch = this._matchPath(path);
        return methodMatch && pathMatch !== false;
    }

    // Parametre extraction da yapar: /users/:id → { id: '42' }
    extractParams(path) {
        return this._matchPath(path) || {};
    }

    _matchPath(reqPath) {
            const flowParts = this.path.split('/').filter(Boolean);
            const reqParts = reqPath.split('/').filter(Boolean);

            if (flowParts.length !== reqParts.length) return false;
            const params = {};
            for (let i = 0; i<flowParts.length; i++) {
                if (flowParts[i].startsWith(':')) {
                    params[flowParts[i].slice(1)] = reqParts[i];
                } else if (flowParts[i] !== reqParts[i]) {
                    return false;
                }
            }
            return params;
        }
}