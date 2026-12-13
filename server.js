const express = require('express');
const http = require('http');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const accounts = require('./accounts');
const shares = require('./share-ids');
const relay = require('./messages');

const app = express();
// Serve only the website files, never server code or account data.
const WEB = ['index.html', 'style.css', 'config.js', 'storage.js', 'keys.js', 'profile.js', 'chat.js', 'app.js'];
app.get('/', (req, res) => res.sendFile('index.html', { root: __dirname }));
for (const file of WEB) app.get('/' + file, (req, res) => res.sendFile(file, { root: __dirname }));
const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 100 * 1024 });
const online = new Map(); // lowercase username -> socket

wss.on('connection', ws => {
  const nonce = crypto.randomBytes(32).toString('base64');
  const send = m => ws.send(JSON.stringify(m));
  send({ t: 'hello', nonce });
  ws.on('error', () => {});
  ws.on('message', async raw => {
    try {
      const m = JSON.parse(raw);
      if (m.t === 'restore') return send({ t: 'backup', ...accounts.backup(m.name) });
      if (m.t === 'register' || m.t === 'login') {
        ws.user = await accounts[m.t](m, nonce);
        online.set(ws.user.toLowerCase(), ws);
        return send({ t: 'ready' });
      }
      if (ws.user) relay(ws, m, { online, shares, send });
    } catch (e) {
      send({ t: 'error', msg: e.message });
    }
  });
  ws.on('close', () => {
    if (ws.user && online.get(ws.user.toLowerCase()) === ws) online.delete(ws.user.toLowerCase());
  });
});

server.listen(process.env.PORT || 3000, () => console.log('Running on port ' + (process.env.PORT || 3000)));
