# Briefing — Site "Noite de Board Games"

> Cole este arquivo no Claude Code (ou salve como `BRIEFING.md` na raiz do repo e peça: "implemente conforme o BRIEFING.md").

## 1. Contexto

Site para a noite de board games do aniversário do Eric. Os jogos são emprestados por amigos e vários convidados não conhecem as regras. O site precisa ajudar o convidado a:

1. **Escolher** um jogo que caiba no grupo (nº de pessoas, tempo, dificuldade)
2. **Aprender** o jogo (vídeo + manual)
3. **Tirar dúvidas** durante a partida (link para um notebook do NotebookLM por jogo)

Uso real: **celular, na mesa, pouca luz, Wi-Fi possivelmente ruim.** Toda decisão de UI parte disso.

## 2. Escopo

**Dentro:**
- Site estático no GitHub Pages
- Lista de jogos lida de uma **planilha do Google Sheets publicada como CSV** (é o "painel" de admin)
- Filtro por jogadores / tempo / complexidade
- Card por jogo com links para vídeo, manual PDF e NotebookLM
- Âncora por jogo (`/#catan`) para os QR codes das caixas
- Página para imprimir os QR codes
- Fallback offline com `jogos.json`

**Fora (não implementar):**
- Backend, banco de dados, login, painel de admin próprio
- Embed do NotebookLM (ele não oferece embed nem API)
- Embed de vídeo do YouTube (só link, para não pesar a página)
- Framework/build step (nada de React, Vite, npm no runtime)

## 3. Stack

