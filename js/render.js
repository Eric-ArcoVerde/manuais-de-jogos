// Monta os cards e os estados da tela (carregando, vazio, erro, origem dos dados).
// Tudo via createElement/textContent: nada da planilha vira HTML.

const COMPLEXIDADE_ROTULO = {
  facil: '🟢 Fácil',
  medio: '🟡 Médio',
  dificil: '🔴 Difícil',
};

function el(tag, atributos = {}, ...filhos) {
  const elemento = document.createElement(tag);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (valor == null || valor === false) continue;
    if (nome === 'class') elemento.className = valor;
    else elemento.setAttribute(nome, valor === true ? '' : valor);
  }
  elemento.append(...filhos.filter((f) => f != null && f !== false));
  return elemento;
}

/** Cor estável por jogo para o placeholder sem capa. */
function corDoJogo(slug) {
  let hash = 0;
  for (const letra of slug) hash = (hash * 31 + letra.charCodeAt(0)) >>> 0;
  return `hsl(${hash % 360} 35% 30%)`;
}

function capa(jogo) {
  if (jogo.imagem) {
    return el('img', {
      class: 'card__capa',
      src: jogo.imagem,
      alt: '',
      loading: 'lazy',
      decoding: 'async',
      width: 640,
      height: 360,
    });
  }
  const placeholder = el('div', { class: 'card__capa card__capa--vazia', 'aria-hidden': 'true' },
    jogo.nome.charAt(0).toUpperCase());
  placeholder.style.background = corDoJogo(jogo.slug);
  return placeholder;
}

function botao(href, icone, rotulo, nomeJogo) {
  if (!href) return null;
  return el('a', {
    class: 'botao',
    href,
    target: '_blank',
    rel: 'noopener noreferrer',
    'aria-label': `${rotulo} — ${nomeJogo} (abre em nova aba)`,
  }, el('span', { 'aria-hidden': 'true' }, icone), ` ${rotulo}`);
}

export function criarCard(jogo) {
  const jogadores = jogo.jogadores_min === jogo.jogadores_max
    ? `${jogo.jogadores_min}`
    : `${jogo.jogadores_min}–${jogo.jogadores_max}`;

  const duvida = botao(jogo.notebooklm, '💬', 'Tirar dúvida', jogo.nome);
  const acoes = [
    botao(jogo.video, '▶️', 'Como jogar', jogo.nome),
    botao(jogo.manual_pdf, '📖', 'Manual', jogo.nome),
    duvida && el('div', { class: 'card__duvida' },
      duvida, el('small', {}, 'precisa estar logado numa conta Google')),
  ].filter(Boolean);

  return el('article', { class: 'card', id: jogo.slug, tabindex: '-1' },
    capa(jogo),
    el('div', { class: 'card__corpo' },
      el('h2', { class: 'card__nome' }, jogo.nome),
      el('p', { class: 'card__info' },
        el('span', {}, el('span', { 'aria-hidden': 'true' }, '👥 '), `${jogadores} pessoas`),
        el('span', {}, el('span', { 'aria-hidden': 'true' }, '⏱ '), `${jogo.duracao_min} min`),
        el('span', {}, COMPLEXIDADE_ROTULO[jogo.complexidade])),
      jogo.descricao && el('p', { class: 'card__descricao' }, jogo.descricao),
      jogo.dono && el('p', { class: 'card__dono' }, `Explicado por: ${jogo.dono}`),
      acoes.length > 0 && el('div', { class: 'card__acoes' }, ...acoes)));
}

export function renderJogos(container, jogos) {
  container.setAttribute('aria-busy', 'false');
  container.replaceChildren(...jogos.map(criarCard));
}

export function renderCarregando(container, quantidade = 3) {
  container.setAttribute('aria-busy', 'true');
  const esqueletos = Array.from({ length: quantidade }, () =>
    el('div', { class: 'card card--esqueleto', 'aria-hidden': 'true' },
      el('div', { class: 'card__capa' }),
      el('div', { class: 'card__corpo' },
        el('div', { class: 'esqueleto-linha esqueleto-linha--titulo' }),
        el('div', { class: 'esqueleto-linha' }),
        el('div', { class: 'esqueleto-linha esqueleto-linha--curta' }))));
  container.replaceChildren(el('p', { class: 'sr-only' }, 'Carregando jogos…'), ...esqueletos);
}

/** Sem jogos. Com aoLimpar: os filtros esconderam tudo; sem: a lista está vazia. */
export function renderVazio(container, aoLimpar) {
  container.setAttribute('aria-busy', 'false');
  if (!aoLimpar) {
    container.replaceChildren(el('div', { class: 'aviso-estado' },
      el('p', {}, 'Nenhum jogo confirmado ainda. Volte daqui a pouco!')));
    return;
  }
  const limpar = el('button', { type: 'button', class: 'botao' }, 'Limpar filtros');
  limpar.addEventListener('click', aoLimpar);
  container.replaceChildren(el('div', { class: 'aviso-estado' },
    el('p', {}, 'Nenhum jogo para esse grupo — tente aumentar o tempo ou limpar os filtros.'),
    limpar));
}

export function renderErro(container) {
  container.setAttribute('aria-busy', 'false');
  const tentar = el('button', { type: 'button', class: 'botao' }, 'Tentar de novo');
  tentar.addEventListener('click', () => location.reload());
  container.replaceChildren(el('div', { class: 'aviso-estado' },
    el('p', {}, 'Não conseguimos carregar a lista de jogos agora. Verifique a internet e tente de novo.'),
    tentar));
}

function formatarData(iso) {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(data);
}

/** Aviso discreto quando os dados não vieram da planilha. */
export function renderOrigem(elemento, { origem, salvoEm }) {
  if (origem === 'planilha') {
    elemento.hidden = true;
    return;
  }
  const quando = salvoEm ? ` (de ${formatarData(salvoEm)})` : '';
  elemento.textContent = `Mostrando dados salvos${quando} — pode estar desatualizado.`;
  elemento.hidden = false;
}

export function renderContador(elemento, quantidade) {
  if (quantidade === 0) elemento.textContent = 'Nenhum jogo serve para vocês';
  else if (quantidade === 1) elemento.textContent = '1 jogo serve para vocês';
  else elemento.textContent = `${quantidade} jogos servem para vocês`;
}
