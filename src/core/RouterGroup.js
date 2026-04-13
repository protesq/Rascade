/**
 * RouterGroup — Prefix'li route grupları
 *
 * app.group('/api/v1') ile oluşturulur.
 * Grup içindeki tüm route'lara prefix otomatik eklenir.
 * Gruba özel middleware use() ile tanımlanır.
 *
 * const api = app.group('/api/v1');
 * api.use(auth);                          // sadece bu gruba uygulanır
 * api.get('/users').pipe(handler(...));   // → GET /api/v1/users
 */
export class RouterGroup {
    constructor(app, prefix) {
        this.app = app;
        this.prefix = prefix.endsWith('/') ? prefix.slice(0, -1) : prefix;
        this._middleware = [];
    }

    // Gruba özel middleware — sadece bu grubun route'larına uygulanır
    use(middleware) {
        if (typeof middleware !== 'function') {
            throw new Error(`[Rascade] use() expects a function, got ${typeof middleware}`);
        }
        this._middleware.push(middleware);
        return this;
    }

    get(path)    { return this._addRoute(path, 'GET'); }
    post(path)   { return this._addRoute(path, 'POST'); }
    put(path)    { return this._addRoute(path, 'PUT'); }
    patch(path)  { return this._addRoute(path, 'PATCH'); }
    delete(path) { return this._addRoute(path, 'DELETE'); }

    // İç içe grup: app.group('/api').group('/v1') → /api/v1
    group(prefix) {
        const child = new RouterGroup(this.app, this.prefix + prefix);
        // Üst grubun middleware'lerini miras al
        child._middleware = [...this._middleware];
        return child;
    }

    _addRoute(path, method) {
        const flow = this.app._addRoute(this.prefix + path, method);
        // Grup middleware'lerini flow'a ilk sıraya ekle
        this._middleware.forEach(m => flow.pipe(m));
        return flow;
    }
}