- HTML + CSS + JavaScript **vanilla**, sem build
- [PapaParse](https://www.papaparse.com/) via CDN (jsDelivr) para ler o CSV; não fazer `split(',')` na mão, porque nomes e URLs podem conter vírgulas e aspas
- Lib de QR code via CDN (ex.: `qrcode` no jsDelivr) só na página de impressão
- Node só para o script opcional de backup (`scripts/`), nunca no site

## 4. Estrutura de pastas

```
/
├── index.html          # página principal
├── qrcodes.html        # página de impressão dos QR codes
├── css/
│   └── style.css
├── js/
│   ├── config.js       # URL do CSV publicado + constantes
│   ├── data.js         # fetch, parse, validação, fallback
│   ├── filters.js      # lógica do filtro
│   └── render.js       # cards e estados da UI
├── data/
│   └── jogos.json      # backup offline (gerado pelo script)
├── img/                # capas opcionais (se não usar URL externa)
├── scripts/
│   └── atualizar-backup.mjs
└── README.md           # como editar a planilha e fazer deploy
```

## 5. Schema da planilha (aba `jogos`)

Primeira linha = cabeçalho exatamente com estes nomes:

| Coluna | Tipo | Obrigatório | Exemplo | Observação |
|---|---|---|---|---|
| `nome` | texto | ✅ | `Catan` | Nome exibido |
| `slug` | texto | — | `catan` | Se vazio, gerar do `nome` (minúsculas, sem acento, espaços → `-`) |
| `jogadores_min` | inteiro | ✅ | `3` | |
| `jogadores_max` | inteiro | ✅ | `4` | |
| `duracao_min` | inteiro | ✅ | `60` | Minutos, estimativa por partida |
| `complexidade` | `facil` / `medio` / `dificil` | ✅ | `medio` | Exibir como 🟢 / 🟡 / 🔴 |
| `descricao` | texto curto | — | `Negocie recursos e construa estradas.` | Máx. ~120 caracteres |
| `video` | URL | — | `https://youtube.com/...` | Vídeo "como jogar" em PT-BR |
| `manual_pdf` | URL | — | link do PDF da editora | Edição brasileira |
| `notebooklm` | URL | — | link público do notebook | |
| `dono` | texto | — | `Fulano` | Quem emprestou / quem explica |
| `imagem` | URL | — | capa do jogo | Se vazio, card sem imagem (com placeholder de cor) |
| `disponivel` | `sim` / `nao` | ✅ | `sim` | `nao` = esconder (jogo ainda não confirmado) |

**Publicação:** Arquivo → Compartilhar → Publicar na Web → aba `jogos` → formato CSV. A URL gerada vai em `js/config.js`.

## 6. Fluxo de dados (`data.js`)

1. Tentar `fetch` do CSV publicado, com **timeout de 5s** (AbortController)
2. Se OK → parse com PapaParse (`header: true`, `skipEmptyLines: true`) → validar → salvar cópia em `localStorage` (envolver em try/catch)
3. Se falhar → tentar `localStorage` → se não houver, carregar `data/jogos.json`
4. Exibir discretamente a origem dos dados quando não vier da planilha: "Mostrando dados salvos — pode estar desatualizado"

**Validação por linha:**
- Linha sem `nome`, `jogadores_min`, `jogadores_max` ou `duracao_min` válidos → descartar e logar `console.warn` com o número da linha
- `complexidade` fora dos 3 valores → tratar como `medio`
- `disponivel` diferente de `sim` (case-insensitive, aceitar `s`/`yes`) → esconder
- URLs vazias → o botão correspondente **não aparece** (não renderizar botão quebrado)
- Slugs duplicados → sufixar `-2`, `-3`

**Cache:** o CSV publicado do Google demora alguns minutos para refletir edições. Documentar isso no README; não tentar burlar.

## 7. Interface

### Princípios
- **Mobile-first**, layout de 1 coluna no celular, grid em telas maiores
- **Tema escuro por padrão** (ambiente com pouca luz), respeitando `prefers-color-scheme` se o usuário estiver no claro
- Fonte base ≥ 17px, alvos de toque ≥ 44px
- Sem animações pesadas; a página tem que abrir rápido em 4G ruim

### Topo
- Título (ex.: "Noite de Board Games 🎲") + subtítulo curto
- **Filtro** (sempre visível ou recolhível em barra fixa):
  - **Somos quantos?** stepper − / + (padrão: vazio = qualquer). Filtra `jogadores_min ≤ n ≤ jogadores_max`
  - **Tempo disponível:** chips `≤30 min` · `≤60 min` · `Qualquer`
  - **Complexidade:** chips 🟢 🟡 🔴 (multi-seleção)
  - Botão "Limpar filtros"
- Contador: "5 jogos servem para vocês"

### Card do jogo
- Imagem (lazy-load), nome, 👥 `3–4` · ⏱ `60 min` · 🟡 Médio
- Descrição curta
- "Explicado por: Fulano" (se houver `dono`)
- Botões grandes:
  - ▶️ **Como jogar** (vídeo) → abre em nova aba
  - 📖 **Manual** → abre PDF em nova aba
  - 💬 **Tirar dúvida** → NotebookLM em nova aba, com nota pequena: "precisa estar logado numa conta Google"
- Cada card tem `id="{slug}"`

### Âncoras / QR
- Ao abrir com `#slug`: rolar até o card, destacar por ~2s e **ignorar filtros ativos** para esse card (o jogo sempre tem que aparecer quando veio do QR da caixa)
- Se o slug não existir, mostrar a lista normalmente com aviso discreto

### Estados
- Carregando: skeleton de cards
- Nenhum jogo com os filtros: "Nenhum jogo para esse grupo — tente aumentar o tempo ou limpar os filtros"
- Erro total (sem planilha, sem cache, sem JSON): mensagem amigável, sem stack trace

## 8. Página `qrcodes.html`

- Lê os mesmos dados (reusar `data.js`)
- Gera uma grade de etiquetas para impressão: QR code (URL `https://<user>.github.io/<repo>/#slug`) + nome do jogo
- Inclui um QR "geral" para a home (para colocar na entrada / convite)
- CSS de impressão (`@media print`): esconder tudo que não for etiqueta, tamanho de etiqueta ~5×5 cm, sem cortar entre páginas (`break-inside: avoid`)
- A URL base do site fica em `config.js` (não hardcodar em vários lugares)

## 9. Script de backup (`scripts/atualizar-backup.mjs`)

- `node scripts/atualizar-backup.mjs`
- Baixa o CSV publicado, aplica **a mesma validação** do site e grava `data/jogos.json`
- Rodar na véspera da festa e commitar
- Opcional (não obrigatório): GitHub Action manual (`workflow_dispatch`) que roda o script e commita

## 10. Deploy

1. Repositório **público** (exigência do Pages no GitHub Free) — nada sensível no repo
2. Settings → Pages → Deploy from branch → `main` / root
3. Atualizar `SITE_URL` em `config.js` com a URL final
4. Testar no celular via 4G (não só no Wi-Fi de casa)

## 11. README (para o Eric)

Deve explicar, em português e sem jargão:
- Como adicionar/editar/remover um jogo na planilha (e que demora alguns minutos para aparecer)
- Como esconder um jogo sem apagar a linha (`disponivel = nao`)
- Como atualizar o backup offline
- Como imprimir os QR codes

## 12. Critérios de aceite

- [ ] Adicionar uma linha na planilha faz o jogo aparecer no site (após o cache do Google) sem mexer em código
- [ ] Linha com dado faltando/errado não quebra a página
- [ ] Filtro de jogadores, tempo e complexidade funcionam combinados
- [ ] `/#slug` rola até o card certo mesmo com filtros ativos
- [ ] Botões de links vazios não aparecem
- [ ] Jogo com `disponivel = nao` não aparece no site nem na `qrcodes.html`
- [ ] Com a rede desligada (DevTools → Offline) após uma visita, o site ainda mostra os jogos
- [ ] Primeira visita com planilha fora do ar → carrega `jogos.json`
- [ ] Lighthouse mobile: Performance e Acessibilidade ≥ 90
- [ ] `qrcodes.html` imprime etiquetas legíveis e o QR lido pelo celular abre o card certo

## 13. Ordem sugerida de implementação

1. Estrutura + `config.js` + `data.js` lendo um CSV de exemplo local (`data/exemplo.csv` com 3 jogos fictícios)
2. Render dos cards + estados
3. Filtros
4. Âncoras
5. Fallback offline + script de backup
6. `qrcodes.html`
7. README + deploy

Peça confirmação antes de passar da etapa 2 para a 3, mostrando o resultado no celular (ou em viewport mobile).
