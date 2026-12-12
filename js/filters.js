// Filtro por jogadores, tempo e complexidade.
// filtrarJogos() é pura (testável no Node); criarPainelFiltros() liga o formulário da página.

export const JOGADORES_LIMITE = 20;

/** jogadores: número ou null (qualquer); tempoMax: minutos ou null; complexidades: [] = todas */
export function filtrosVazios() {
  return { jogadores: null, tempoMax: null, complexidades: [] };
}

export function temFiltroAtivo(filtros) {
  return filtros.jogadores != null || filtros.tempoMax != null || filtros.complexidades.length > 0;
}

export function filtrarJogos(jogos, filtros) {
  const { jogadores, tempoMax, complexidades } = filtros;
  return jogos.filter((jogo) =>
    (jogadores == null || (jogo.jogadores_min <= jogadores && jogadores <= jogo.jogadores_max))
    && (tempoMax == null || jogo.duracao_min <= tempoMax)
    && (complexidades.length === 0 || complexidades.includes(jogo.complexidade)));
}

/**
 * Liga o formulário #filtros. Chama aoMudar() a cada alteração.
 * Devolve { obter, limpar }.
 */
export function criarPainelFiltros(form, aoMudar) {
  const valorJogadores = form.querySelector('[data-valor-jogadores]');
  const menos = form.querySelector('[data-passo="-1"]');
  const mais = form.querySelector('[data-passo="1"]');
  const botaoLimpar = form.querySelector('[data-limpar]');
  let jogadores = null;

  function obter() {
    const tempo = form.elements.tempo.value;
    return {
      jogadores,
      tempoMax: !tempo || tempo === 'qualquer' ? null : Number(tempo),
      complexidades: [...form.querySelectorAll('input[name="complexidade"]:checked')].map((i) => i.value),
    };
  }

  function atualizarControles() {
    valorJogadores.textContent = jogadores == null ? 'Qualquer' : String(jogadores);
    // aria-disabled em vez de disabled: o botão não perde o foco ao chegar no limite.
    menos.setAttribute('aria-disabled', String(jogadores == null));
    mais.setAttribute('aria-disabled', String(jogadores === JOGADORES_LIMITE));
    botaoLimpar.hidden = !temFiltroAtivo(obter());
  }

  function mudou() {
    atualizarControles();
    aoMudar();
  }

  // Vazio → 2 → 3…; descendo: 2 → 1 → vazio ("Qualquer").
  function passo(delta) {
    if (jogadores == null && delta < 0) return;
    if (jogadores === JOGADORES_LIMITE && delta > 0) return;
    if (jogadores == null) jogadores = 2;
    else if (jogadores + delta < 1) jogadores = null;
    else jogadores = Math.min(jogadores + delta, JOGADORES_LIMITE);
    mudou();
  }

  function limpar() {
    jogadores = null;
    form.querySelector('input[name="tempo"][value="qualquer"]').checked = true;
    for (const caixa of form.querySelectorAll('input[name="complexidade"]')) caixa.checked = false;
    mudou();
  }

  menos.addEventListener('click', () => passo(-1));
  mais.addEventListener('click', () => passo(1));
  botaoLimpar.addEventListener('click', limpar);
  form.addEventListener('change', mudou);
  form.addEventListener('submit', (evento) => evento.preventDefault());

  atualizarControles();
  return { obter, limpar };
}
