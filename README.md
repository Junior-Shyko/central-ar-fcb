# Projeto Climatização: Propósito do Ar

Site da campanha da Igreja Família Campo de Boaz (Serrinha, Fortaleza) para comprar 4 centrais de ar.
Tem uma página pública com o andamento e uma área administrativa protegida por código.

- `web/`: React, Vite e TypeScript
- `server/`: API em Node (Fastify) e TypeScript, com banco SQLite
- `docs/`: protótipo e card de referência do visual

## Como rodar no computador

Precisa do Node 22.12 ou mais novo. Todos os comandos são executados na raiz do projeto.

```bash
npm install
cp .env.example .env     # depois preencha o .env (veja a próxima seção)
npm run seed             # cria o banco com os dados iniciais
npm run dev
```

Abra o endereço que o Vite mostrar no terminal (normalmente <http://localhost:5173>). A API roda na
porta definida em `PORT` (padrão 3000).

O `seed` só grava em um banco vazio. Se o banco já tiver dados, ele não muda nada.

## Código de acesso da área administrativa

1. Gere o hash do código. O comando pede o código duas vezes e não o mostra na tela:

   ```bash
   npm run gerar-hash
   ```

2. Copie a linha `ADMIN_CODE_HASH='...'` para o `.env`, mantendo as aspas simples.

3. Gere o segredo das sessões e coloque em `SESSION_SECRET`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

4. Reinicie o servidor.

Sem essas duas variáveis a página pública funciona, mas a área administrativa fica desligada e o
servidor avisa no log.

- Use um código longo, de preferência uma frase. O mínimo aceito é de 6 caracteres.
- Para **trocar o código**, repita os passos 1, 2 e 4. Quem estava conectado precisa entrar de novo.
- A sessão vale 12 horas. São permitidos 5 códigos errados a cada 15 minutos por IP.
- O `.env` nunca deve ir para o repositório.

## Colocar no ar

Um único serviço Node entrega a API e a página.

```bash
npm ci
npm run build
npm run seed     # só na primeira vez
npm start
```

Antes de publicar, confira:

- **HTTPS é obrigatório.** O cookie de sessão é `Secure`, então o login não funciona por HTTP
  (a exceção é `localhost`).
- **`TRUST_PROXY`**: se houver um proxy na frente (Nginx, Caddy ou o da hospedagem), informe o
  endereço dele, como no `.env.example`. Sem isso, o limite de tentativas vale para todos os
  visitantes juntos. Com um endereço amplo demais, ele pode ser burlado.
- **Disco permanente**: o banco é um arquivo. Em hospedagens que apagam o disco a cada publicação,
  monte um volume e aponte `DB_PATH` para ele.
- **Uma instância só**: o limite de tentativas fica na memória (zera quando o servidor reinicia)
  e o SQLite não deve ser compartilhado entre máquinas.

## Backup do banco

O banco fica em `server/data/campanha.db` (ou no caminho de `DB_PATH`).

```bash
npm run backup
```

A cópia é criada na pasta `backups/`, ao lado do banco, e pode ser feita com o site no ar.
Guarde cópias também fora do servidor.

Não copie apenas o arquivo `.db` com o servidor ligado: parte dos dados recentes pode estar no
arquivo `campanha.db-wal`.

**Para restaurar:**

1. Pare o servidor.
2. Apague `campanha.db-wal` e `campanha.db-shm`, se existirem.
3. Copie o backup por cima de `campanha.db`.
4. Inicie o servidor.

## Como os números são calculados

- Os totais e o gráfico saem sempre dos lançamentos. Valores são guardados em centavos.
- Arrecadado de uma central = pontos × valor do ponto + ofertas avulsas.
- **Mudar o valor do ponto recalcula os pontos já vendidos** daquela central, inclusive no gráfico.
  O painel mostra um aviso antes de salvar.
- Uma central só aparece como **Concluída** quando atinge a meta. A meta atual aparece como
  **Em andamento** e as demais como **Próxima**.
- O que passar da meta de uma central conta no total geral. A meta atual só muda quando alguém a
  altera no painel.
- Para corrigir, faça um lançamento marcado como correção ou exclua o lançamento errado. O sistema
  recusa o que deixaria uma central com valores negativos.
- **A exclusão é lógica**: o registro continua no banco, com quem excluiu e quando, e aparece
  riscado no painel. Ele deixa de contar nos totais.
- O nome em "Lançado por" é o que a pessoa digitou. Como o código é compartilhado, ele não serve
  como identificação segura.

## Testes

```bash
npm test
npm run typecheck
```

## API

| Rota | Sessão | O que faz |
| --- | --- | --- |
| `GET /api/resumo` | não | Tudo o que a página pública mostra |
| `POST /api/auth` | não | Entra com o código |
| `POST /api/logout` | não | Sai |
| `GET /api/sessao` | não | Diz se a sessão é válida |
| `GET /api/lancamentos?limite=20` | sim | Últimos lançamentos, com os excluídos |
| `POST /api/lancamentos` | sim | Novo lançamento |
| `DELETE /api/lancamentos/:id` | sim | Exclusão lógica (corpo: `excluidoPor`) |
| `PUT /api/centrais/:id` | sim | Configura uma central |
| `PUT /api/config` | sim | Meta atual e prazo geral |
