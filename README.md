<p align="center">
  <img src="public/identidade/assinatura-azul.svg" width="240" alt="São Francisco Móveis">
</p>

<h1 align="center">Catálogo São Francisco Móveis</h1>

<p align="center">
  <strong>Vitrine digital para uma loja de móveis com mais de 20 anos em Olinda, PE.</strong><br>
  Do primeiro móvel no carrinho ao orçamento com fotos na conversa da loja.
</p>

<p align="center">
  <a href="#demonstração">Demonstração</a> ·
  <a href="#rodar-localmente">Rodar localmente</a> ·
  <a href="#painel-da-loja">Painel da loja</a> ·
  <a href="#produção-na-vps">Produção na VPS</a>
</p>

![Página inicial do catálogo com o carrossel em destaque](docs/imagens/vitrine.webp)

## Demonstração

| Catálogo com compra rápida | Ficha do móvel | Orçamento com fotos |
| :---: | :---: | :---: |
| <img src="docs/imagens/catalogo.webp" width="540" alt="Grade de móveis com botão Adicionar ao carrinho sobre uma foto"> | <img src="docs/imagens/produto-mobile.webp" width="200" alt="Ficha de um sofá no celular"> | <img src="docs/imagens/orcamento-mobile.webp" width="200" alt="Orçamento compartilhável com fotos e subtotal"> |

- **Vitrine responsiva** com carrossel, navegação por ambiente, busca, filtros e estados de carregamento.
- **Compra rápida** pela foto do móvel. O cliente escolhe as variações e confere os preços no Pix e no cartão.
- **Carrinho persistente** com ajuste de quantidades, revisão de preços e envio do orçamento para o WhatsApp comercial.
- **Localização da loja** com mapa e acesso à rota no Google Maps.

As imagens e os preços das capturas pertencem ao catálogo de demonstração. As origens das fotos estão em [assets/demo/fontes.json](assets/demo/fontes.json).

## Como o orçamento funciona

1. O cliente escolhe os móveis e toca em **Continuar no WhatsApp**.
2. O servidor recalcula os valores e verifica a disponibilidade. Se o catálogo mudou, o carrinho pede uma revisão antes de prosseguir.
3. O painel guarda as opções, quantidades e valores confirmados. O WhatsApp abre na conversa da loja com a mensagem preenchida para o cliente revisar e enviar.
4. Com um domínio público configurado, a mensagem inclui um link com fotos e subtotal. O link pode exibir uma prévia com imagens no WhatsApp e fica disponível até expirar ou ser revogado. Em localhost, o carrinho oferece a visualização das fotos na própria máquina.

A referência do orçamento fica no painel. Os campos opcionais de nome, cidade, bairro e observações entram apenas na mensagem preparada para o WhatsApp.

## Painel da loja

| Área | O que a equipe pode fazer |
| --- | --- |
| **Produtos** | Cadastrar móveis, fotos e variações. Atualizar disponibilidade, medidas, preços, promoções, frete, montagem e destaques. |
| **Orçamentos** | Localizar a seleção pelo trecho do link após `/o/` ou pela referência interna. A administração acompanha o atendimento e pode revogar links. |
| **Configurações da loja** | Alterar o WhatsApp comercial, o limite padrão de parcelas, a validade dos links e a publicação do catálogo para a Meta. |
| **Usuários** | Administrar os acessos de editores e administradores. |

O editor trabalha no catálogo e consulta os orçamentos. O administrador também gerencia as configurações, os usuários e o andamento dos atendimentos.

## Rodar localmente

Use uma versão de Node.js compatível com o campo `engines` do [package.json](package.json).

```bash
git clone https://github.com/RafaelADSdev/s-o-francisco-moveis-.git
cd s-o-francisco-moveis-
npm ci
npm run setup
npm run dev -- --hostname 127.0.0.1 --port 3077
```

O setup cria o `.env` local quando necessário, inicia o PostgreSQL de desenvolvimento, aplica as migrations e cadastra os dados ilustrativos. O login inicial do painel usa `ADMIN_EMAIL` e `ADMIN_PASSWORD` do `.env`. Guarde esse arquivo localmente.

| Acesso local | Endereço |
| --- | --- |
| Vitrine | [127.0.0.1:3077](http://127.0.0.1:3077/) |
| Catálogo | [127.0.0.1:3077/catalogo](http://127.0.0.1:3077/catalogo) |
| Painel | [127.0.0.1:3077/admin](http://127.0.0.1:3077/admin) |

Em uma nova sessão, use `npm run db:local` para retomar o banco já criado. O modo demonstração identifica os valores como ilustrativos e usa o contato comercial configurado no painel.

## Arquitetura

| Camada | Implementação |
| --- | --- |
| Vitrine e carrinho | Next.js App Router, React e TypeScript em [src/app/(store)](src/app/%28store%29) |
| Administração e persistência | Payload CMS com PostgreSQL, coleções em [src/cms](src/cms) e migrations em [src/migrations](src/migrations) |
| Orçamentos e fotos | API em [src/app/api/orcamentos](src/app/api/orcamentos) e visualização pública em [src/app/(share)](src/app/%28share%29) |
| Identidade visual | Newsreader e DM Sans, com [brand kit em PDF](entrega/Identidade/Brandkit-Sao-Francisco.pdf) e [arquivos para o WhatsApp Business](entrega/WhatsApp-Business) |
| Infraestrutura | [Dockerfile](Dockerfile) e [Docker Compose](compose.yaml) com volumes para o banco e as fotos |

## Produção na VPS

O [guia da VPS](docs/VPS.md) cobre o proxy reverso, HTTPS, variáveis de ambiente, migrações, backups e restauração. Configure `SITE_URL` com a origem pública HTTPS para que o orçamento com fotos possa abrir fora da loja. Use `DEMO_MODE=false` ao publicar o catálogo real.

Para alimentar o catálogo da Meta, habilite a opção no painel e configure a importação agendada de `/integracoes/meta/catalogo.csv` no Gerenciador de Comércio. A programação da importação é feita na Meta.

## Verificações

```bash
npm test           # Preços, orçamentos e fotos
npm run typecheck  # Tipos TypeScript
npm run build      # Build de produção
```

Com a demonstração local rodando na porta 3077 e Chrome ou Chromium disponível, execute os testes de navegador na ordem abaixo. Se necessário, use `CHROME_PATH` para indicar o executável.

```bash
node scripts/test-vitrine.mjs
node scripts/test-flow.mjs
node scripts/test-admin.mjs
```

O teste do carrinho intercepta a saída para o WhatsApp. O teste do painel usa o orçamento criado nessa etapa e restaura as alterações de teste no catálogo.
