---
name: adicionar-jogos
description: Adiciona novos jogos à planilha do site da Noite de Board Games a partir de coleções ou páginas da Ludopedia (ou de uma lista de nomes) — coleta jogadores/tempo/complexidade/capa, dispara subagentes pesquisador-jogos em paralelo para vídeo, manual e descrição, e gera um CSV para importar. Use quando o usuário pedir para incluir, pesquisar ou cadastrar jogos.
---

# Adicionar jogos à planilha

Resultado: `pesquisa/<AAAA-MM-nome-do-lote>/planilha.csv`, pronto para importar na aba `jogos` da planilha (a planilha é o painel do site; ver `BRIEFING.md` §5).

## 1. Combinar as regras com o usuário (antes de pesquisar)

Pergunte (AskUserQuestion), a não ser que ele já tenha dito:
- Os novos jogos entram escondidos (`disponivel` = FALSE, caixa de seleção desmarcada na planilha); ele marca os que forem à festa. Se ele disser que os jogos já vão à festa, use `--disponiveis` no passo 4 (TRUE). O site aceita TRUE/VERDADEIRO/sim como disponível.
- Jogo que já está na planilha (mesmo slug da Ludopedia) não vira linha nova: só acrescente o novo dono na linha existente (ex.: "Gustavo e Tadeu") e marque `disponivel` se for à festa. Slug repetido quebra o QR.
- Se a Ludopedia tiver mais de uma edição (1ª/2ª), escolha a publicada no Brasil e avise o usuário qual usou.
- Expansões entram como linhas próprias? (padrão da 1ª leva: sim)
- Nome a usar em `dono` para cada usuário da Ludopedia (ex.: gustavohperez77 → "Gustavo", biazottoj → "João Biazotto").

Remova da lista os jogos que **já estão** na planilha/`data/jogos.json` (compare pelo slug do nome). Jogo repetido entre coleções vira uma linha só, com donos juntos ("Gustavo e João Biazotto").

## 2. Coletar dados da Ludopedia (navegador)

A Ludopedia bloqueia `curl`/WebFetch (Cloudflare 403). Use o navegador (Claude in Chrome; se não estiver conectado, o navegador embutido). Se aparecer "Confirme que é humano", **peça ao usuário** para marcar a verificação — nunca a resolva você.

- Coleção: `https://ludopedia.com.br/colecao?usuario=<usuario>` — links `a[href*="/jogo/"]` (ignore os que terminam em `/regras`); o slug é o trecho depois de `/jogo/`.
- Dados de cada jogo: busque `/jogo/<slug>` com `fetch` **de dentro da página da Ludopedia** (mesma origem), ~1 s entre pedidos, e leia os blocos `.ludo-fh-dado[data-tp=X]` do HTML: `J` jogadores ("2 a 5 jogadores"), `D` duração ("20 min duração Comunidade: 45 min · 17 votos"), `I` idade, `C` complexidade ("1,7Leve-médio"). Capa: `meta[property="og:image"]` (troque `_t.jpg` por `_m.jpg`). Expansão: texto "Expansão de ".
- **Navegar a aba apaga variáveis `window.*`**: monte a lista e rode o laço no mesmo script, guardando em `window.__ludo`, e leia o resultado em chamadas seguintes (o laço passa do limite de 45 s da ferramenta; acompanhe com uma chamada que espera e devolve o progresso).
- Regras: duração = da comunidade se ≥5 votos, senão a da editora. Complexidade vem do peso (o script converte).

Grave `pesquisa/<lote>/ludopedia.json`:

```json
{ "jogos": [["scout", "Scout", "Gustavo", 2, 5, 45, 1.7, 0, "2019", 32897]] }
```
(colunas: ludopedia, nome, dono, jogadores_min, jogadores_max, duracao_min, peso|null, expansao 0/1, ano|null, capa_id)

## 3. Pesquisar com subagentes em paralelo

Divida em lotes de ~11 jogos e dispare **todos na mesma mensagem** o subagente `pesquisador-jogos` (`.claude/agents/pesquisador-jogos.md`, modelo sonnet), um por lote, cada um com:
- a lista `slug | nome em português (+ nome original/editora se ajudar) | ano | peso` (peso `?` quando nulo; para expansões sem números, peça jogadores/duração);
- o arquivo de saída `pesquisa/<lote>/pesquisa-N.json`.

Se o tipo `pesquisador-jogos` ainda não estiver disponível na sessão (arquivo criado na própria sessão), use `general-purpose` com `model: sonnet` e mande ler esse arquivo como instrução.

## 4. Montar o CSV e revisar

```
node scripts/montar-planilha.mjs pesquisa/<lote>            # entram escondidos (FALSE)
node scripts/montar-planilha.mjs pesquisa/<lote> --disponiveis   # entram visíveis (TRUE)
```

Antes ou depois dos agentes, cruze os slugs com `https://www.boardgamesbot.com/sitemap-manuals.xml` (entradas `assets/games-library/<slug>/manual_pt_br.pdf`; use o link com `?raw=1`, que é o PDF direto; confira `%PDF` no início). Na 1ª leva isso achou 25 manuais PT que os agentes não tinham achado.

Ele usa a mesma validação do site, gera slugs explícitos (QR estáveis), marca `disponivel = FALSE` (ou TRUE com `--disponiveis`) e acrescenta colunas extras de revisão (`manual_pdf_en`, `video_titulo`, `ludopedia`, `notas`) que o site ignora. Leia os avisos; confira por amostragem alguns links de vídeo/manual. Diga ao usuário quantos ficaram sem vídeo/manual.

## 5. Importar na planilha (o usuário faz)

A conta conectada ao Drive pode não ter permissão de edição; nesse caso o usuário importa:
- Planilha vazia: Arquivo → Importar → Upload → `planilha.csv` → **Substituir a página atual**; renomeie a aba para `jogos` se preciso.
- Planilha já com jogos: **Anexar à página atual** e depois apague a linha de cabeçalho repetida que entra no meio.
- A coluna `disponivel` é caixa de seleção: depois de importar, selecione as células novas dessa coluna e use Inserir → Caixa de seleção (FALSE vira caixa desmarcada, TRUE marcada).
- Depois: rodar `npm run backup` e commitar `data/jogos.json`.
