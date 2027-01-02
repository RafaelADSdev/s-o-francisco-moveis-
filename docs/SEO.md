# SEO local da São Francisco Móveis

A loja física fica em **Olinda** e entrega em toda a **Região Metropolitana do Recife**. A página da loja reúne endereço, trajeto, telefone e condições de atendimento. A cidade, o bairro e a categoria aparecem quando ajudam a decidir a compra.

## Páginas e textos

| Página | Title | Meta description |
| --- | --- | --- |
| `/` | Loja de móveis em Olinda \| Atendimento em Recife | Sofás, mesas, camas e guarda-roupas na São Francisco Móveis, em Olinda. Entregamos em toda a Região Metropolitana do Recife. Consulte o frete. |
| `/catalogo` | Catálogo de móveis em Olinda \| São Francisco Móveis | Compare preços, medidas e acabamentos dos móveis da São Francisco Móveis. Filtre por ambiente e consulte entrega para Recife ou Olinda. |
| `/categoria/sofas` | Sofás em Olinda com entrega a consultar para Recife | Vai comprar sofá em Recife ou Olinda? Compare medidas, tecidos e preços. Visite a loja em Olinda ou consulte disponibilidade e entrega pelo WhatsApp. |
| `/categoria/mesas-de-jantar` | Mesas de jantar em Olinda e atendimento em Recife | Veja mesas e conjuntos de jantar na São Francisco Móveis, em Olinda. Compare tamanhos e preços e consulte entrega para Recife e Olinda. |
| `/categoria/guarda-roupas` | Guarda-roupas em Olinda e atendimento em Recife | Compare guarda-roupas por tamanho, acabamento e preço. Visite a loja em Olinda ou consulte entrega e montagem para seu bairro de Recife ou Olinda. |
| `/categoria/camas` | Camas em Olinda e atendimento em Recife | Confira camas, medidas e preços na São Francisco Móveis, em Olinda. Pergunte sobre disponibilidade e entrega para seu bairro em Recife ou Olinda. |
| `/produto/[slug]` | {Nome do móvel} em Olinda \| São Francisco | {Nome do móvel} na São Francisco Móveis. Veja preço e medidas e consulte entrega em Recife ou Olinda. |
| `/loja` | Loja de móveis em Olinda \| Visita e entrega em Recife | Veja o endereço da São Francisco Móveis em Olinda. Planeje sua visita ou consulte entrega, montagem e pagamento para seu bairro de Recife ou Olinda. |

