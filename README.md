# Vale Cada Real

Vitrine minimalista para links de afiliado do Mercado Livre, com banner, busca, categorias, cards e links de oferta.

## Rodar

```bash
npm install
npm run dev
```

Build de produção: `npm run build`. Framework: Vite (JavaScript puro). Deploy: importe o repositório na Vercel, preset Vite, sem variáveis de ambiente.

## Produtos

O catálogo público vem de `public/products.json`. Inicialmente a lista está vazia para não anunciar produtos sem autorização ou preços fictícios.

Acesse `/admin.html` para preencher os produtos e baixar o arquivo `products.json`. O editor carrega a lista pública atual automaticamente. Substitua o arquivo em `public/products.json` no GitHub e faça deploy para publicar alterações.

**Importante:** este editor é apenas local; ele **não tem login nem salva automaticamente no servidor**. O endereço /admin.html é público e não serve para armazenar informação privada. Para cadastro direto e protegido sem atualizar código, a próxima etapa será Supabase Auth + banco de dados com RLS.

Cada item usa os campos: `code`, `name`, `price` (opcional), `category`, `image`, `url` (link afiliado) e `active`.

Use somente imagens e vídeos que você tenha direito de divulgar. Verifique as regras de tráfego e links de afiliado do Mercado Livre e Kwai. Preços podem mudar.
