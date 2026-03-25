/**
 * Router — HTTP routing ve parametre extraction
 *
 * Gelen istekleri flow'lara eşler ve parametre extraction yapar.
 * /users/:id → { id: '42' }
 */
import { Flow } from './Flow.js';

export class Router {
    constructor() {
        this.routes = [];
    }

    addRoute(path, method, flow) {
        this.routes.push({ path, method, flow });
        return this;
    }

    findRoute(method, path) {
        return this.routes.find(route => route.flow.matches(method, path));
    }

    extractParams(method, path) {
        const route = this.findRoute(method, path);
        return route ? route.flow.extractParams(path) : {};
    }

    matches(method, path) {
        return this.findRoute(method, path) !== undefined;
    }

    execute(ctx) {
        const route = this.findRoute(ctx.method, ctx.path);
        if (!route) {
            ctx.status(404).json({ error: 'Not Found' });
            return;
        }
        ctx.params = this.extractParams(ctx.method, ctx.path);
        return route.flow.execute(ctx);
    }

    get(path)    { return this._addFlow(path, 'GET'); }
    post(path)   { return this._addFlow(path, 'POST'); }
    put(path)    { return this._addFlow(path, 'PUT'); }
    patch(path)  { return this._addFlow(path, 'PATCH'); }
    delete(path) { return this._addFlow(path, 'DELETE'); }

    _addFlow(path, method) {
        const flow = new Flow(path, method);
        this.addRoute(path, method, flow);
        return flow; // .pipe() zinciri için
    }
}
