// Service worker: guarda uma cópia do site no celular para ele abrir mesmo
// sem internet (depois de pelo menos uma visita).
//
// Estratégias (quem responde cada pedido):
// - Arquivos do próprio site (HTML, JS, CSS, JSON): REDE PRIMEIRO. Tenta a
//   internet por até 3s; se demorar ou falhar, usa a cópia guardada. Quando a
//   rede responde, a cópia é atualizada. Assim, edições aparecem logo.
// - Bibliotecas versionadas do jsDelivr (ex.: papaparse@5.7.1): CACHE PRIMEIRO.
//   O conteúdo de uma versão fixa nunca muda, então a cópia guardada basta.
// - Imagens: CACHE PRIMEIRO, num cache separado (com limite de itens).
// - Planilha do Google e o resto: não mexemos (vai direto para a rede).
//   O data.js já sabe lidar com a planilha fora do ar.
//
// Para forçar todo mundo a baixar tudo de novo, aumente VERSAO.

const VERSAO = 'v1';
// Prefixo com o nome do projeto: no GitHub Pages, todos os seus sites
// (usuario.github.io/...) dividem os mesmos caches; o prefixo evita apagar
// caches de outro projeto.
const PREFIXO = 'manuais-de-jogos-';
const CACHE_SITE = `${PREFIXO}site-${VERSAO}`;
const CACHE_IMAGENS = `${PREFIXO}imagens-${VERSAO}`;
const MAX_IMAGENS = 60;
const TIMEOUT_REDE_MS = 3000;

// Mesma URL (exata) do <script> no index.html.
const PAPAPARSE_URL = 'https://cdn.jsdelivr.net/npm/papaparse@5.7.1/papaparse.min.js';

// Arquivos guardados já na instalação. Caminhos relativos ao sw.js, para
// funcionar no subcaminho do GitHub Pages. Só arquivos que com certeza
// existem: se um der 404, a instalação inteira falha.
const ARQUIVOS_DO_SITE = [
  './',
  'index.html',
  'css/style.css',
  'js/app.js',
  'js/config.js',
  'js/data.js',
  'js/filters.js',
  'js/render.js',
  'data/jogos.json',
];

// Domínios que nunca interceptamos (planilha publicada e arquivos do Google).
const DOMINIOS_IGNORADOS = ['docs.google.com', 'googleusercontent.com'];

// ---------- instalação e ativação ----------

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_SITE);
      // cache: 'reload' pula o cache HTTP do navegador e pega a versão atual.
      await cache.addAll(ARQUIVOS_DO_SITE.map((url) => new Request(url, { cache: 'reload' })));
      // PapaParse: se o CDN falhar agora, não impede a instalação; ele será
      // guardado na próxima vez que a página o pedir.
      try {
        await cache.add(new Request(PAPAPARSE_URL, { mode: 'cors' }));
      } catch (erro) {
        console.warn('SW: não guardei o PapaParse agora:', erro);
      }
      await self.skipWaiting(); // a versão nova assume sem esperar fechar as abas
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Apaga caches de versões antigas (só os deste projeto).
      const atuais = [CACHE_SITE, CACHE_IMAGENS];
      const nomes = await caches.keys();
      await Promise.all(
        nomes
          .filter((nome) => nome.startsWith(PREFIXO) && !atuais.includes(nome))
          .map((nome) => caches.delete(nome)),
      );
      await self.clients.claim(); // passa a controlar as abas já abertas
    })(),
  );
});

// ---------- roteamento dos pedidos ----------

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return; // só GET pode ir para o cache

  const url = new URL(request.url);
  if (DOMINIOS_IGNORADOS.some((d) => url.hostname === d || url.hostname.endsWith(`.${d}`))) return;
  // Quem pediu "no-store" (ex.: o CSV no data.js) quer sempre a versão da rede.
  if (request.cache === 'no-store') return;

  if (request.destination === 'image') {
    event.respondWith(cachePrimeiro(request, CACHE_IMAGENS, MAX_IMAGENS));
  } else if (url.origin === self.location.origin) {
    event.respondWith(redePrimeiro(event));
  } else if (url.hostname === 'cdn.jsdelivr.net' && /@\d/.test(url.pathname)) {
    event.respondWith(cachePrimeiro(request, CACHE_SITE));
  }
  // Qualquer outra coisa: sem respondWith, o navegador busca normalmente.
});

// ---------- estratégias ----------

function podeGuardar(resposta) {
  // 'opaque' = imagem de outro site sem CORS: não dá para ler o status,
  // mas pode ser guardada e exibida.
  return resposta.ok || resposta.type === 'opaque';
}

/** Rede primeiro (com limite de tempo), caindo na cópia guardada. */
function redePrimeiro(event) {
  const { request } = event;
  const daRede = fetch(request);

  // Quando a rede responder (mesmo depois dos 3s), atualiza a cópia guardada.
  // waitUntil mantém o SW vivo até terminar de gravar.
  event.waitUntil(
    daRede
      .then((resposta) => {
        if (!resposta.ok || resposta.type !== 'basic') return;
        const copia = resposta.clone(); // a original vai para a página
        return caches.open(CACHE_SITE).then((cache) => cache.put(request, copia));
      })
      .catch(() => {}), // sem rede: nada a atualizar
  );

  return (async () => {
    try {
      return await Promise.race([daRede, esperar(TIMEOUT_REDE_MS)]);
    } catch {
      // Rede falhou ou demorou: tenta a cópia guardada.
      const guardada = await buscarNoCache(await caches.open(CACHE_SITE), request);
      if (guardada) return guardada;
      return daRede; // sem cópia: o jeito é esperar a rede (ou falhar de vez)
    }
  })();
}

async function buscarNoCache(cache, request) {
  if (request.mode !== 'navigate') return cache.match(request);
  // Navegação (abrir a página): ignora ?parâmetros e, se não achar a página
  // exata, devolve a página principal.
  return (
    (await cache.match(request, { ignoreSearch: true })) ||
    (await cache.match('index.html')) ||
    (await cache.match('./'))
  );
}

/** Cache primeiro; se não tiver, busca na rede e guarda. */
async function cachePrimeiro(request, nomeCache, maxItens) {
  const cache = await caches.open(nomeCache);
  // ignoreVary: o CDN manda "Vary" em alguns cabeçalhos que não importam aqui.
  const guardada = await cache.match(request, { ignoreVary: true });
  if (guardada) return guardada;

  const resposta = await fetch(request);
  if (podeGuardar(resposta)) {
    await cache.put(request, resposta.clone());
    if (maxItens) await limitarTamanho(cache, maxItens);
  }
  return resposta;
}

/** Apaga as entradas mais antigas quando o cache passa do limite. */
async function limitarTamanho(cache, maxItens) {
  const chaves = await cache.keys();
  for (const chave of chaves.slice(0, Math.max(0, chaves.length - maxItens))) {
    await cache.delete(chave);
  }
}

function esperar(ms) {
  return new Promise((_, rejeitar) => setTimeout(() => rejeitar(new Error('timeout')), ms));
}
