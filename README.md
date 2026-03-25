# Rascade ⚡

> Flow-Based Backend Framework for Node.js

Rascade, her HTTP isteğini bir **flow** (akış) olarak modelleyen, middleware'lerin birer **node** olarak birbirine bağlandığı minimal bir backend framework'üdür.

```
Request → [AuthNode] → [ValidateNode] → [HandlerNode] → Response
```

---

## Kurulum

```bash
git clone https://github.com/protesq/rascade.git
cd rascade
node test/index.js
```

> Harici bağımlılık yoktur. Saf Node.js ile çalışır.

---

## Projede Kullanım

### 1. Repoyu klonla veya kopyala

Rascade henüz npm'de yayınlanmadığından kendi projenin yanına klonlayarak kullanabilirsin:

```
my-project/
├── rascade/       ← bu repo
├── src/
│   └── index.js
└── package.json
```

### 2. `package.json` oluştur

```bash
npm init -y
```

`package.json` içinde ES Module desteğini aç:

```json
{
  "type": "module"
}
```

### 3. Rascade'i import et

```js
// src/index.js
import { App, validate, handler, transform } from '../rascade/src/index.js';

const app = new App();

app.listen(3000);
```

### 4. Route yaz

```js
import { App, validate, handler, transform } from '../rascade/src/index.js';

const app = new App();

// GET /
app.get('/')
  .pipe(handler(() => ({ message: 'Merhaba!' })));

// GET /users/:id
app.get('/users/:id')
  .pipe(handler((ctx) => {
    return { id: ctx.params.id };
  }));

// POST /users — validasyonlu
app.post('/users')
  .pipe(validate({
    name:  'string|required|min:2|max:50',
    email: 'string|required|email',
    age:   'number|min:18'
  }))
  .pipe(handler((ctx) => {
    return { ...ctx.body, id: Date.now(), created: true };
  }));

app.listen(3000);
```

### 5. Çalıştır

```bash
node src/index.js
# [Rascade] Server running on http://localhost:3000
```

### 6. Test et

```bash
# GET
curl http://localhost:3000/

# POST — geçerli body
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Ali","email":"ali@test.com","age":25}'

# POST — hatalı body (422 döner)
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"name":"A"}'
```

### Gerçek Proje Örneği

```js
import { App, validate, handler, transform } from '../rascade/src/index.js';

const app = new App();

// --- Global Middleware ---
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  console.log(`[${ctx.method}] ${ctx.path} — ${Date.now() - start}ms`);
});

// --- Auth node (custom) ---
const auth = async (ctx, next) => {
  const token = ctx.headers['authorization'];
  if (!token) {
    ctx.status(401).json({ error: 'Unauthorized' });
    return;
  }
  ctx.state.user = { id: 1, name: 'Ali' }; // token decode edilir normalde
  await next();
};

// --- Routes ---
app.get('/health')
  .pipe(handler(() => ({ status: 'ok' })));

app.get('/me')
  .pipe(auth)
  .pipe(handler((ctx) => ctx.state.user));

app.post('/users')
  .pipe(validate({
    name:     'string|required|min:2|max:50',
    email:    'string|required|email',
    password: 'string|required|min:8',
  }))
  .pipe(handler(async (ctx) => {
    // db.create(ctx.body) gibi bir işlem yapılır
    return { ...ctx.body, id: Date.now(), created: true };
  }));

app.get('/users')
  .pipe(auth)
  .pipe(handler(async (ctx) => {
    const users = [{ id: 1, name: 'Ali', role: 'admin' }];
    ctx.state.result = users;
  }))
  .pipe(transform((users) => users.map(u => ({ id: u.id, name: u.name }))));

app.listen(3000);
```

---

## Hızlı Başlangıç

