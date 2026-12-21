// Junta os dados da Ludopedia com a pesquisa dos subagentes e gera um CSV
// pronto para importar na planilha (aba "jogos").
//
// Uso: node scripts/montar-planilha.mjs pesquisa/<pasta-do-lote> [--disponiveis]
//
// A pasta deve ter:
//   ludopedia.json   → { jogos: [[ludopedia, nome, dono, jmin, jmax, duracao, peso, expansao, ano, capa_id], ...] }
//   pesquisa-*.json  → resultados do agente pesquisador-jogos (.claude/agents/pesquisador-jogos.md)
// E gera: planilha.csv (todos com disponivel = FALSE, caixa desmarcada, para você liberar os que forem à festa;
// com --disponiveis, todos entram como TRUE, caixa marcada).

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import Papa from 'papaparse';
import { gerarSlug, validarLinhas } from '../js/data.js';

const args = process.argv.slice(2);
const pasta = args.find((a) => !a.startsWith('--'));
const DISPONIVEL = args.includes('--disponiveis') ? 'TRUE' : 'FALSE';
if (!pasta) {
  console.error('Uso: node scripts/montar-planilha.mjs pesquisa/<pasta-do-lote> [--disponiveis]');
  process.exit(1);
}

const CAPA = (id) => `https://storage.googleapis.com/ludopedia-capas/${id}_m.jpg`;
const LIMITE_DESCRICAO = 120;

function complexidadePorPeso(peso) {
  if (peso == null) return null;
  if (peso < 2) return 'facil';
  if (peso < 3) return 'medio';
  return 'dificil';
}

const ludopedia = JSON.parse(readFileSync(join(pasta, 'ludopedia.json'), 'utf8')).jogos;

const pesquisa = new Map();
for (const arquivo of readdirSync(pasta).filter((a) => /^pesquisa-.*\.json$/.test(a)).sort()) {
  for (const item of JSON.parse(readFileSync(join(pasta, arquivo), 'utf8'))) {
    pesquisa.set(item.ludopedia, item);
  }
}

const problemas = [];
const slugs = new Set();

const linhas = ludopedia.map(([id, nome, dono, jmin, jmax, duracao, peso, expansao, , capa]) => {
  const p = pesquisa.get(id) || {};
  if (!pesquisa.has(id)) problemas.push(`${nome}: sem resultado de pesquisa`);

  let descricao = (p.descricao || '').trim();
  if (descricao.length > LIMITE_DESCRICAO) {
    problemas.push(`${nome}: descrição com ${descricao.length} caracteres (cortada)`);
    descricao = `${descricao.slice(0, LIMITE_DESCRICAO - 1).trimEnd()}…`;
  }

  // Slug explícito: o endereço (e o QR impresso) não muda se o nome for editado depois.
  let slug = gerarSlug(nome);
  for (let n = 2; slugs.has(slug); n++) slug = `${gerarSlug(nome)}-${n}`;
  slugs.add(slug);

  const notas = [p.notas, expansao ? 'Expansão' : ''].filter(Boolean).join(' | ');

  return {
    nome,
    slug,
    jogadores_min: jmin ?? p.jogadores_min ?? '',
    jogadores_max: jmax ?? p.jogadores_max ?? '',
    duracao_min: duracao ?? p.duracao_min ?? '',
    complexidade: complexidadePorPeso(peso) || p.complexidade || 'medio',
    descricao,
    video: p.video || '',
    manual_pdf: p.manual_pdf || '',
    notebooklm: '',
    dono,
    imagem: capa ? CAPA(capa) : '',
    // TRUE/FALSE viram caixa de seleção marcada/desmarcada na planilha (Inserir → Caixa de seleção).
    disponivel: DISPONIVEL,
    // Colunas extras: o site ignora, mas ajudam a revisar na planilha.
    manual_pdf_en: p.manual_pdf_en || '',
    video_titulo: p.video_titulo ? `${p.video_titulo} (${p.video_canal || '?'})` : '',
    ludopedia: `https://ludopedia.com.br/jogo/${id}`,
    notas,
  };
});

// Confere com a mesma validação do site (forçando disponível) que nenhuma linha seria descartada.
const avisos = [];
const validos = validarLinhas(linhas.map((l) => ({ ...l, disponivel: 'sim' })), (m) => avisos.push(m));
problemas.push(...avisos);

const csv = Papa.unparse(linhas, { newline: '\n' });
writeFileSync(join(pasta, 'planilha.csv'), `${csv}\n`);

const conta = (f) => linhas.filter(f).length;
console.log(`${linhas.length} jogos em ${join(pasta, 'planilha.csv')} (${validos.length} passam na validação do site)`);
console.log(`  vídeo: ${conta((l) => l.video)} · manual PT: ${conta((l) => l.manual_pdf)} · só manual EN: ${conta((l) => !l.manual_pdf && l.manual_pdf_en)}`);
if (problemas.length) console.log(`\nAtenção:\n  ${problemas.join('\n  ')}`);
