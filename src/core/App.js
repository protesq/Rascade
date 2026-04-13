import http from 'node:http';
import { Flow } from './Flow.js';
import  Context  from './Context.js';   // Context.js'de class değil export default ile yapıldığı için import default kullanıldı.
import { RouterGroup } from './RouterGroup.js';


export class App {
    constructor() {
        this.routes = [];
        this.middleware = [];
        this.server = null;
        this.plugins = [];
        this._errorHandler = null;
    }

    use(middleware) {
        if (typeof middleware !== 'function') {
            throw new Error(`[Rascade] use() expects a function, got ${typeof middleware}`);
        }
        this.middleware.push(middleware);
        return this;
    }

    // router kısayolları
    get(path)    { return this._addRoute(path, 'GET'); }
    post(path)   { return this._addRoute(path, 'POST'); }
    put(path)    { return this._addRoute(path, 'PUT'); }
    patch(path)  { return this._addRoute(path, 'PATCH'); }
    delete(path) { return this._addRoute(path, 'DELETE'); }

    group(prefix) {
        return new RouterGroup(this, prefix);
    }

    _addRoute(path, method) {
        const flow = new Flow(path, method);
        this.routes.push(flow);
        return flow; // .pipe() zinciri için flow return edilir
    }

    register(plugin, options = {}) {
        if (typeof plugin === 'function') {
            plugin(this, options);
        } else if (typeof plugin?.install === 'function') {
            plugin.install(this, options);
        } else {
            throw new Error(`[Rascade] register() expects a function or object with install(), got ${typeof plugin}`);
        }
        return this;
    }

    async _handleRequest(req, res) {
        const ctx = new Context(req, res);
        ctx.params = {};
        ctx.state = {};

        // Body parse
        await new Promise((resolve) => {
            let raw = '';
            req.on('data', chunk => raw += chunk);
            req.on('end', () => {
                try { ctx.body = raw ? JSON.parse(raw) : null; } catch { ctx.body = raw; }
                resolve();
            });
        });

        // Global middleware + route pipeline birleştirilir
        const matchedFlow = this.routes.find(f => f.matches(ctx.method, ctx.path));

        if (!matchedFlow) {
            res.statusCode = 404;
            res.end(JSON.stringify({ error: 'Not Found' }));
            return;
        }

        ctx.params = matchedFlow.extractParams(ctx.path);

        // Global middleware'leri geçici flow olarak sar
        const globalFlow = new Flow(ctx.path, ctx.method);
        this.middleware.forEach(m => globalFlow.pipe(m));
        globalFlow.pipe(async (c, next) => {
            await matchedFlow.execute(c);
        });

        await globalFlow.execute(ctx);
    }

    listen(port, callback) {
        this.server = http.createServer((req, res) => {
            this._handleRequest(req, res).catch(err => {
                res.statusCode = 500;
                res.end(JSON.stringify({ error: err.message || 'Internal Server Error' }));
            });
        });

        this.server.listen(port, () => {
            const msg = `[Rascade] Server running on http://localhost:${port}`;
            if (typeof callback === 'function') callback(msg);
            else console.log(msg);
        });

        return this.server;
    }
}
