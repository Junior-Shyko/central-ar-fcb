# Projeto Climatização: Propósito do Ar

Site da campanha da Igreja Família Campo de Boaz (Serrinha, Fortaleza) para comprar 4 centrais de ar.
Tem uma página pública com o andamento e uma área administrativa protegida por código.

- `web/`: React, Vite e TypeScript
- `server/`: API em Node (Fastify) e TypeScript, com banco SQLite
- `docs/`: protótipo e card de referência do visual

## Como rodar no computador

Precisa do Node 22.12 ou mais novo. Todos os comandos são executados na raiz do projeto.
Em uma máquina sem Python, use `npm install --ignore-scripts` (o banco já vem compilado, mas sem
essa opção o npm exige o Python).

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

## Colocar no ar com Docker e nginx-proxy

O site roda em <https://fcb.sytes.net>, atrás do
[nginx-proxy](https://github.com/listados/nginx-proxy). Um único container entrega a API e a página.

Antes de começar:

- O DNS `fcb.sytes.net` aponta para o servidor (`189.90.160.61`).
- As portas 80 e 443 estão abertas para a internet. Sem a porta 80, o certificado não é emitido.
- O proxy e o container do Let's Encrypt estão no ar, e a rede `nginx-proxy_default` existe
  (`docker network ls`).
- Se o `sytes.net` for do plano gratuito do No-IP, confirme o nome quando pedirem, para não expirar.

### Publicar a imagem

Na sua máquina, a partir da pasta do projeto:

```bash
docker login             # só na primeira vez, com uma conta que tenha acesso a "listados"
docker compose build
docker compose push
```

A imagem vai para [listados/proposito-do-ar](https://hub.docker.com/r/listados/proposito-do-ar).
O repositório é público: nunca coloque segredos dentro da imagem. O `.env` e o banco já ficam de
fora pelo `.dockerignore`.

### Primeira instalação no servidor

O servidor só precisa dos arquivos `docker-compose.yml` e `.env.example` (um `git clone` também
serve). A imagem vem pronta do Docker Hub:

```bash
cp .env.example .env
docker compose pull
docker run --rm -it listados/proposito-do-ar npm run gerar-hash   # cole a linha no .env
openssl rand -base64 48                                           # coloque em SESSION_SECRET
```

No `.env`, preencha `ADMIN_CODE_HASH` (com as aspas simples), `SESSION_SECRET` e
`LETSENCRYPT_EMAIL`. Depois:

```bash
docker compose up -d --no-build
docker compose exec app npm run seed    # só na primeira vez
```

O domínio fica em `VIRTUAL_HOST` e `LETSENCRYPT_HOST`, no `docker-compose.yml`. O que está em
`environment` nesse arquivo prevalece sobre o `.env`. Não publique portas com `ports:`: só o proxy
precisa alcançar o site.

### Conferir

- `docker compose logs app`: sem aviso de "Área administrativa desligada".
- Na pasta do proxy, `docker compose logs -f letsencrypt`: acompanha a emissão do certificado.
- Acesse o site de fora da rede do servidor (pelo 4G, por exemplo). No log, o `remoteAddress` deve
  ser o seu IP público. Se for sempre um IP interno, o limite de tentativas está valendo para todos
  os visitantes juntos.

### Atualizar

Publique a nova imagem (`docker compose build` e `docker compose push`) e, no servidor:

```bash
docker compose pull
docker compose up -d --no-build
```

Se o `docker-compose.yml` mudou, atualize-o no servidor antes.

Depois de mudar o `.env` (para trocar o código, por exemplo), rode
`docker compose up -d --no-build`. Um simples `restart` não relê o arquivo.

**Nunca rode `docker compose down -v`**: o `-v` apaga o volume com o banco.

## Colocar no ar sem Docker

```bash
npm ci --ignore-scripts
npm run build
npm run seed     # só na primeira vez
npm start
```

- **HTTPS é obrigatório.** O cookie de sessão é `Secure`, então o login não funciona por HTTP
  (a exceção é `localhost`).
- **`TRUST_PROXY`**: se houver um proxy na frente, informe o endereço dele, como no `.env.example`.
  Sem isso, o limite de tentativas vale para todos os visitantes juntos. Com um endereço amplo
  demais, ele pode ser burlado.
- **Disco permanente**: o banco é um arquivo. Em hospedagens que apagam o disco a cada publicação,
  monte um volume e aponte `DB_PATH` para ele.
- **Uma instância só**: o limite de tentativas fica na memória (zera quando o servidor reinicia)
  e o SQLite não deve ser compartilhado entre máquinas. Isso vale também com Docker.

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
Q335MZ