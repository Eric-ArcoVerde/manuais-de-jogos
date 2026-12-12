// Liga tudo: carrega os dados, desenha os cards uma vez e aplica os filtros
// escondendo/mostrando cards (sem recriar, para não recarregar imagens).
// Também trata as âncoras dos QR codes (/#slug).
import { carregarJogos, gerarSlug } from './data.js';
import { filtrarJogos, criarPainelFiltros } from './filters.js';
import { renderCarregando, renderJogos, renderVazio, renderErro, renderOrigem, renderContador } from './render.js';

const lista = document.getElementById('lista_jogos');
const avisoLista = document.getElementById('aviso_lista');
const avisoAncora = document.getElementById('aviso_ancora');
const origem = document.getElementById('aviso_origem');
const contador = document.getElementById('contador_jogos');
const formFiltros = document.getElementById('painel_filtros');

const DURACAO_DESTAQUE_MS = 2000;

let jogos = null; // null enquanto carrega
let slugFixado = null; // jogo aberto pelo QR: aparece mesmo fora dos filtros
let timerDestaque = null;

const painel = criarPainelFiltros(formFiltros, () => {
  // Mexeu nos filtros: o jogo do QR deixa de ficar fixo.
  if (slugFixado) {
    slugFixado = null;
    history.replaceState(null, '', location.pathname + location.search);
  }
  aplicarFiltros();
});

function aplicarFiltros() {
  if (!jogos || jogos.length === 0) return;
  const filtrados = filtrarJogos(jogos, painel.obter());
  const visiveis = new Set(filtrados.map((jogo) => jogo.slug));
  if (slugFixado) visiveis.add(slugFixado);

  for (const card of lista.querySelectorAll('article.card')) {
    card.hidden = !visiveis.has(card.id);
  }
  renderContador(contador, filtrados.length);
  if (visiveis.size === 0) renderVazio(avisoLista, painel.limpar);
  else avisoLista.replaceChildren();
}

function slugDoEndereco() {
  try {
    return gerarSlug(decodeURIComponent(location.hash.slice(1)));
  } catch {
    return ''; // hash com % malformado
  }
}

function destacar(card) {
  const semAnimacao = matchMedia('(prefers-reduced-motion: reduce)').matches;
  card.scrollIntoView({ behavior: semAnimacao ? 'auto' : 'smooth', block: 'start' });
  card.focus({ preventScroll: true }); // leitores de tela anunciam o jogo

  for (const anterior of lista.querySelectorAll('.card--destaque')) {
    anterior.classList.remove('card--destaque');
  }
  clearTimeout(timerDestaque);
  card.classList.add('card--destaque');
  timerDestaque = setTimeout(() => card.classList.remove('card--destaque'), DURACAO_DESTAQUE_MS);
}

function irParaAncora() {
  if (!jogos || jogos.length === 0) return;
  const slug = slugDoEndereco();
  const card = slug ? lista.querySelector(`article.card[id="${slug}"]`) : null;

  avisoAncora.hidden = !slug || Boolean(card);
  if (slug && !card) {
    avisoAncora.textContent = 'Não encontramos esse jogo na lista de hoje. Veja todos os jogos abaixo.';
  }

  slugFixado = card ? slug : null;
  aplicarFiltros();
  if (card) destacar(card);
}

async function iniciar() {
  renderCarregando(lista);
  let dados;
  try {
    dados = await carregarJogos();
  } catch {
    formFiltros.hidden = true;
    renderErro(lista);
    return;
  }

  jogos = dados.jogos;
  renderOrigem(origem, dados);
  if (jogos.length === 0) {
    formFiltros.hidden = true;
    renderVazio(lista);
    return;
  }
  renderJogos(lista, jogos);
  irParaAncora(); // também aplica os filtros
}

window.addEventListener('hashchange', irParaAncora);
iniciar();

// Service worker (sw.js): guarda uma cópia do site para abrir sem internet.
// Registrado depois do "load" para não disputar a rede com a primeira visita.
if ('serviceWorker' in navigator) {
  const registrar = () => {
    navigator.serviceWorker
      .register('sw.js', { scope: './' })
      .catch((erro) => console.warn('Service worker não registrado:', erro));
  };
  if (document.readyState === 'complete') registrar();
  else window.addEventListener('load', registrar);
}
