/**
 * Context — İstek/Yanıt Sarmalayıcısı
 *
 * Her HTTP isteği için oluşturulan context nesnesidir.
 * Node.js'in ham `req` ve `res` nesnelerini sarar; node'ların
 * request verisine kolay erişmesini ve response göndermesini sağlar.
 *
 * ctx.method, ctx.path, ctx.query, ctx.headers  → istek bilgileri
 * ctx.body                                       → parse edilmiş body
 * ctx.params                                     → URL parametreleri (:id gibi)
 * ctx.state                                      → node'lar arası veri taşıma
 * ctx.status().json() / .text() / .send()        → yanıt metodları
 */
export default class Context {
    constructor(req,res){
        this.req = req;
        this.res = res;
        
    }
    get method() {
        return this.req.method;
    }
    get path() {
        return this.req.url.split('?')[0];
    }
    get query() {
        return Object.fromEntries(new URL(this.req.url, 'http://x').searchParams);
    }
    get headers() {
        return this.req.headers;
    }
    get body() {
        return this._body;
    }
    set body(value) {
        this._body = value;
    }
    status(code) {
        this.res.statusCode = code;
        return this;
    }
    json(data) {
        this.res.setHeader('Content-Type', 'application/json');
        this.res.end(JSON.stringify(data));
    }
    text(data) {
        this.res.setHeader('Content-Type', 'text/plain');
        this.res.end(String(data));
    }
    send(data) {
        typeof data === 'object' ? this.json(data) : this.text(data);
    }
    set(key, value) {
        this.res.setHeader(key, value);
        return this;
    }
}