
import express from 'express';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreSimilarity, words } from './similarity.js';

const app = express();
const port = process.env.PORT || 3001;
const ytdlp = process.env.YTDLP_PATH || 'yt-dlp';
app.use(express.json({ limit: '64kb' }));
// CORS: frontend GitHub Pages (outra origem) chama esta API via Cloudflare Worker/Tunnel.
const corsOrigins = (process.env.CORS_ORIGINS || 'https://silveriohiago.github.io').split(',').map(s=>s.trim());
app.use((req,res,next)=>{
  if (corsOrigins.includes(req.headers.origin)) {
    res.set('Access-Control-Allow-Origin', req.headers.origin);
    res.set('Access-Control-Allow-Methods','GET,POST,OPTIONS');
    res.set('Access-Control-Allow-Headers','Content-Type');
    res.set('Access-Control-Expose-Headers','Content-Disposition');
  }
  if (req.method==='OPTIONS') return res.sendStatus(204);
  next();
});
app.get('/health', (_req,res)=>res.json({ok:true}));

function cookieArgs() {
  return process.env.YTDLP_COOKIES_FILE ? ['--cookies', process.env.YTDLP_COOKIES_FILE] : [];
}
function validFacebookUrl(url) {
  try { const u = new URL(url); return /(^|\.)facebook\.com$/.test(u.hostname); } catch { return false; }
}
function run(args, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const p = spawn(ytdlp, [...cookieArgs(), ...args]);
    let out = '', err = '';
    const timer = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('Tempo esgotado')); }, timeoutMs);
    p.stdout.on('data', d => out += d);
    p.stderr.on('data', d => err += d);
    p.on('error', e => { clearTimeout(timer); reject(new Error(`yt-dlp não executou: ${e.message}`)); });
    p.on('close', code => { clearTimeout(timer); code === 0 ? resolve(out) : reject(new Error(err.split('\n').filter(Boolean).slice(-2).join(' ') || 'yt-dlp falhou')); });
  });
}
async function metadata(url) {
  const out = await run(['--dump-single-json', '--no-playlist', url]);
  const j = JSON.parse(out);
  return { title: j.title || '', uploader: j.uploader || j.channel || '', description: j.description || '', hashtags: j.tags || [] };
}

app.post('/api/download', async (req, res) => {
  const { url } = req.body || {};
  if (!validFacebookUrl(url)) return res.status(400).json({ error: 'Cole um link válido do Facebook.' });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fb-video-'));
  try {
    await run(['--no-playlist', '-f', 'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b', '--merge-output-format', 'mp4', '-o', path.join(dir, 'video.%(ext)s'), url], 300000);
    const file = fs.readdirSync(dir).find(f => f.endsWith('.mp4'));
    if (!file) throw new Error('Arquivo MP4 não foi gerado.');
    res.download(path.join(dir, file), 'video-facebook.mp4', () => fs.rmSync(dir, { recursive: true, force: true }));
  } catch (e) {
    fs.rmSync(dir, { recursive: true, force: true });
    res.status(502).json({ error: `Download falhou. A plataforma pode exigir login. Detalhe: ${e.message}` });
  }
});

app.post('/api/related', async (req, res) => {
  const { url } = req.body || {};
  if (!validFacebookUrl(url)) return res.status(400).json({ error: 'Cole um link válido do Facebook.' });
  try {
    const source = await metadata(url);
    const tags = [...(source.hashtags || []), ...words(`${source.title} ${source.description}`)].slice(0, 3);
    const candidates = new Map();
    for (const tag of tags) {
      try {
        const out = await run(['--flat-playlist', '--dump-single-json', '--playlist-end', '12', `instagram:tag:${tag}`], 90000);
        const j = JSON.parse(out);
        for (const e of j.entries || []) {
          const link = e.url || e.webpage_url;
          if (link) candidates.set(link, { title: e.title || e.description || '', uploader: e.uploader || e.channel || '', url: link });
        }
      } catch { /* uma hashtag pode falhar; tenta as outras */ }
    }
    const results = [...candidates.values()]
      .map(c => ({ ...c, ...scoreSimilarity(source, c) }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 12);
    res.json({ source, results });
  } catch (e) {
    res.status(502).json({ error: `Pesquisa falhou. Instagram pode exigir login/cookies do próprio usuário. Detalhe: ${e.message}` });
  }
});

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.listen(port, () => console.log(`Backend em http://localhost:${port}`));
