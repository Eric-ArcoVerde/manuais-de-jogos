# Contexto do projeto — Noite de Board Games

O Claude Code lê este arquivo sozinho ao abrir uma sessão nesta pasta. Ele guarda o que foi decidido e feito, para continuar o trabalho em outro computador ou sessão. As especificações originais estão no `BRIEFING.md`. O uso do dia a dia está no `README.md`.

> Repositório **público**: não escreva aqui telefones, e-mails, endereços nem links de edição da planilha.

## Como trabalhar com o Eric

- Fale **português do Brasil**.
- O Eric está aprendendo a usar **subagentes**. Ao delegar, diga qual tipo de agente usou e por quê. Ex.: "um `pesquisador-jogos` por lote de ~11 jogos, em paralelo".
- Commit e push **só quando ele pedir**. As mensagens de commit são em português.
- Peça confirmação antes de **compartilhar** qualquer coisa publicamente (ex.: notebooks).
- Verificação "Confirme que é humano" (Cloudflare, ex.: Ludopedia): **peça para o Eric marcar**. Nunca resolva sozinho.
- Ele navega com o **Claude in Chrome** já logado na conta Google dele, que é a dona da planilha e dos notebooks.

## O que é

Site estático (HTML/CSS/JS vanilla, sem build) para a noite de board games do aniversário do Eric. Ele é usado no celular, na mesa, pelos convidados: filtram os jogos, abrem o vídeo e o manual e tiram dúvidas no notebook do jogo. Cada caixa tem um QR code que abre o card do jogo.

- **Site:** https://eric-arcoverde.github.io/manuais-de-jogos/
- **QR codes para imprimir (em 100%):** https://eric-arcoverde.github.io/manuais-de-jogos/qrcodes.html
- **Repositório:** github.com/Eric-ArcoVerde/manuais-de-jogos. O GitHub Pages publica a branch `main`, raiz. O `gh` CLI está logado como Eric-ArcoVerde.

## Como os dados fluem

1. A **planilha** "Noite de Jogos 2026", no Google Drive do Eric, aba `jogos`, é o painel de administração.
   - Ela é publicada como CSV. A URL `pub?...output=csv` está em `js/config.js` → `CSV_URL`.
   - O Google demora **~5 min** para refletir uma edição no CSV publicado.
2. O site lê o CSV com PapaParse e tem 5 s de limite. Se falhar, usa o `localStorage` e depois `data/jogos.json` (o backup).
3. Para atualizar o backup:
   - `npm run backup`, ou a action **Atualizar backup** no GitHub;
   - depois, commit de `data/jogos.json`.
   - O script **recusa** gerar backup se nenhum jogo estiver marcado.
4. Colunas da planilha, nesta ordem (as letras importam para editar pelo navegador):
   - A `nome` · B `slug` · C `jogadores_min` · D `jogadores_max` · E `duracao_min`
   - F `complexidade` (facil/medio/dificil) · G `descricao` (até ~120 caracteres)
   - H `video` (PT) · I `manual_pdf` (PT) · J `notebooklm` · K `dono` · L `imagem`
   - M `disponivel` (caixa de seleção; o site aceita TRUE/VERDADEIRO/sim)
   - Extras que o site ignora: N `manual_pdf_en` · O `video_titulo` · P `ludopedia` · Q `notas`
   - O `slug` é **fixo**: é o endereço `#slug` do QR impresso. Não mude depois de imprimir.
   - Linhas que só têm a caixa de seleção são ignoradas sem aviso.

## Editar a planilha pelo navegador (Claude in Chrome)

O conector do Google Drive só lê. Para escrever, use o Chrome logado do Eric, com a planilha aberta no modo de edição:

- **Ordem atual das linhas:** pela mesma origem, rode
  `fetch('/spreadsheets/d/<id>/gviz/tq?tqx=out:csv&gid=0&t='+Date.now())`.
  Ele devolve o CSV **ao vivo**, sem os 5 min de atraso. O `<id>` é o da URL `/d/<id>/edit` da planilha aberta.
