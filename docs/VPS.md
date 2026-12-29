# Implantação em VPS com Docker Compose

Guia de produção para hospedar o catálogo da São Francisco Móveis (Next.js 16 + Payload CMS 3.97 + PostgreSQL 18) em uma VPS já em operação, sem interferir em serviços ou proxies existentes.

## Arquitetura e isolamento

- **Projeto isolado:** o `compose.yaml` usa o namespace `sao-francisco-catalogo` para containers, redes e volumes, sem sobrescrever outros projetos da VPS.
- **Aplicação atrás do proxy existente:** o serviço `app` executa `npm start` convencional (sem `standalone`) na porta interna `3000` e publica **somente em loopback** no host (`127.0.0.1:3077`). Nenhum serviço abre as portas `80`, `443` ou `5432` no host.
- **Banco privado:** o serviço `db` (`postgres:18`) fica apenas na rede interna `private` (`internal: true`), sem acesso externo e sem porta publicada.
- **Migrations antes do app:** o serviço one-shot `migrate` aguarda o `db` ficar saudável (`service_healthy`), executa `npm run migrate` usando as migrations versionadas em `src/migrations` e precisa concluir com sucesso (`service_completed_successfully`) antes de o `app` iniciar.
- **Seed somente explícito:** o serviço `seed` pertence ao profile `seed` (`profiles: ["seed"]`) e nunca roda em `docker compose up`. Só executa quando acionado manualmente pelo operador.
- **Runtime sem root:** a imagem executa como usuário de sistema `nextjs` (UID/GID `1001:1001`), com `no-new-privileges:true`, `cap_drop: ALL` e apenas `/app/media`, `/app/.next/cache` e `/tmp/.npm` graváveis.
- **Build sem banco nem `.env`:** o `.dockerignore` bloqueia `.env*`, `.local/`, `media/`, `tests/` e dados locais. O `Dockerfile` gera um `PAYLOAD_SECRET` efêmero apenas durante o `RUN npm run build`, sem gravá-lo na imagem final, e preserva `scripts/` e `assets/demo/` para execução manual do seed.
- **Volumes persistentes separados:**
  - `postgres_data` montado em `/var/lib/postgresql` (layout oficial do `postgres:18`, em que o cluster fica em `/var/lib/postgresql/18/docker`). **Não** montar em `/var/lib/postgresql/data`.
  - `media_data` montado em `/app/media` para as fotos do catálogo e dos orçamentos.

## Pré-requisitos na VPS

1. Docker Engine e Docker Compose v2 (`docker compose version`).
2. Proxy reverso existente (Nginx, Caddy ou equivalente) terminando HTTPS para o domínio ou subdomínio escolhido.
3. Confirmar que a porta local `3077` está livre e que há memória e disco suficientes (limites padrão configurados: `1G` para `app`, `512M` para `db`, rotação de logs de `10m` x `3` arquivos por serviço):

```bash
ss -tlnp | grep 3077 || echo "Porta 3077 livre"
df -h
free -h
```

## Configuração do `.env` de produção

Crie o arquivo `.env` na raiz do diretório do projeto na VPS (baseado no `.env.example` do repositório) e restrinja as permissões:

```bash
chmod 600 .env
```