```js
import { App, validate, handler } from './src/index.js';

const app = new App();

// GET /
app.get('/')
  .pipe(handler(() => ({ message: 'Hello from Rascade!' })));

// POST /users — validasyon + handler zinciri
app.post('/users')
  .pipe(validate({
    name:  'string|required|min:2',
    email: 'string|required|email',
    age:   'number|min:18'
  }))
  .pipe(handler((ctx) => {
    return { ...ctx.body, id: Date.now(), created: true };
  }));

app.listen(3000);
```

---

## Temel Kavramlar

### App

Uygulamanın giriş noktasıdır. Routing, global middleware ve server yönetimini üstlenir.

```js
const app = new App();

app.listen(3000, (msg) => console.log(msg));
```

### Flow & `.pipe()`

Her route bir `Flow`'dur. `.pipe()` ile node'lar zincire eklenir. Her node `(ctx, next)` imzasını kullanır.

```js
app.get('/profile')
  .pipe(authNode)          // kimlik doğrula
  .pipe(handler(getProfile)); // işle ve yanıtla
```

### Context (`ctx`)

`ctx`, istek ve yanıt nesnesini saran bir wrapper'dır. Node'lar arası veri taşımak için `ctx.state` kullanılır.

```js
// Request
ctx.method       // 'GET', 'POST', ...
ctx.path         // '/users/42'
ctx.params       // { id: '42' }
ctx.query        // { page: '1' }
ctx.body         // JSON body (otomatik parse edilir)
ctx.headers      // istek başlıkları

// Response
ctx.status(201).json({ created: true });
ctx.text('Merhaba!');
ctx.send(data);  // obje → json, string → text

// Node'lar arası veri
ctx.state.user = { id: 1 };
```

### HTTP Metodları

```js
app.get('/users')
app.post('/users')
app.put('/users/:id')
app.patch('/users/:id')
app.delete('/users/:id')
```

### URL Parametreleri

```js
app.get('/users/:id')
  .pipe(handler((ctx) => {
    return { id: ctx.params.id };
  }));
```

---

## Built-in Node'lar

### `validate(schema)`

Gelen `ctx.body`'yi şemaya göre doğrular. Hata varsa `422` döner ve sonraki node'lara geçmez.

```js
import { validate } from './src/index.js';

app.post('/register')
  .pipe(validate({
    name:     'string|required|min:2|max:50',
    email:    'string|required|email',
    password: 'string|required|min:8',
    age:      'number|min:18|max:120',
    active:   'boolean'
  }));
```

**Desteklenen kurallar:**

| Kural | Açıklama |
|---|---|
| `required` | Alan zorunludur |
| `string` | String olmalıdır |
| `number` | Number olmalıdır |
| `boolean` | Boolean olmalıdır |
| `email` | Geçerli e-posta formatı |
| `min:N` | String için min uzunluk, number için min değer |
| `max:N` | String için max uzunluk, number için max değer |

### `handler(fn)`

Async handler fonksiyonunu sarar. `return` edilen değer otomatik olarak JSON yanıta dönüşür.

```js
import { handler } from './src/index.js';

app.get('/users/:id')
  .pipe(handler(async (ctx) => {
    const user = await db.findUser(ctx.params.id);
    return user; // otomatik JSON
  }));
```

### `transform(fn)`

`ctx.state.result` üzerinde dönüşüm uygular.

```js
import { transform } from './src/index.js';

app.get('/users')
  .pipe(handler(async (ctx) => { ctx.state.result = await getUsers(); }))
  .pipe(transform(users => users.map(u => ({ id: u.id, name: u.name }))));
```

---

## Global Middleware

Tüm route'lara uygulanır. `.use()` ile tanımlanır.

```js
// Logger
app.use(async (ctx, next) => {
  const start = Date.now();
  await next();
  console.log(`[${ctx.method}] ${ctx.path} → ${ctx.res.statusCode} (${Date.now() - start}ms)`);
});

// CORS
app.use(async (ctx, next) => {
  ctx.set('Access-Control-Allow-Origin', '*');
  await next();
});
```

