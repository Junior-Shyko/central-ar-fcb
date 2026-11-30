-- Valores sempre em centavos (inteiros). Datas em AAAA-MM-DD; instantes em ISO 8601 (UTC).

CREATE TABLE centrais (
  id                   INTEGER PRIMARY KEY,
  ordem                INTEGER NOT NULL UNIQUE CHECK (ordem BETWEEN 1 AND 4),
  nome                 TEXT    NOT NULL CHECK (length(trim(nome)) > 0),
  meta_centavos        INTEGER NOT NULL CHECK (meta_centavos > 0),
  valor_ponto_centavos INTEGER NOT NULL CHECK (valor_ponto_centavos > 0),
  prestacao_contas     TEXT    CHECK (date(prestacao_contas) IS prestacao_contas),
  sorteio              TEXT    CHECK (date(sorteio) IS sorteio)
) STRICT;

-- Uma única linha.
CREATE TABLE config (
  id               INTEGER PRIMARY KEY CHECK (id = 1),
  central_atual_id INTEGER NOT NULL REFERENCES centrais(id),
  prazo_geral      TEXT    NOT NULL,
  atualizado_em    TEXT    NOT NULL
) STRICT;

-- Exclusão lógica: o registro permanece, com quem excluiu e quando.
-- Lançamentos excluídos não entram em nenhum total.
CREATE TABLE lancamentos (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  central_id      INTEGER NOT NULL REFERENCES centrais(id),
  data            TEXT    NOT NULL CHECK (date(data) IS data),
  pontos          INTEGER NOT NULL DEFAULT 0,  -- negativo = correção
  avulso_centavos INTEGER NOT NULL DEFAULT 0,  -- negativo = correção
  observacao      TEXT    NOT NULL DEFAULT '',
  lancado_por     TEXT    NOT NULL CHECK (length(trim(lancado_por)) > 0),
  criado_em       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  excluido_em     TEXT,
  excluido_por    TEXT    CHECK (excluido_por IS NULL OR length(trim(excluido_por)) > 0),
  CHECK (pontos <> 0 OR avulso_centavos <> 0),
  CHECK ((excluido_em IS NULL) = (excluido_por IS NULL))
) STRICT;

CREATE INDEX idx_lancamentos_central ON lancamentos(central_id) WHERE excluido_em IS NULL;
CREATE INDEX idx_lancamentos_data    ON lancamentos(data)       WHERE excluido_em IS NULL;
