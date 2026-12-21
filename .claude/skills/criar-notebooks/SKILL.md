---
name: criar-notebooks
description: Cria um notebook por jogo no Gemini Notebook (antigo NotebookLM) com o vídeo e o manual como fontes, compartilha por link e preenche a coluna notebooklm da planilha. Use quando o usuário pedir para criar, refazer ou completar os NotebookLM / notebooks dos jogos.
---

# Criar notebooks dos jogos

Tudo pelo **Claude in Chrome**, na conta Google do usuário, que já está logada. O NotebookLM agora se chama **Gemini Notebook**: `notebooklm.google.com` redireciona para `notebook.google.com`. Os links ficam como `https://notebook.google.com/notebook/<id>`.

## 0. Antes de começar

- Liste os jogos a fazer a partir da planilha publicada (`CSV_URL` em `js/config.js`): por padrão os **marcados** (`disponivel` TRUE) com `notebooklm` vazio.
- Jogo sem vídeo **e** sem manual fica de fora; avise o usuário.
- Pegue o `video` e o `manual_pdf` de cada jogo. Se o manual for uma pasta (OneDrive/Drive) e não um PDF, use só o vídeo e avise.
- Vá anotando `slug<TAB>id` num arquivo do scratchpad à medida que cria. O id vem da URL da aba.

## 1. Criar cada notebook (coordenadas na tela de 1366×633)

1. Abra `https://notebook.google.com/` e clique em **Novo notebook**. Já dentro de um notebook, use **Criar notebook** no topo (≈905,30).
2. Clique em **+ Fontes** (≈100,142), depois em **Sites** (≈663,312), que aceita URL de site **e** de YouTube.
3. Clique no campo (≈683,237) e digite o vídeo e o PDF **separados por espaço**. Clique em **Inserir** (≈930,537).
4. Espere ~18 s. O `wait` aceita no máximo 10 s, então use dois.
5. Para renomear: clique no título (≈152,30), `ctrl+a`, digite `<Nome> — Regras` e Enter.
6. Tire um screenshot e confira:
   - as fontes estão sem ícone vermelho;
   - o resumo fala do jogo certo.
   - Se uma fonte falhou (ícone vermelho), há duas saídas:
     - adicione outra (ex.: o manual oficial que esteja nas `notas` da pesquisa);
     - ou remova a fonte com o menu **Mais** → **Remover fonte**.

Visto na 1ª leva (dez/2026): o PDF do boardgamesbot do Exploding Kittens falhou e o manual oficial da editora funcionou.

## 2. Compartilhar (pergunte antes!)

Antes, **peça confirmação ao usuário**. Explique três coisas:
- "qualquer pessoa com o link" pode ver;
- a tela mostra o nome dele como dono;
- quem abrir precisa entrar numa conta Google.

Para cada notebook:
1. Clique em **Compartilhar** (≈1047,32), depois no seletor **Restrito** (≈560,415) e em **Qualquer pessoa com o link** (≈550,505). Não use **Público**, que deixa o notebook encontrável por qualquer um.
2. A opção **Permitir cópias** vem marcada: desmarque (≈952,420).
3. Confira por JS e só então salve:
   ```js
   const cbs=[...document.querySelectorAll('input[type=checkbox]')]; const copia=cbs[cbs.length-1];
   const link=/Qualquer pessoa com o\s*link/.test(document.body.innerText);
   if(link && !copia.checked) [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Salvar').click();
   ```
4. No fim, reabra cada notebook e confirme que o texto **Compartilhado** aparece ao lado do título.

## 3. Pôr os links na planilha

A planilha é a "Noite de Jogos 2026", no Google Drive do Eric. Abra-a pelo Drive no Chrome dele (o link de edição não fica no repositório, que é público). O `CLAUDE.md` explica como editar células pelo navegador. Siga três passos:

1. **Ordem atual das linhas.** Busque pela mesma origem, com o login do usuário:
   `fetch('/spreadsheets/d/<id>/gviz/tq?tqx=out:csv&gid=0')`.
   Ache a linha de cada slug (coluna B). A coluna `notebooklm` é a **J**.
   Confirme que a célula está vazia antes de escrever.
2. **Escrever cada link.** Clique na caixa de nome (ache com `find` "Caixa de nome"; o clique por coordenada falha logo depois de a página carregar), digite `J<linha>` e Enter. Depois digite o link e Enter. Teste em uma célula antes de fazer todas.
3. **Conferir.** Leia o CSV de novo (com `&t=Date.now()`) e confirme que cada link ficou na linha do slug certo.

O site mostra o botão **💬 Tirar dúvida** quando `notebooklm` está preenchido. A planilha publicada leva ~5 min para refletir a mudança.