### Variáveis utilizadas

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `POSTGRES_DB` | Não | `catalogo` | Nome do banco criado no `postgres:18`. |
| `POSTGRES_USER` | Não | `catalogo` | Usuário do PostgreSQL. |
| `POSTGRES_PASSWORD` | Sim | — | Senha forte do PostgreSQL (preferir hex/alfanumérica, ex.: `openssl rand -hex 24`, para evitar conflito de escape na URI). |
| `DATABASE_URL` | Sim | — | String de conexão usando o host `db`, ex.: `postgresql://catalogo:<POSTGRES_PASSWORD>@db:5432/catalogo`. |
| `PAYLOAD_SECRET` | Sim | — | Segredo criptográfico do Payload CMS (ex.: `openssl rand -hex 32`). Nunca reutilizar segredos de dev. |
| `PAYLOAD_PUSH` | Fixada | `false` | Forçada como `false` no `compose.yaml` e no `Dockerfile`. Schema push é proibido em produção. |
| `MEDIA_DIR` | Não | `/app/media` | Diretório de armazenamento de uploads dentro do container (mapeado ao volume `media_data`). |
| `SITE_URL` | Sim | — | URL pública HTTPS **sem barra final**, ex.: `https://catalogo.seudominio.com.br`. Usada nos links `/o/[token]` e nas tags `og:image` para prévia no WhatsApp. |
| `DEMO_MODE` | Não | `true` | `true` mantém o modo demonstração; alterar para `false` somente na entrada em produção com o WhatsApp comercial validado no painel. |
| `ADMIN_EMAIL` | Só no seed | vazio | E-mail do administrador inicial para `npm run seed`. |
| `ADMIN_PASSWORD` | Só no seed | vazio | Senha do administrador inicial para `npm run seed`. |
| `TZ` | Não | `America/Recife` | Fuso horário da loja (Olinda, PE) para cálculo de vigência de promoções e registros. |
| `NODE_IMAGE` | Não | `node:24.22.3-bookworm-slim` | Imagem base de build/runtime. Alternativa suportada: `node:26.15.1-bookworm-slim`. |

> Recomenda-se **não** manter `ADMIN_EMAIL` e `ADMIN_PASSWORD` gravados permanentemente no `.env`: passe-os apenas na chamada manual do seed via `-e`, ou remova-os do `.env` assim que o seed terminar.

## Primeiro deploy e migrations

1. Valide a composição sem subir containers:

```bash
docker compose config --quiet
```

2. Construa a imagem e suba o banco, as migrations e a aplicação:

```bash
docker compose up -d --build
```

O Compose executará na ordem:
1. Sobe `db` (`postgres:18`) e aguarda o healthcheck (`pg_isready`).
2. Executa `migrate` (`npm run migrate`) sobre as migrations em `src/migrations`. Se falhar, o comando encerra com erro e o `app` não sobe.
3. Sobe `app` (`npm start`) vinculado a `127.0.0.1:3077`.

3. Verifique status, logs e resposta local:

```bash
docker compose ps -a
docker compose logs migrate
docker compose logs --tail=50 app
curl -I http://127.0.0.1:3077/
```

## Execução explícita do seed

Execute o seed **somente** quando quiser popular o ambiente inicial (ex.: catálogo demonstrativo usando `scripts/seed.ts` e `assets/demo/`):

```bash
docker compose run --rm \
  -e ADMIN_EMAIL="admin@exemplo.com" \
  -e ADMIN_PASSWORD="troque-por-uma-senha-forte" \
  seed
```

Caso `ADMIN_EMAIL` e `ADMIN_PASSWORD` estejam temporariamente no `.env`:

```bash
docker compose --profile seed run --rm seed
```

O serviço `seed` usa o mesmo usuário `nextjs` (`1001:1001`) e o mesmo volume `media_data:/app/media`, garantindo que as imagens gravadas fiquem imediatamente acessíveis ao `app` com as permissões corretas. Após concluir, remova `ADMIN_EMAIL` e `ADMIN_PASSWORD` do `.env` (se tiver gravado) e crie contas individuais no painel `/admin`.

## Integração com o proxy reverso existente

Adicione apenas um novo bloco de servidor/domínio no proxy que já opera na VPS, encaminhando para `http://127.0.0.1:3077`. Não altere os blocos dos demais sites.

### Exemplo Nginx

Crie um novo arquivo em `/etc/nginx/sites-available/sao-francisco-catalogo.conf` (com TLS configurado pelo método já usado na VPS, como Certbot):

```nginx
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name catalogo.seudominio.com.br;

    # Certificados TLS gerenciados pelo serviço já existente na VPS
    ssl_certificate     /etc/letsencrypt/live/catalogo.seudominio.com.br/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/catalogo.seudominio.com.br/privkey.pem;

    # Permite upload de fotos de móveis pelo painel administrativo
    client_max_body_size 25m;

    location / {
        proxy_pass http://127.0.0.1:3077;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_read_timeout 60s;
    }
}
```

