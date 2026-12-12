// Atualiza o backup offline data/jogos.json a partir da planilha.
//
// Uso: node scripts/atualizar-backup.mjs   (ou: npm run backup)
//
// Lê CSV_URL de js/config.js e aplica a MESMA validação do site (js/data.js).
// Para testar com outra fonte, defina a variável de ambiente CSV_URL, ex.:
//   CSV_URL=data/outro.csv node scripts/atualizar-backup.mjs
//
// Segurança: se o download ou a leitura falhar, ou se não sobrar nenhum jogo
// válido, o backup antigo NÃO é tocado e o script sai com código 1.

import { readFile, writeFile, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import Papa from 'papaparse';

import { CSV_URL as CSV_URL_CONFIG } from '../js/config.js';
import { lerCsv, validarLinhas } from '../js/data.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO_RELATIVO = 'data/jogos.json';
const DESTINO = path.join(RAIZ, DESTINO_RELATIVO);
const TIMEOUT_MS = 15000;

function falhar(mensagem) {
  console.error(`\nERRO: ${mensagem}`);
  console.error(`O backup ${DESTINO_RELATIVO} NÃO foi alterado.`);
  process.exit(1);
}

async function baixar(url) {
  let resposta;
  try {
    resposta = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (erro) {
    // erro.cause traz o motivo real (sem internet, endereço errado...)
    const motivo = erro.name === 'TimeoutError'
      ? `demorou mais de ${TIMEOUT_MS / 1000}s`
      : erro.cause?.code || erro.cause?.message || erro.message;
    throw new Error(`não consegui baixar a planilha (${motivo})`);
  }
  if (!resposta.ok) throw new Error(`a planilha respondeu HTTP ${resposta.status}`);
  return resposta.text();
}

async function lerLocal(caminhoRelativo) {
  const caminho = path.resolve(RAIZ, caminhoRelativo);
  try {
    return await readFile(caminho, 'utf8');
  } catch (erro) {
    throw new Error(`não consegui ler o arquivo ${caminhoRelativo} (${erro.code || erro.message})`);
  }
}

async function main() {
  const fonte = (process.env.CSV_URL || CSV_URL_CONFIG || '').trim();
  if (!fonte) falhar('CSV_URL está vazia em js/config.js.');
  const remoto = /^https?:\/\//i.test(fonte);
  console.log(`Lendo ${remoto ? 'planilha' : 'arquivo local'}: ${fonte}`);

  let jogos;
  try {
    const conteudo = remoto ? await baixar(fonte) : await lerLocal(fonte);
    const linhas = lerCsv(conteudo, Papa);
    let avisos = 0;
    jogos = validarLinhas(linhas, (aviso) => {
      avisos++;
      console.warn(`  aviso: ${aviso}`);
    });
    console.log(`${linhas.length} linhas lidas, ${avisos} aviso(s).`);
  } catch (erro) {
    falhar(erro.message);
  }

  if (jogos.length === 0) {
    falhar('nenhum jogo válido e disponível na planilha.');
  }

  const dados = { gerado_em: new Date().toISOString(), jogos };
  const json = JSON.stringify(dados, null, 2) + '\n';

  // Grava num arquivo temporário e renomeia: se algo falhar no meio,
  // o backup antigo continua inteiro.
  const temporario = `${DESTINO}.tmp`;
  try {
    await writeFile(temporario, json, 'utf8');
    await rename(temporario, DESTINO);
  } catch (erro) {
    falhar(`não consegui gravar o arquivo (${erro.message}).`);
  }

  console.log(`${jogos.length} jogo(s) salvos em ${DESTINO_RELATIVO}`);
}

main();
