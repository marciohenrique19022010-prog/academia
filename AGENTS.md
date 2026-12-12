# App Evolution (academia)

## Projeto
PWA mobile-first da academia Evolution, com três perfis: aluno, personal e administrador. Depois será empacotado como app Android e iOS (Capacitor), então evite recursos que só funcionam no navegador de computador.

## Stack
React + Vite (JavaScript), React Router, Supabase (Postgres, Auth, Storage), vite-plugin-pwa. Hospedagem na Cloudflare (arquivos estáticos, configuração em wrangler.jsonc). Não adicione bibliotecas sem necessidade.

## Regras
- Todo texto da interface em português do Brasil.
- Mobile first (largura de 360 a 430 px). Botões com no mínimo 44 px de altura.
- Nunca coloque chaves secretas no código do site. Só VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY, em .env.local (que não vai para o GitHub). A service role key nunca entra no site.
- Toda tabela do Supabase tem RLS ativado. Aluno acessa só os próprios dados.
- Faça uma funcionalidade por vez, sem mexer em arquivos não relacionados.
- Valores sempre em reais (R$ 1.234,56). Datas no formato dd/mm/aaaa.
- Colunas de data no banco são do tipo date (sem fuso) e "hoje" é calculado no fuso America/Sao_Paulo.
- Organização: componentes em src/components, páginas em src/pages, acesso a dados em src/lib.
- Depois de cada mudança, rode npm run build e corrija os erros. No final, liste os arquivos alterados.

## Visual
Preto e branco. Fundo #101114, cartões #181A1E, bordas #26282C, texto #F2F2F2, texto secundário #9A9CA1. Sem cor de destaque: verde (#3DDC84) e vermelho (#FF5A5F) só para status (em dia, atrasado). Cantos arredondados: 16 px nos cartões, 12 px nos campos, botões em formato de pílula. Títulos em caixa alta e peso 800 (Montserrat), texto em Inter. Cores em variáveis CSS (src/styles/tokens.css). Modo escuro é o padrão.
