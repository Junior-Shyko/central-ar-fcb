-- Quinta central: libera ordem > 4 (o SQLite não altera CHECK, então a tabela é recriada).
-- As chaves estrangeiras ficam desligadas durante a migration (ver migrar em conexao.ts).

CREATE TABLE centrais_nova (
  id                   INTEGER PRIMARY KEY,
  ordem                INTEGER NOT NULL UNIQUE CHECK (ordem >= 1),
  nome                 TEXT    NOT NULL CHECK (length(trim(nome)) > 0),
  meta_centavos        INTEGER NOT NULL CHECK (meta_centavos > 0),
  valor_ponto_centavos INTEGER NOT NULL CHECK (valor_ponto_centavos > 0),
  prestacao_contas     TEXT    CHECK (date(prestacao_contas) IS prestacao_contas),
  sorteio              TEXT    CHECK (date(sorteio) IS sorteio)
) STRICT;

INSERT INTO centrais_nova SELECT * FROM centrais;
DROP TABLE centrais;
ALTER TABLE centrais_nova RENAME TO centrais;

-- Só em banco que já tem dados; um banco vazio recebe as 5 centrais do seed.
INSERT INTO centrais (id, ordem, nome, meta_centavos, valor_ponto_centavos)
SELECT 5, 5, 'Quinta central de ar', 500000, 1000
 WHERE EXISTS (SELECT 1 FROM centrais) AND NOT EXISTS (SELECT 1 FROM centrais WHERE id = 5);
