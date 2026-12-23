-- Tabelas do painel de leads. A funcao /api cria sozinha na 1a chamada (IF NOT EXISTS);
-- este arquivo existe so como referencia e para rodar na mao no console da Neon, se preferirem.
CREATE TABLE IF NOT EXISTS leads (
  id          BIGSERIAL PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  nome        TEXT NOT NULL,
  telefone    TEXT NOT NULL,          -- so digitos, com 55 na frente
  email       TEXT,
  mensagem    TEXT,
  status      TEXT NOT NULL DEFAULT 'novo',   -- novo | contatado | agendado | descartado
  anotacao    TEXT,
  origem      TEXT,                   -- utm_source / referrer
  utm_medium  TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term    TEXT,
  pagina      TEXT,
  ip_hash     TEXT
);
CREATE INDEX IF NOT EXISTS leads_created_idx ON leads (created_at DESC);
CREATE INDEX IF NOT EXISTS leads_iphash_idx ON leads (ip_hash, created_at DESC);

CREATE TABLE IF NOT EXISTS login_falhas (
  ip_hash    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_falhas_idx ON login_falhas (ip_hash, created_at DESC);
