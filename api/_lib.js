// Funcoes de apoio das rotas /api. O arquivo comeca com "_" para a Vercel nao expor como rota.
import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';

let _sql = null;
let _schemaPronto = false;

export function getSql() {
  if (_sql) return _sql;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('DATABASE_URL ausente');
  _sql = neon(url);
  return _sql;
}

export async function garantirTabelas() {
  if (_schemaPronto) return;
  const sql = getSql();
  await sql`CREATE TABLE IF NOT EXISTS leads (
    id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    email TEXT,
    mensagem TEXT,
    status TEXT NOT NULL DEFAULT 'novo',
    anotacao TEXT,
    origem TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    utm_content TEXT,
    utm_term TEXT,
    pagina TEXT,
    ip_hash TEXT
  )`;
  await sql`CREATE INDEX IF NOT EXISTS leads_created_idx ON leads (created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS leads_iphash_idx ON leads (ip_hash, created_at DESC)`;
  await sql`CREATE TABLE IF NOT EXISTS login_falhas (
    ip_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS login_falhas_idx ON login_falhas (ip_hash, created_at DESC)`;
  _schemaPronto = true;
}

export function ipDe(req) {
  const h = req.headers || {};
  const bruto = h['x-vercel-forwarded-for'] || h['x-forwarded-for'] || h['x-real-ip'] || '';
  return String(bruto).split(',')[0].trim() || 'desconhecido';
}

// Guardamos so um hash do IP (LGPD: nao precisamos do IP em si, so de contar repeticoes).
export function hashIp(ip) {
  return crypto.createHash('sha256').update(ip + '|' + (process.env.IP_SALT || 'essencia-v1')).digest('hex').slice(0, 32);
}

export function json(res, status, corpo) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(corpo));
}

export function corpoJson(req) {
  const b = req.body;
  if (b && typeof b === 'object') return b;
  if (typeof b === 'string') { try { return JSON.parse(b); } catch { return {}; } }
  return {};
}

// So aceita chamadas vindas do proprio site (ou de previews da Vercel / localhost).
export function origemPermitida(req) {
  const o = req.headers.origin || req.headers.referer || '';
  if (!o) return true; // chamada sem Origin (curl, teste): o limite por IP e o honeypot seguram
  let host = '';
  try { host = new URL(o).hostname; } catch { return false; }
  return (
    host === 'odontologiaessencia.ia.br' ||
    host === 'www.odontologiaessencia.ia.br' ||
    host.endsWith('.vercel.app') ||
    host === 'localhost' ||
    host === '127.0.0.1'
  );
}

export function limpa(v, max) {
  if (v === undefined || v === null) return '';
  return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
}

// ---------- sessao do painel (cookie assinado, sem tabela) ----------
function chaveSessao() {
  const senha = process.env.ADMIN_PASSWORD || '';
  return crypto.createHash('sha256').update('essencia-admin-sessao|' + senha).digest();
}

export function criarSessao(dias = 7) {
  const exp = Date.now() + dias * 24 * 3600 * 1000;
  const corpo = Buffer.from(JSON.stringify({ exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', chaveSessao()).update(corpo).digest('base64url');
  return corpo + '.' + sig;
}

export function sessaoValida(req) {
  if (!process.env.ADMIN_PASSWORD) return false;
  const cookie = req.headers.cookie || '';
  const m = cookie.split(';').map(s => s.trim()).find(s => s.startsWith('essencia_admin='));
  if (!m) return false;
  const token = m.slice('essencia_admin='.length);
  const [corpo, sig] = token.split('.');
  if (!corpo || !sig) return false;
  const esperado = crypto.createHmac('sha256', chaveSessao()).update(corpo).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(esperado);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf8'));
    return typeof exp === 'number' && exp > Date.now();
  } catch { return false; }
}

export function cookieSessao(token, dias = 7) {
  const seg = dias * 24 * 3600;
  return `essencia_admin=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${seg}`;
}

export function cookieLimpo() {
  return 'essencia_admin=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0';
}

export function senhaConfere(tentativa) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real) return false;
  const a = crypto.createHash('sha256').update(String(tentativa)).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}