---

## Hata Yönetimi

Flow başına `.catch()` ile özel hata yakalayıcı tanımlanabilir.

```js
app.get('/risky')
  .pipe(handler(() => {
    throw new Error('Bir şeyler ters gitti!');
  }))
  .catch((err, ctx) => {
    ctx.status(500).json({ error: err.message });
  });
```

Yakalanmayan hatalar için default handler `500` döner.

---

## Plugin Sistemi

```js
// Function plugin
const corsPlugin = (app, options) => {
  app.use(async (ctx, next) => {
    ctx.set('Access-Control-Allow-Origin', options.origin || '*');
    await next();
  });
};
corsPlugin.pluginName = 'cors';

app.register(corsPlugin, { origin: 'https://example.com' });

// Object plugin
const loggerPlugin = {
  pluginName: 'logger',
  install(app, options) {
    app.use(async (ctx, next) => {
      await next();
      console.log(`[${ctx.method}] ${ctx.path}`);
    });
  }
};

app.register(loggerPlugin);
```

---

## Proje Yapısı

```
rascade/
├── src/
│   ├── core/
│   │   ├── App.js        # Ana uygulama sınıfı
│   │   ├── Flow.js       # Pipe zinciri ve next() pattern
│   │   ├── Router.js     # HTTP routing ve param extraction
│   │   └── Context.js    # Request/Response wrapper
│   ├── nodes/
│   │   └── index.js      # validate, handler, transform
│   ├── plugins/
│   │   └── PluginManager.js
│   └── index.js          # Public API
└── test/
    └── index.js          # Kullanım örneği
```

---

## Nerede Kullanılır?

Rascade, her route'un kendi middleware setine ihtiyaç duyduğu, **pipeline okunabilirliğinin** kritik olduğu projelerde öne çıkar.

### API Gateway / Proxy Servisleri

Her gelen istek auth → rate limit → transform → forward gibi aşamalardan geçer. Explicit `.pipe()` zinciri bu akışı doğrudan kodda görünür kılar.

```js
app.post('/api/proxy')
  .pipe(authenticate)
  .pipe(rateLimiter)
  .pipe(transformRequest)
  .pipe(forwardToService);
```

### Microservice'ler

Küçük, tek sorumluluklu servisler için Express'in tüm ağırlığına gerek yoktur. Birkaç node yeterlidir; fazlası gürültüdür.

### Middleware-Heavy Uygulamalar

Global middleware yerine **per-route composition** tercih edildiğinde Rascade çok daha temiz bir yapı sunar. Hangi route'un hangi middleware'den geçtiği kodun kendisinden okunur.

```js
// Bu route auth + validasyon + transform ister
app.post('/orders')
  .pipe(authenticate)
  .pipe(validate(orderSchema))
  .pipe(transform(normalizeOrder))
  .pipe(handler(createOrder));

// Bu route sadece handler ister
app.get('/health')
  .pipe(handler(() => ({ status: 'ok' })));
```

### Veri Dönüşümü Gerektiren Endpoint'ler

`transform` node'u sayesinde ham veriyi aşama aşama işleyen, temiz bir ETL akışı kurulabilir.

### Express'e Göre Farkı

| | Express | Rascade |
|---|---|---|
| Middleware tanımı | Global `app.use()` stack | Per-route `.pipe()` zinciri |
| Okunabilirlik | Sıra kritik, takip zor | Sıralı ve explicit |
| Scope | Hangi route'a uygulandığı implicit | Her flow'un içeriği açıkça tanımlı |
| Ölçek | Her ölçek | Küçük-orta servisler |

---

## Roadmap

- [ ] Router grouping — `app.group('/api/v1', router)`
- [ ] Built-in CORS plugin
- [ ] Built-in rate limiting node
- [ ] Static file serving
- [ ] WebSocket desteği
- [ ] npm paketi olarak yayınlama

---