- **Ir para uma célula:** clique na **Caixa de nome**, que você acha com `find` "Caixa de nome", digite `J12` e Enter. Depois digite o valor e Enter.
- **Caixa de seleção (coluna M):** use a **barra de espaço** para alternar. Não digite TRUE: a planilha está em português e o texto vira inválido.
- **Depois de escrever:** leia o CSV de novo e confira linha por linha.

## Fluxos prontos (skills e agentes em `.claude/`)

- **Adicionar jogos:** skill `adicionar-jogos` + agente `pesquisador-jogos` (sonnet) + `scripts/montar-planilha.mjs pesquisa/<lote> [--disponiveis]`. Os lotes ficam em `pesquisa/<AAAA-MM-nome>/`.
  - Os dados da Ludopedia vêm de um `fetch` feito **de dentro** de ludopedia.com.br, pelo navegador. A Ludopedia bloqueia curl.
  - Manuais em PT: tente primeiro o boardgamesbot.
    - Lista: `https://www.boardgamesbot.com/sitemap-manuals.xml`.
    - O PDF direto é `.../games-library/<slug>/manual_pt_br.pdf?raw=1`. Confira os bytes `%PDF`.
  - Outras fontes de manuais PT: jogosfantasticos.com.br e tablegames.com.br. A tablegames só mostra os PDFs nas páginas `/jogo/<slug>/` do sitemap.
  - Jogo que já está na planilha não vira linha nova: só acrescente o dono, ex.: "Gustavo e Tadeu".
- **Notebooks de dúvidas:** skill `criar-notebooks`.
  - O NotebookLM agora se chama **Gemini Notebook** (`notebook.google.com/notebook/<id>`).
  - Um notebook por jogo, com o vídeo e o manual como fontes. Use o botão **Sites**, que aceita URL de YouTube e de PDF.
  - Compartilhe como "Qualquer pessoa com o link" e **sem "Permitir cópias"**. Nunca "Público".
  - Quem abre precisa estar logado numa conta Google.

## Regras de dados combinadas

- O `dono` vem da coleção da Ludopedia:
  - gustavohperez77 → "Gustavo"
  - biazottoj → "João Biazotto"
  - jogos avulsos → "Eric", "Tadeu"
- Expansões entram como linhas próprias.
- Jogos novos entram desmarcados, a menos que o Eric diga que vão à festa.
- Vídeo e manual na planilha precisam ser **em português**. O que só existe em inglês vai para `manual_pdf_en`/`notas`, e pode ser fonte do notebook (ele responde em PT).

## Estado em 2026-12-21

- **Planilha:** 73 jogos no total, 23 marcados para a festa. Os 23 têm notebook compartilhado.
  - O Eric passou as listas finais de Gustavo, João, Tadeu e Eric em 21/12.
  - Os notebooks antigos de Tacta, Taco Gato e Munchkin existem, mas esses jogos foram desmarcados.
- **Backup:** `data/jogos.json` publicado com os 23, no commit 2d51cc4.
- **Service worker:** `sw.js`, `VERSAO = 'v1'`.
  - O HTML/JS/CSS e o `jogos.json` usam rede primeiro, então o backup novo não exige mudar a versão.
  - Aumente `VERSAO` quando mudar arquivos que precisam ser baixados de novo por todos.

## Pendências

- [ ] O Eric testar o site no celular pelo 4G.
- [ ] Imprimir os QR codes em 100% e testar a leitura com a câmera.
- [ ] Lighthouse mobile ≥ 90 em desempenho e acessibilidade (critério do BRIEFING; ainda não rodado).
- [ ] Atualizar o backup de novo se a planilha mudar antes da festa.
- [ ] Opcional:
  - trocar o manual do Exploding Kittens pelo oficial: `https://dumekj556jp75.cloudfront.net/exploding-kittens/Portuguese-Brazil.pdf`;
  - corrigir a descrição do Nem a Pato! (é de adivinhar números e apostar);
  - pôr aviso de idioma no SETI e no Happy Little Dinosaurs (cópias em inglês, dependentes de idioma);
  - pré-cachear `qrcodes.html` no service worker.

## Testar localmente

`python scripts/servidor-local.py 8081`, ou `preview_start` com o nome "site" de `.claude/launch.json`. Para ver todos os jogos sem mexer na planilha, crie `data/teste-local.csv` (está no .gitignore) e aponte `CSV_URL` para ele **sem commitar**.
