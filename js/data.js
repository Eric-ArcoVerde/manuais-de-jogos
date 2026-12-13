// Carrega a lista de jogos: planilha (CSV) → cópia local → backup jogos.json.
// As funções de leitura/validação são puras e também rodam no Node
// (scripts/atualizar-backup.mjs), para o backup seguir as mesmas regras do site.

import { CSV_URL, JSON_BACKUP_URL, TIMEOUT_MS, STORAGE_KEY } from './config.js';

export const COMPLEXIDADES = ['facil', 'medio', 'dificil'];

const COLUNAS_OBRIGATORIAS = ['nome', 'jogadores_min', 'jogadores_max', 'duracao_min'];
const COLUNAS_URL = ['video', 'manual_pdf', 'notebooklm', 'imagem'];
// Texto (sim/s/yes) ou caixa de seleção do Google Sheets, que vai para o CSV como TRUE.
const DISPONIVEL_SIM = ['sim', 's', 'yes', 'y', 'true', 'verdadeiro'];

// ---------- utilitários ----------

function semAcento(texto) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function texto(valor) {
  return valor == null ? '' : String(valor).trim();
}

function inteiroPositivo(valor) {
  const t = texto(valor);
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n > 0 ? n : null;
}

/** "Sete Ondas: Edição Brasileira!" → "sete-ondas-edicao-brasileira" */
export function gerarSlug(valor) {
  return semAcento(texto(valor))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Aceita http(s) ou caminho relativo do próprio site (ex.: img/capa.jpg). */
function urlSegura(valor) {
  const t = texto(valor);
  if (!t) return null;
  const temEsquema = /^[a-z][a-z0-9+.-]*:/i.test(t);
  if (temEsquema && !/^https?:\/\//i.test(t)) return undefined; // javascript:, data:, etc.
  if (t.startsWith('//')) return undefined;
  return t;
}

function normalizarComplexidade(valor) {
  const t = semAcento(texto(valor)).toLowerCase();
  return COMPLEXIDADES.includes(t) ? t : 'medio';
}

// ---------- leitura e validação ----------

/**
 * Converte o texto CSV em objetos (uma chave por coluna).
 * Lança erro se não parecer a planilha certa (ex.: o Google devolveu uma página HTML).
 */
export function lerCsv(conteudo, Papa = globalThis.Papa) {
  if (!Papa) throw new Error('PapaParse não carregou');
  const resultado = Papa.parse(conteudo, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => semAcento(h.replace(/^﻿/, '').trim()).toLowerCase(),
  });
  const colunas = resultado.meta.fields || [];
  const faltando = COLUNAS_OBRIGATORIAS.filter((c) => !colunas.includes(c));
  if (faltando.length) {
    throw new Error(`CSV sem as colunas obrigatórias: ${faltando.join(', ')}`);
  }
  return resultado.data;
}

/**
 * Valida as linhas da planilha e devolve só os jogos disponíveis, prontos para exibir.
 * Linhas inválidas são descartadas com aviso (número da linha como na planilha).
 */
export function validarLinhas(linhas, avisar = console.warn) {
  const slugsUsados = new Set();
  const jogos = [];

  linhas.forEach((linha, i) => {
    const numero = i + 2; // linha 1 é o cabeçalho
    // Linha vazia (só com a caixa de seleção de "disponivel"): pula sem aviso.
    const preenchidas = Object.entries(linha)
      .filter(([coluna, valor]) => coluna !== 'disponivel' && texto(valor));
    if (!preenchidas.length) return;
    const nome = texto(linha.nome);
    const jogadoresMin = inteiroPositivo(linha.jogadores_min);
    const jogadoresMax = inteiroPositivo(linha.jogadores_max);
    const duracao = inteiroPositivo(linha.duracao_min);

    const problemas = [];
    if (!nome) problemas.push('sem nome');
    if (jogadoresMin == null) problemas.push('jogadores_min inválido');
    if (jogadoresMax == null) problemas.push('jogadores_max inválido');
    if (jogadoresMin != null && jogadoresMax != null && jogadoresMin > jogadoresMax) {
      problemas.push('jogadores_min maior que jogadores_max');
    }
    if (duracao == null) problemas.push('duracao_min inválido');
    if (problemas.length) {
      avisar(`Linha ${numero} ignorada (${nome || 'sem nome'}): ${problemas.join(', ')}`);
      return;
    }

    // Slug único calculado antes de esconder indisponíveis, para não mudar
    // o endereço (e o QR) de um jogo quando outro for escondido/mostrado.
    const base = gerarSlug(linha.slug) || gerarSlug(nome) || 'jogo';
    let slug = base;
    for (let n = 2; slugsUsados.has(slug); n++) slug = `${base}-${n}`;
    slugsUsados.add(slug);

    if (!DISPONIVEL_SIM.includes(texto(linha.disponivel).toLowerCase())) return;

    const jogo = {
      nome,
      slug,
      jogadores_min: jogadoresMin,
      jogadores_max: jogadoresMax,
      duracao_min: duracao,
      complexidade: normalizarComplexidade(linha.complexidade),
      descricao: texto(linha.descricao),
      dono: texto(linha.dono),
    };
    for (const coluna of COLUNAS_URL) {
      const url = urlSegura(linha[coluna]);
      if (url === undefined) avisar(`Linha ${numero} (${nome}): link de ${coluna} ignorado`);
      jogo[coluna] = url || null;
    }
    jogos.push(jogo);
  });

  return jogos;
}

// ---------- rede e cache (só no navegador) ----------

async function buscarTexto(url, { timeoutMs = TIMEOUT_MS, cache = 'default' } = {}) {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), timeoutMs);
  try {
    const resposta = await fetch(url, { signal: controle.signal, cache });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    return await resposta.text();
  } finally {
    clearTimeout(timer);
  }
}

function salvarCache(jogos) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ salvo_em: new Date().toISOString(), jogos }));
  } catch {
    // modo privado, cota cheia etc.: segue sem cache
  }
}

function lerCache() {
  try {
    const dados = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return dados && Array.isArray(dados.jogos) ? dados : null;
  } catch {
    return null;
  }
}

/**
 * Resultado: { jogos, origem: 'planilha' | 'cache' | 'backup', salvoEm? }
 * Lança erro só se nenhuma das três fontes funcionar.
 */
export async function carregarJogos() {
  try {
    const csv = await buscarTexto(CSV_URL, { cache: 'no-store' });
    const jogos = validarLinhas(lerCsv(csv));
    salvarCache(jogos);
    return { jogos, origem: 'planilha' };
  } catch (erro) {
    console.warn('Planilha indisponível, usando dados salvos:', erro.message);
  }

  const cache = lerCache();
  if (cache) return { jogos: cache.jogos, origem: 'cache', salvoEm: cache.salvo_em };

  try {
    const backup = JSON.parse(await buscarTexto(JSON_BACKUP_URL));
    if (Array.isArray(backup.jogos)) {
      return { jogos: backup.jogos, origem: 'backup', salvoEm: backup.gerado_em };
    }
  } catch (erro) {
    console.warn('Backup jogos.json indisponível:', erro.message);
  }

  throw new Error('Nenhuma fonte de dados disponível');
}
