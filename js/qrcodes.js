// Página de impressão dos QR codes: uma etiqueta por jogo + uma para a home.
// Dados da planilha entram só via textContent; o SVG gerado pela lib vai por innerHTML.

import { SITE_URL } from './config.js';
import { carregarJogos } from './data.js';
import { renderOrigem } from './render.js';

const TEXTO_HOME = 'Noite de Board Games — escolha seu jogo';

// ---------- URLs (puras, testáveis no Node) ----------

/** SITE_URL ainda com o valor de exemplo? (o comentário do config.js usa minúsculas) */
export function siteUrlPendente(base = SITE_URL) {
  return /seu-usuario/i.test(base);
}

/** URL da home, sem ?query nem #hash. Lança erro se SITE_URL não for uma URL válida. */
export function urlHome(base = SITE_URL) {
  const url = new URL(base);
  // ".../manuais-de-jogos" vira ".../manuais-de-jogos/" (senão o "#slug" perderia a pasta no Pages)
  const ultimo = url.pathname.split('/').pop();
  if (ultimo && !ultimo.includes('.')) url.pathname += '/';
  url.search = '';
  url.hash = '';
  return url.href;
}

/** URL que abre o card do jogo: SITE_URL#slug */
export function urlDoJogo(slug, base = SITE_URL) {
  return new URL('#' + slug, urlHome(base)).href;
}

// ---------- QR ----------

let contadorTitulos = 0;

/** Cria o <svg> do QR. O nome vai para o <title> via textContent, nunca pela lib. */
function criarQr(url, rotulo) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const qr = qrcode(0, 'Q');
  qr.addData(url);
  qr.make();

  const caixa = document.createElement('div');
  caixa.className = 'etiqueta__qr';
  caixa.innerHTML = qr.createSvgTag({ cellSize: 1, margin: 4, scalable: true, title: 'QR code' });

  // A lib usa sempre o mesmo id no <title>; com várias etiquetas, ids precisam ser únicos.
  const svg = caixa.querySelector('svg');
  if (svg) {
    const id = `qr-titulo-${++contadorTitulos}`;
    let titulo = svg.querySelector('title');
    if (!titulo) {
      titulo = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      svg.prepend(titulo);
    }
    titulo.id = id;
    titulo.textContent = rotulo;
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-labelledby', id);
  }
  return caixa;
}

function criarEtiqueta(url, nome, { home = false } = {}) {
  const etiqueta = document.createElement('figure');
  etiqueta.className = home ? 'etiqueta etiqueta--home' : 'etiqueta';

  const legenda = document.createElement('figcaption');
  legenda.className = nome.length > 28 ? 'etiqueta__nome etiqueta__nome--longo' : 'etiqueta__nome';
  legenda.textContent = nome;

  etiqueta.append(criarQr(url, `QR code: ${nome}`), legenda);
  return etiqueta;
}

// ---------- estados ----------

function mensagem(container, texto, tipo = 'info') {
  const caixa = document.createElement('div');
  caixa.className = tipo === 'erro' ? 'aviso-estado qr-estado--erro' : 'aviso-estado';
  const p = document.createElement('p');
  p.textContent = texto;
  caixa.append(p);
  container.replaceChildren(caixa);
}

function carregando(container) {
  const p = document.createElement('p');
  p.className = 'qr-carregando';
  p.textContent = 'Carregando jogos…';
  container.replaceChildren(p);
}

// ---------- página ----------

async function iniciar() {
  const grade = document.getElementById('etiquetas');
  const estado = document.getElementById('estado_qr');
  const imprimir = document.getElementById('botao_imprimir');
  const avisoUrl = document.getElementById('aviso_site_url');
  const destino = document.getElementById('destino_qr');

  imprimir.addEventListener('click', () => window.print());

  const terminar = () => {
    grade.setAttribute('aria-busy', 'false');
    imprimir.disabled = grade.childElementCount === 0;
  };

  if (typeof qrcode === 'undefined') {
    mensagem(estado, 'Não foi possível carregar o gerador de QR codes. Verifique a internet e recarregue a página.', 'erro');
    terminar();
    return;
  }

  let home;
  try {
    home = urlHome();
  } catch {
    mensagem(estado, 'O endereço do site (SITE_URL em js/config.js) não é válido. Corrija-o antes de imprimir.', 'erro');
    terminar();
    return;
  }

  if (siteUrlPendente()) {
    avisoUrl.textContent = 'Atenção: configure SITE_URL em js/config.js com o endereço real do site antes de imprimir. '
      + 'Do jeito que está, os QR codes abrem um endereço que não existe.';
    avisoUrl.hidden = false;
  }
  destino.textContent = `Os QR codes abrem: ${home}`;
  destino.hidden = false;

  // A etiqueta da home não depende da planilha: aparece mesmo se os dados falharem.
  try {
    grade.replaceChildren(criarEtiqueta(home, TEXTO_HOME, { home: true }));
  } catch (erro) {
    console.warn('Falha ao gerar QR:', erro);
    mensagem(estado, 'O gerador de QR codes falhou. Recarregue a página e tente de novo.', 'erro');
    terminar();
    return;
  }
  carregando(estado);

  try {
    const resultado = await carregarJogos();
    renderOrigem(document.getElementById('aviso_origem'), resultado);
    if (resultado.jogos.length === 0) {
      mensagem(estado, 'Nenhum jogo disponível na planilha ainda. Só a etiqueta geral será impressa.');
    } else {
      estado.replaceChildren();
      grade.append(...resultado.jogos.map((jogo) => criarEtiqueta(urlDoJogo(jogo.slug), jogo.nome)));
    }
  } catch (erro) {
    console.warn('Falha ao carregar jogos:', erro);
    mensagem(estado, 'Não conseguimos carregar a lista de jogos agora. Verifique a internet e recarregue a página.', 'erro');
  }
  terminar();
}

// No Node (testes) não há DOM: só as funções de URL são usadas.
if (typeof document !== 'undefined') iniciar();
