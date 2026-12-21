# Noite de Board Games 🎲

Site para os convidados escolherem um jogo, aprenderem as regras em minutos e tirarem dúvidas na hora.

**Endereço:** https://eric-arcoverde.github.io/manuais-de-jogos/

Tudo o que aparece no site vem da planilha **"Noite de Jogos 2026"** no Google Sheets. Para mudar os jogos, você só mexe na planilha. Não precisa mexer em código.

---

## Mexer nos jogos (planilha)

Cada linha da aba `jogos` é um jogo. Colunas que o site usa:

| Coluna | O que colocar |
|---|---|
| `nome` | Nome do jogo, como aparece no card |
| `slug` | Identificador usado nos QR codes (ex.: `ticket-to-ride-europa`). **Não mude depois de imprimir as etiquetas**, ou o QR da caixa para de achar o jogo |
| `jogadores_min` / `jogadores_max` | Números, ex.: 2 e 5 |
| `duracao_min` | Duração em minutos |
| `complexidade` | `facil`, `medio` ou `dificil` |
| `descricao` | Uma frase curta |
| `video` | Link do vídeo "como jogar" |
| `manual_pdf` | Link do PDF do manual |
| `notebooklm` | Link do notebook para tirar dúvidas |
| `dono` | De quem é o jogo |
| `imagem` | Link da foto da capa |
| `disponivel` | Caixa de seleção: marcada = aparece no site |

As colunas depois de `disponivel` (`manual_pdf_en`, `video_titulo`, `ludopedia`, `notas`) são só para você consultar. O site ignora essas colunas.

- **Adicionar um jogo:** preencha uma linha nova. Só `nome`, jogadores e duração são obrigatórios. Botões de links vazios não aparecem.
- **Editar:** mude a célula.
- **Esconder sem apagar:** desmarque a caixa `disponivel`. O jogo some do site e da página de QR codes.
- **Remover:** apague a linha.

> ⏱️ **As mudanças demoram até uns 5 minutos para aparecer.** É o tempo que o Google leva para atualizar a planilha publicada. Recarregue o site depois disso.

Se uma linha tiver algum erro (por exemplo, duração com letras), o site só pula aquele jogo. O resto continua funcionando.

## Antes da festa: atualizar o backup offline

Se a internet da festa falhar ou o Google sair do ar, o site usa uma cópia salva da lista (`data/jogos.json`). Atualize essa cópia **na véspera**, depois de marcar todos os jogos:

**Opção A, pelo GitHub (sem instalar nada):** abra a aba **Actions** do repositório, clique em **Atualizar backup** e depois em **Run workflow**. Em cerca de 1 minuto ele salva a lista nova.

**Opção B, pelo PC:** na pasta do projeto, rode:

```powershell
npm run backup
```

Depois faça commit e push do `data/jogos.json`. Se a planilha estiver sem nenhum jogo marcado, ou não abrir, o backup antigo **não** é apagado.

## Imprimir os QR codes

1. Abra https://eric-arcoverde.github.io/manuais-de-jogos/qrcodes.html
2. Aparecem uma etiqueta geral (abre o site) e uma para cada jogo marcado na planilha.
3. Imprima em A4 (Ctrl+P), em **tamanho real / 100%**, sem "ajustar à página". Cada etiqueta tem 5 × 5 cm.
4. Recorte e cole na caixa do jogo. O QR abre o site já rolando até o card daquele jogo.

Teste um QR com o celular antes de imprimir tudo.

## Dúvidas com o NotebookLM

Cada jogo pode ter um notebook no [NotebookLM](https://notebooklm.google.com), que agora se chama Gemini Notebook, com o vídeo e o manual como fontes. Compartilhe o notebook com "qualquer pessoa com o link", sem permitir cópias, e cole o link na coluna `notebooklm`. Quem for perguntar precisa estar logado numa conta Google.

Com o Claude: peça *"crie os notebooks dos jogos disponíveis"*. A skill `criar-notebooks` cria os notebooks pelo Chrome, pede sua confirmação antes de compartilhar e preenche a coluna `notebooklm`.

## Adicionar uma coleção nova de jogos (com o Claude)

Numa sessão do Claude Code nesta pasta, peça algo como *"adicione os jogos desta coleção: &lt;link da Ludopedia&gt;"*. A skill `adicionar-jogos` coleta os dados e dispara subagentes que procuram vídeo, manual e descrição. No fim ela gera um CSV para você importar na planilha (veja `.claude/skills/adicionar-jogos/SKILL.md`).

## Testar no PC antes de publicar

```powershell
python scripts/servidor-local.py 8081
```

Abra http://localhost:8081. No celular, no mesmo Wi-Fi, use o IP do PC no lugar de `localhost`.

## Publicar mudanças no código

O site fica no GitHub Pages: tudo o que chega na branch `main` é publicado sozinho em 1 ou 2 minutos. A planilha não precisa disso, porque o site lê a planilha direto.

Se mudar arquivos do site (HTML, CSS ou JS), aumente `VERSAO` no `sw.js`. Assim o celular de quem já visitou baixa a versão nova.

## Onde fica cada coisa

| Arquivo | Para quê |
|---|---|
| `js/config.js` | Endereço da planilha e do site (o único arquivo a mudar se algo trocar de lugar) |
| `index.html`, `css/`, `js/` | O site |
| `qrcodes.html` | Página de etiquetas |
| `sw.js` | Faz o site abrir offline depois da primeira visita |
| `data/jogos.json` | Backup offline da lista |
| `data/exemplo.csv` | 3 jogos fictícios para testes |
| `scripts/` | Backup, servidor de teste e montagem de planilha |
| `pesquisa/` | Resultados das pesquisas de jogos (Ludopedia, vídeos, manuais) |