Os limites de 60 e 155 caracteres são adotados pelo projeto. O Google pode exibir outro título ou trecho conforme a consulta. [Títulos no Google](https://developers.google.com/search/docs/appearance/title-link) · [Snippets](https://developers.google.com/search/docs/appearance/snippet)

- **H1 da Home:** Loja de móveis em Olinda, com atendimento em Recife.
- **H2 da Home:** Móveis em destaque, Encontre por categoria, Seleção da loja, Por ambiente, Em oferta e a seção sobre a loja. As seções dependem do catálogo publicado.
- **H3:** Nomes dos móveis nos destaques e cards, além do convite para visitar a loja.
- **Texto do banner:** Encontre sofás, mesas, camas e guarda-roupas. Entregamos em toda a Região Metropolitana do Recife. Consulte o frete para seu CEP.
- **CTA na ficha:** Consultar disponibilidade e entrega no WhatsApp. A mensagem leva modelo, variação e quantidade. A opção de adicionar ao carrinho continua servindo ao fluxo de orçamento.

Cada categoria responde a uma necessidade de compra, tem texto próprio e leva às fichas dos móveis. As consultas por bairro foram reunidas em `/loja`. Crie conteúdo para móveis planejados somente se a loja confirmar esse serviço e puder mostrar portfólio, processo e condições. Use “pronta entrega” para os produtos cuja disponibilidade e prazo a equipe puder confirmar.

## Nome, endereço e telefone

| Campo | Valor do catálogo |
| --- | --- |
| Nome | São Francisco Móveis |
| Endereço | Rua Francisco Gomes, 283, Caixa d’Água, Olinda, PE, 53210-230 |
| WhatsApp comercial atual | +55 81 8740-1810 |
| Cobertura de entrega | Toda a Região Metropolitana do Recife |

O rodapé, a página `/loja` e os dados estruturados usam o mesmo nome, endereço e WhatsApp salvo em **Configurações da loja** no painel. Confirme nome público, telefone principal, horário e link oficial no Google Perfil da Empresa antes do lançamento. Alguns diretórios mostram telefones diferentes. O perfil verificado e os dados confirmados pela loja são a referência para conciliar essas divergências. [Google Perfil da Empresa](https://support.google.com/business/answer/7091?hl=pt-BR)

### Horário físico

O horário é opcional e aparece na página da loja e no JSON-LD quando a variável `STORE_OPENING_HOURS` contém dias e intervalos válidos. Exemplo de formato, com valores fictícios.

```dotenv
STORE_OPENING_HOURS='{"segunda":"09:00-18:00","terca":"09:00-18:00","quarta":"09:00-18:00","quinta":"09:00-18:00","sexta":"09:00-18:00","sabado":"09:00-13:00"}'
```

Use as chaves `segunda`, `terca`, `quarta`, `quinta`, `sexta`, `sabado` e `domingo`. Cadastre apenas os dias abertos. Sem horário confirmado, a página orienta a consultar a loja e o schema omite o campo.

## Dados estruturados

- **Home e /loja.** A função `storeSchema` em [src/lib/seo.ts](../src/lib/seo.ts) emite `FurnitureStore`, que já é um subtipo de `LocalBusiness`. As duas páginas apontam para a mesma entidade, com endereço, telefone, mapa, área atendida e link de atendimento por WhatsApp.
- **Ficha do produto.** `productSchema` gera `Product` e um `Offer` da opção principal da URL canônica, com preço à vista exibido, `BRL`, foto real quando disponível e disponibilidade do painel. Disponível vira `InStock`, sob encomenda vira `BackOrder` e indisponível vira `OutOfStock`. Variações alternativas em `?sku=` mantêm o canonical da ficha e o link compartilhável. O preço mostrado ao comprador segue a variação selecionada.
- **Trilha de navegação.** As fichas e categorias usam `BreadcrumbList` alinhado aos links visíveis. O [componente JsonLd](../src/components/JsonLd.tsx) inclui o script no HTML renderizado, conforme a convenção do Next.js. O Google aceita JSON-LD no HTML da página. [Next.js e JSON-LD](https://nextjs.org/docs/app/guides/json-ld) · [LocalBusiness](https://developers.google.com/search/docs/appearance/structured-data/local-business) · [Resultados de produto](https://developers.google.com/search/docs/appearance/structured-data/product-snippet)
- **Perguntas frequentes.** O FAQ em `/loja` responde sobre entrega, retirada, montagem, pagamento e disponibilidade. O Google encerrou os resultados ricos de FAQ em maio de 2026. [Atualizações da Pesquisa Google](https://developers.google.com/search/updates#may-2026)

## Rastreamento e sitemap

- `/robots.txt` em produção permite as URLs principais, os recursos do Next.js e as fotos em `/api/media/file/`. Bloqueia painel, APIs internas, integração e filtros do catálogo identificados pelo parâmetro. UTMs sem filtro não entram no bloqueio.
- O catálogo filtrado emite `noindex` e canonical para `/catalogo`, além da regra de rastreamento em produção. Um robô impedido pelo robots.txt não lê o `noindex`. Se uma URL filtrada já aparecer indexada, libere temporariamente seu rastreamento para o Google ler a diretiva, depois reavalie o bloqueio da família de filtros. [Navegação facetada](https://developers.google.com/search/blog/2024/12/crawling-december-faceted-nav) · [Diretivas robots](https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag)
- O carrinho e os orçamentos compartilháveis usam `noindex`. O link com fotos continua acessível a quem o recebe e aos serviços de prévia. Nenhum desses endereços entra no sitemap.
- `/sitemap.xml` lista Home, catálogo, loja, categorias com produtos publicados e URLs canônicas dos móveis. Inclui as URLs de fotos do produto e fica vazio no modo demonstração. Os itens ilustrativos ficam fora do catálogo quando `DEMO_MODE=false`. [Sitemaps no Google](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview)

## Fotos do catálogo

1. Cadastre fotos próprias ou autorizadas do móvel real, incluindo imagem principal, detalhes e variações quando houver diferença visível.
2. Exporte fotos em **WebP** com compressão ajustada e confira a nitidez de tecido, madeira e acabamento no celular. Preserve um original de qualidade. Use algo em torno de 1.200–1.600 px no lado maior para a foto principal como ponto de partida e ajuste conforme o enquadramento e o peso.
3. Nomeie a foto **antes** do upload com palavras descritivas e hífens. Exemplos `sofa-retratil-linho-cinza-250cm.webp` e `mesa-de-jantar-madeira-6-lugares.webp`. Evite renomear em massa os arquivos já publicados, pois os orçamentos guardam referências às fotos.
4. Descreva o que a imagem mostra. Exemplo `Sofá retrátil de 2,50 m em linho cinza, vista frontal`. Use localização quando ela for visível ou fizer parte do contexto real da foto, como `Exposição de sofás na loja São Francisco Móveis, em Olinda`. O texto da ficha e do catálogo já contextualiza Recife e Olinda.
5. A vitrine e a galeria usam imagens responsivas com `next/image`. Miniaturas e imagens fora da primeira tela podem carregar sob demanda. A imagem principal da ficha recebe prioridade. Mantenha as URLs das fotos públicas e rastreáveis para sitemap, prévias e Google Imagens. [Google Imagens](https://developers.google.com/search/docs/appearance/google-images/)

## Publicação e acompanhamento

1. Confirme catálogo real, domínio público definitivo, NAP, horários e condições de frete e montagem. Configure `SITE_URL=https://dominio-da-loja` e `DEMO_MODE=false` conforme o [guia da VPS](VPS.md).
2. Verifique Home, uma categoria com produtos, uma ficha e `/loja` por HTTPS. Abra `robots.txt` e `sitemap.xml`, confira os canonicals e valide as páginas de loja e produto no [Rich Results Test](https://search.google.com/test/rich-results).
3. Verifique o domínio no [Search Console](https://search.google.com/search-console/), envie o sitemap e use a Inspeção de URL para as páginas prioritárias. Cadastre o mesmo domínio no perfil da empresa e confira as mudanças de indexação e desempenho por consulta ao longo das semanas. O envio facilita a descoberta, e a classificação local depende, entre outros fatores, de relevância, distância e notoriedade. [Recrawl e prazos](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) · [Ranking local](https://support.google.com/business/answer/7091?hl=pt-BR)

A propriedade `https://sofranciscomoveis.com.br/` é verificada pelo arquivo `public/google17d184d4eae3e6f0.html`. Mantenha-o publicado, porque o Google volta a conferir esse endereço.

Para uma propriedade de **prefixo de URL**, a verificação por tag HTML pode ser configurada com `GOOGLE_SITE_VERIFICATION`. Informe apenas o valor de `content` da tag fornecida pelo Google e mantenha-o na configuração após verificar. Uma propriedade de **domínio** usa verificação via DNS. [Verificar propriedade](https://support.google.com/webmasters/answer/9008080?hl=pt-BR)
