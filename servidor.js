'use strict';
// Execução opcional em loopback. Cada navegador recebe uma sessão em memória.
const http = require('node:http');
const { readFileSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const { join, extname } = require('node:path');
const modelo = require('./modelo');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const recursos = ['index.html', 'modelo.js', 'app.js', 'estilo.css', 'assets/marca.svg', 'assets/paulista.webp',
  ...['manrope', 'source-serif-4', 'unifrakturmaguntia'].map(n => 'assets/fonts/' + n + '.woff2')];
const arquivos = new Map(recursos.map(nome => {
  let dados = readFileSync(join(__dirname, nome));
  if (nome === 'index.html') dados = dados.toString().replace('data-modo="offline"', 'data-modo="servidor"');
  return ['/' + nome, { dados, tipo: tipos[extname(nome)] }];
}));
function criarServidor() {
  const sessoes = new Map();
  const servidor = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
    const host = '127.0.0.1:' + servidor.address().port;
    function responder(status, dados) {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(dados));
    }
    if (req.headers.host !== host) return responder(403, {});
    const rota = req.url.split('?')[0];
    const arquivo = arquivos.get(rota === '/' ? '/index.html' : rota);
    if (arquivo && ['GET','HEAD'].includes(req.method)) {
      res.writeHead(200, { 'Content-Type': arquivo.tipo });
      return res.end(arquivo.dados);
    }
    if (rota !== '/sessao') return responder(404, {});
    const agora = Date.now();
    for (const [id, item] of sessoes) if (item.ate <= agora) sessoes.delete(id);
    let id = (req.headers.cookie || '').match(/(?:^|;\s*)farol33=([a-f0-9-]+)/)?.[1];
    if (req.method === 'GET') {
      if (!sessoes.has(id)) {
        if (sessoes.size >= 100) return responder(503, {});
        id = randomUUID();
        sessoes.set(id, { estado: modelo.inicial(), ate: 0 });
      }
      res.setHeader('Set-Cookie', 'farol33=' + id + '; HttpOnly; SameSite=Strict; Path=/sessao');
      const item = sessoes.get(id);
      item.ate = agora + 7200000;
      return responder(200, item.estado);
    }
    if (req.method !== 'POST') return responder(405, {});
    if (req.headers.origin !== 'http://' + host || req.headers['content-type'] !== 'application/json')
      return responder(403, {});
    if (!sessoes.has(id)) return responder(401, {});
    let corpo = '';
    req.setEncoding('utf8');
    try {
      for await (const trecho of req) {
        corpo += trecho;
        if (corpo.length > 2048) return responder(413, {});
      }
      const item = sessoes.get(id);
      if (!item) return responder(401, {});
      const resultado = modelo.decidir(item.estado, JSON.parse(corpo));
      item.estado = resultado.estado;
      item.ate = agora + 7200000;
      return responder(resultado.status, resultado);
    } catch { return responder(400, {}); }
  });
  return servidor;
}
module.exports = { criarServidor };
if (require.main === module) {
  const porta = Number(process.env.PORT || 3033);
  criarServidor().listen(porta, '127.0.0.1', () => console.log('O Farol · http://127.0.0.1:' + porta));
}