Valide antes de recarregar para não derrubar outros serviços:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

### Exemplo Caddy

Adicione um bloco separado no `Caddyfile` existente:

```caddyfile
catalogo.seudominio.com.br {
    request_body {
        max_size 25MB
    }
    reverse_proxy 127.0.0.1:3077
}
```

Valide e recarregue:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
```

> A demonstração e a produção usam o WhatsApp comercial cadastrado no painel. O cliente revisa o texto e toca em enviar na conversa da loja. Na demonstração, a mensagem avisa que os valores são ilustrativos.
>
> Configure o domínio público HTTPS em `SITE_URL`. A mensagem omite links locais ou de rede interna. Para permitir a prévia, mantenha acessíveis `/o/[token]`, `/o/[token]/og.jpg` e `/o/[token]/foto/[index]` até o orçamento expirar ou ser revogado.

## Atualização de versão

1. Faça backup do banco e da mídia antes de atualizar.
2. Atualize o código-fonte do repositório na VPS (incluindo novas migrations em `src/migrations`).
3. Reconstrua e aplique:

```bash
docker compose up -d --build
```

O serviço `migrate` aplicará automaticamente apenas as migrations pendentes antes de recriar `app`. Confira `docker compose logs migrate` e `docker compose logs --tail=50 app`.

### Troca de modo demonstração para produção real

1. Configure e revise o WhatsApp comercial da loja no painel `/admin` (global `settings`).
2. Atualize `DEMO_MODE=false` no `.env`.
3. Recrie apenas o serviço `app`:

```bash
docker compose up -d app
```

## Backup e restauração

Nunca copie arquivos crus de `/var/lib/postgresql` com o banco em execução. Use `pg_dump` lógico e arquivo compactado do volume `media_data`, enviando cópias diárias para armazenamento externo (ex.: Backblaze B2 ou Cloudflare R2). Guarde também uma cópia segura e separada do `.env`.

### Backup diário

```bash
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p ./backups

# 1. Dump lógico do PostgreSQL 18 (formato custom)
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > "./backups/db-${STAMP}.dump"

# 2. Cópia do volume persistente de mídia
docker run --rm \
  -v sao-francisco-catalogo_media_data:/media:ro \
  -v "$(pwd)/backups:/backup" \
  debian:bookworm-slim \
  tar -czf "/backup/media-${STAMP}.tar.gz" -C /media .
```

### Restauração e teste de recuperação

Teste periodicamente a restauração em um ambiente ou projeto isolado:

```bash
# 1. Suba apenas o banco em um volume limpo
docker compose up -d db

# 2. Restaure o dump lógico
docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' \
  < ./backups/db-YYYYMMDD-HHMMSS.dump

# 3. Restaure os arquivos de mídia preservando dono 1001:1001 (usuário nextjs)
docker run --rm \
  -v sao-francisco-catalogo_media_data:/media \
  -v "$(pwd)/backups:/backup:ro" \
  debian:bookworm-slim \
  sh -c 'tar -xzf /backup/media-YYYYMMDD-HHMMSS.tar.gz -C /media && chown -R 1001:1001 /media'

# 4. Inicie migrations e aplicação
docker compose up -d
```

Após restaurar, valide: login no `/admin`, vitrine pública, exibição das fotos e abertura de um link `/o/[token]` de orçamento anterior.

## Observações operacionais

- **Bind mounts em vez de named volumes:** se optar por bind mount local para mídia em vez do volume gerenciado `media_data`, ajuste o dono no host para `1001:1001` (`sudo chown -R 1001:1001 /caminho/da/midia`).
- **Node 26.15.1:** para construir com Node 26.15.1 em vez de 24.22.3, defina `NODE_IMAGE=node:26.15.1-bookworm-slim` no `.env` e execute `docker compose up -d --build`.
- **PostgreSQL 18:** mantenha o volume montado em `/var/lib/postgresql`. Apontar para `/var/lib/postgresql/data` falha na inicialização do `postgres:18`.
