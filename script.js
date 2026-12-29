/* ============================================================
   Totus Tuus Mariae — Lógica principal
   ============================================================ */

const App = (() => {
  'use strict';

  const state = {
    lang: 'portugues',
    fontSize: 16,
    titulos: [],
    oracoes: { oracoes: [] },
    misterios: {},
    consagracaoSelecionada: null,
    dataFesta: null,
  };

  const FONT_MIN = 13;
  const FONT_MAX = 24;
  const FONT_STEP = 1;
  const TOTAL_DIAS = 33;
  const MS_DIA = 24 * 60 * 60 * 1000;

  /* ---------- Datas ---------- */
  const hojeZerado = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
  const addDias = (date, dias) => { const d = new Date(date.getTime()); d.setDate(d.getDate() + dias); return d; };
  const diffDias = (a, b) => Math.round((a.getTime() - b.getTime()) / MS_DIA);
  const formatBR = (date) => {
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${date.getFullYear()}`;
  };

  /**
   * Constrói a data da festa projetada para o ano corrente.
   * Se a festa deste ano já passou (hoje > festa), projeta automaticamente para o ano seguinte.
   * @param {number} dia
   * @param {number} mes
   */
  function dataFestaNoAno(dia, mes) {
    const hoje = hojeZerado();
    let festa = new Date(hoje.getFullYear(), mes - 1, dia);
    festa.setHours(0, 0, 0, 0);

    // Se o dia da festa já passou este ano, ajusta para o ano seguinte
    if (hoje.getTime() > festa.getTime()) {
      festa = new Date(hoje.getFullYear() + 1, mes - 1, dia);
      festa.setHours(0, 0, 0, 0);
    }
    return festa;
  }

  /** "MM-DD" -> {dia, mes} */
  function parseMMDD(mmdd) {
    const m = String(mmdd).match(/^(\d{1,2})[-\/](\d{1,2})$/);
    if (!m) return null;
    const mes = Number(m[1]);
    const dia = Number(m[2]);
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
    return { dia, mes };
  }

  function resolverImagem(p) {
    if (!p) return '';
    if (/^(https?:)?\/\//.test(p)) return p;
    if (p.startsWith('img/') || p.startsWith('./') || p.startsWith('/')) return p;
    return 'img/' + p;
  }

  /* ---------- Carregamento ---------- */
  async function carregarDados() {
    const [titulos, oracoes, misterios] = await Promise.all([
      fetch('titulos.json').then(r => r.json()).catch(() => []),
      fetch('oracoes.json').then(r => r.json()).catch(() => ({ oracoes: [] })),
      fetch('misterios.json').then(r => r.json()).catch(() => ({ misterios: {} })),
    ]);
    state.titulos = Array.isArray(titulos) ? titulos : [];
    state.oracoes = (oracoes && Array.isArray(oracoes.oracoes)) ? oracoes : { oracoes: [] };
    state.misterios = (misterios && misterios.misterios) ? misterios.misterios : {};
  }

  /* ---------- Tela inicial ---------- */
  function renderTitulos() {
    const ul = document.getElementById('titulosList');
    ul.innerHTML = '';

    if (!state.titulos.length) {
      ul.innerHTML = '<li class="loading">Nenhum título disponível.</li>';
      return;
    }

    state.titulos.forEach((t) => {
      const parsed = parseMMDD(t.dia);
      const nome = t.titulo || 'Título';

      const li = document.createElement('li');
      li.className = 'titulo-item';
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      li.setAttribute('aria-label', `Consagração em ${nome}`);

      const dataLabel = parsed
        ? `Festa: ${String(parsed.dia).padStart(2,'0')}/${String(parsed.mes).padStart(2,'0')}`
        : `Festa: ${t.dia}`;

      li.innerHTML = `
        <img class="titulo-img" src="${resolverImagem(t.imagem)}" alt="${nome}"
             onerror="this.style.visibility='hidden'" />
        <div class="titulo-info">
          <div class="titulo-nome">${nome}</div>
          <div class="titulo-data">${dataLabel}</div>
        </div>
        <span class="titulo-arrow" aria-hidden="true">&rsaquo;</span>
      `;

      const abrir = () => {
        if (!parsed) {
          document.getElementById('homeError').textContent = `Data inválida para ${nome}.`;
          return;
        }
        selecionarConsagracao(nome, parsed.dia, parsed.mes);
      };
      li.addEventListener('click', abrir);
      li.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); }
      });
      ul.appendChild(li);
    });
  }

  function selecionarConsagracao(titulo, dia, mes) {
    state.consagracaoSelecionada = { titulo, dia, mes };
    state.dataFesta = dataFestaNoAno(dia, mes);
    mostrarTelaDia();
  }

  function selecionarDataPersonalizada() {
    const input = document.getElementById('customDate');
    const erro = document.getElementById('homeError');
    erro.textContent = '';

    if (!input.value) { erro.textContent = 'Por favor, escolha uma data.'; return; }

    const [ano, mes, dia] = input.value.split('-').map(Number);
    const festa = new Date(ano, mes - 1, dia);
    festa.setHours(0, 0, 0, 0);

    if (isNaN(festa.getTime())) { erro.textContent = 'Data inválida.'; return; }

    state.consagracaoSelecionada = { titulo: 'Consagração Personalizada', dia, mes };
    state.dataFesta = festa;
    mostrarTelaDia();
  }

  /* ---------- Lógica dos 33 dias + dia 34 ---------- */
  /**
   * Retorna:
   *   status: 'antes' | 'preparacao' | 'consagracao' | 'depois'
   *   diaAtual: 1..33 (se preparacao) | null
   *   inicio, festa
   */
  function calcularStatus() {
    const festa = state.dataFesta;
    const inicio = addDias(festa, -TOTAL_DIAS);
    const hoje = hojeZerado();

    const dInicio = diffDias(hoje, inicio);  // hoje - inicio
    const dFesta  = diffDias(hoje, festa);   // hoje - festa

    if (dInicio < 0) {
      return { status: 'antes', diaAtual: null, inicio, festa };
    }
    if (dFesta === 0) {
      return { status: 'consagracao', diaAtual: TOTAL_DIAS, inicio, festa };
    }
    if (dFesta > 0) {
      return { status: 'depois', diaAtual: null, inicio, festa };
    }
    // dInicio >= 0 e dFesta < 0 → dentro dos 33 dias de preparação
    return { status: 'preparacao', diaAtual: Math.min(dInicio + 1, TOTAL_DIAS), inicio, festa };
  }

  /* ---------- Etapas e reflexões ---------- */
  function etapaDoDia(dia) {
    if (dia <= 12) return { etapa: 1, label: 'Etapa 1 · 12 Dias Preliminares', foco: 'Desapego do Espírito do Mundo' };
    if (dia <= 19) return { etapa: 2, label: 'Etapa 2 · Primeira Semana', foco: 'Conhecimento de Si Mesmo' };
    if (dia <= 26) return { etapa: 3, label: 'Etapa 3 · Segunda Semana', foco: 'Conhecimento da Santíssima Virgem' };
    return { etapa: 4, label: 'Etapa 4 · Terceira Semana', foco: 'Conhecimento de Jesus Cristo' };
  }

  const REFLEXOES = [
    'Humildade: reconheça que tudo o que tendes de bom vem de Deus, e não de vós mesmos.',
    'Desapego dos bens materiais: examine se o teu coração está preso a algo que te afasta de Deus.',
    'Pureza de intenção: busca agradar somente a Deus em todas as tuas ações.',
    'Mansidão: evita a ira e as palavras duras; guarda a paz interior.',
    'Mortificação dos sentidos: modera os olhares, as palavras e os prazeres desordenados.',
    'Obediência: aceita com humildade as autoridades legítimas e as circunstâncias da vida.',
    'Pobreza de espírito: confia na providência divina, sem ansiedade pelo amanhã.',
    'Castidade: guarda o coração e o corpo como templo do Espírito Santo.',
    'Desapego da própria vontade: aprende a dizer "não" a ti mesmo por amor a Cristo.',
    'Silêncio interior: foge das conversas vãs e das distrações que dissipam a alma.',
    'Sobriedade: usa com temperança os bens criados, sem apego desordenado.',
    'Caridade fraterna: vence o egoísmo e serve ao próximo com alegria.',
    'Autoconhecimento: à luz de Deus, reconhece a tua miséria e a tua dependência d\'Ele.',
    'Contrição: pede perdão pelos teus pecados com sincero arrependimento.',
    'Humildade profunda: não te justifiques; aceita ser corrigido.',
    'Exame de consciência: revisa o teu dia e propõe emendas concretas.',
    'Confissão: busca o sacramento da reconciliação com coração contrito.',
    'Desconfiança de ti mesmo: não confies nas tuas próprias forças, mas na graça.',
    'Ação de graças: agradece a Deus pelos benefícios recebidos e pela sua misericórdia.',
    'Conhece Maria como Mãe de Deus e tua Mãe.',
    'Contempla a humildade da Virgem: "Eis a escrava do Senhor".',
    'Aprende de Maria a obediência perfeita à vontade de Deus.',
    'Contempla a fé de Maria, que acreditou contra toda esperança.',
    'Imita a pureza e a castidade de Maria, templo do Espírito Santo.',
    'Aprende a caridade de Maria, que serve a Isabel e intercede em Caná.',
    'Contempla a dor de Maria aos pés da Cruz e a sua união com Cristo.',
    'Conhece Jesus como Verbo encarnado, verdadeiro Deus e verdadeiro homem.',
    'Contempla o amor de Jesus na sua vida oculta em Nazaré.',
    'Medita a paixão de Cristo: Ele sofreu por amor a ti.',
    'Aprende de Jesus a Cruz: toma a tua cruz e segue-O.',
    'Contempla a glória de Cristo Ressuscitado e a vitória sobre o pecado.',
    'Une-te a Jesus na Eucaristia, alimento da alma.',
    'Prepara o teu coração para a consagração: entrega tudo a Jesus por Maria.',
  ];

  const reflexaoDoDia = (dia) => REFLEXOES[(dia - 1) % REFLEXOES.length];

  /* ---------- Orações por etapa (por ID) ---------- */
  function oracoesDaEtapa(etapa) {
    const todas = state.oracoes.oracoes || [];
    const idsPorEtapa = {
      1: ['veni-creator', 'ave-maris-stella', 'magnificat'],
      2: ['ladainha-espirito-santo', 'ladainha-nossa-senhora', 'ave-maris-stella'],
      3: ['ladainha-espirito-santo', 'ladainha-nossa-senhora', 'ave-maris-stella'],
      4: [
        'ladainha-espirito-santo',
        'ave-maris-stella',
        'ladainha-nome-jesus',
        'ladainha-sagrado-coracao',
        'ato-amor-jesus',
        'jesus-vivendo-em-maria',
      ],
    };
    const ids = idsPorEtapa[etapa] || [];
    return ids.map(id => todas.find(o => o.id === id)).filter(Boolean);
  }

  const etapaExigeTerco = (etapa) => etapa >= 3;

  /* ---------- Mistérios do terço ---------- */
  function misteriosDoDiaSemana() {
    const d = new Date().getDay();
    if (d === 1 || d === 6) return 'gozosos';
    if (d === 2 || d === 5) return 'dolorosos';
    if (d === 3 || d === 0) return 'gloriosos';
    return 'luminosos';
  }

  const nomeGrupoMisterio = (chave) => {
    const g = state.misterios[chave];
    if (!g) return '';
    return state.lang === 'latim' ? g.nome_latim : g.nome_portugues;
  };

  /* ---------- Render helpers ---------- */
  function blocoOracoes(ids) {
    const todas = state.oracoes.oracoes || [];
    const lista = ids.map(id => todas.find(o => o.id === id)).filter(Boolean);
    if (!lista.length) return '';
    let html = `<div class="card"><h3>Orações</h3>`;
    lista.forEach(o => {
      const texto = state.lang === 'latim' ? o.latim : o.portugues;
      html += `
        <div class="oracao-bloco">
          <div class="oracao-nome">${o.nome}</div>
          <div class="oracao-texto">${texto || '—'}</div>
        </div>`;
    });
    return html + `</div>`;
  }

  function blocoTerco() {
    const chave = misteriosDoDiaSemana();
    const grupo = state.misterios[chave];
    if (!grupo) return '';
    let html = `<div class="card"><h3>Terço · ${nomeGrupoMisterio(chave)}</h3><div class="misterio-grupo">`;
    grupo.itens.forEach(item => {
      const titulo = state.lang === 'latim' ? item.latim : item.portugues;
      html += `
        <div class="misterio-item">
          <span class="misterio-num">${item.numero}</span>
          <div>
            <div class="misterio-titulo">${titulo}</div>
            <div class="misterio-ref">${item.referencia}</div>
          </div>
        </div>`;
    });
    return html + `</div></div>`;
  }

  /* ---------- Tela do dia ---------- */
  function mostrarTelaDia() {
    document.getElementById('screen-home').classList.remove('active');
    document.getElementById('screen-day').classList.add('active');
    document.getElementById('headerControls').hidden = false;
    history.pushState({ screen: 'day' }, '', '');
    renderTelaDia();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function voltarParaHome() {
    document.getElementById('screen-day').classList.remove('active');
    document.getElementById('screen-home').classList.add('active');
    document.getElementById('headerControls').hidden = true;
    document.getElementById('homeError').textContent = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderTelaDia() {
    const statusBox = document.getElementById('dayStatus');
    const content   = document.getElementById('dayContent');
    const info      = calcularStatus();
    const titulo    = state.consagracaoSelecionada.titulo;

    /* ---- ANTES ---- */
    if (info.status === 'antes') {
      statusBox.innerHTML = `
        <h2>${titulo}</h2>
        <p>A preparação ainda não começou.</p>
        <p>Início da caminhada de 33 dias: <span class="highlight">${formatBR(info.inicio)}</span></p>
        <p>Consagração: <span class="highlight">${formatBR(info.festa)}</span></p>`;
      content.innerHTML = `
        <div class="card">
          <p class="reflexao-texto">Volte a partir de <strong>${formatBR(info.inicio)}</strong> para iniciar a sua preparação.</p>
        </div>`;
      return;
    }

    /* ---- DIA DA CONSAGRAÇÃO (34º dia) ---- */
    if (info.status === 'consagracao') {
      statusBox.innerHTML = `
        <h2>${titulo}</h2>
        <p><span class="highlight">Hoje é o dia da sua Consagração!</span></p>
        <p>Data da Consagração: <span class="highlight">${formatBR(info.festa)}</span></p>`;

      content.innerHTML = `
        <div class="card consagracao-card">
          <span class="etapa-label">Dia 34 · Consagração</span>
          <h3>Consagração a Jesus por Maria</h3>
          <p class="reflexao-texto">
            Chegou o dia tão esperado. Depois de 33 dias de preparação, hoje você
            entrega a Nossa Senhora tudo o que é e possui, para que Ela o conduza
            a Jesus. Que este ato seja renovado todos os dias da sua vida.
          </p>
        </div>

        <div class="card">
          <h3>Oração de Consagração</h3>
          <div class="oracao-texto">
            Ó Sabedoria Eterna e Encarnada, ó amabilíssimo e adorável Jesus,
            verdadeiro Deus e verdadeiro homem, Filho único do Eterno Pai e de
            Maria sempre Virgem, eu vos adoro profundamente no seio e nos
            esplendores de vossa divindade, e vos amo de todo o meu coração como
            meu Deus e meu tudo.\n
            Eu me entrego inteiramente a Vós, e para vos ser mais fiel, escolho
            hoje, ó Jesus, por Mãe e Senhora a vossa santa Mãe, Maria, e renovo
            nas suas mãos a minha consagração, entregando-me a Ela com tudo o
            que sou e possuo, para que Ela disponha de mim segundo a vossa
            vontade, para a maior glória de Deus, agora e por toda a eternidade.
            Amém.
          </div>
        </div>

        ${blocoOracoes(['jesus-vivendo-em-maria', 'magnificat'])}
        ${blocoTerco()}
      `;
      return;
    }

    /* ---- DEPOIS ---- */
    if (info.status === 'depois') {
      statusBox.innerHTML = `
        <h2>${titulo}</h2>
        <p>O período de preparação para esta data já se encerrou.</p>
        <p>Consagração realizada em: <span class="highlight">${formatBR(info.festa)}</span></p>
        <p>Escolha uma nova data para recomeçar.</p>`;
      content.innerHTML = '';
      return;
    }

    /* ---- PREPARAÇÃO (dias 1..33) ---- */
    const dia = info.diaAtual;
    const etapaInfo = etapaDoDia(dia);
    const reflexao = reflexaoDoDia(dia);
    const oracoes = oracoesDaEtapa(etapaInfo.etapa);
    const exigeTerco = etapaExigeTerco(etapaInfo.etapa);

    statusBox.innerHTML = `
      <h2>${titulo}</h2>
      <p>Dia <span class="highlight">${dia}</span> de ${TOTAL_DIAS} · ${etapaInfo.label}</p>
      <p>Foco: <strong>${etapaInfo.foco}</strong></p>
      <p>Consagração: <span class="highlight">${formatBR(info.festa)}</span></p>`;

    let html = `
      <div class="card">
        <span class="etapa-label">${etapaInfo.label}</span>
        <h3>Reflexão do dia</h3>
        <p class="reflexao-texto">${reflexao}</p>
      </div>`;

    if (oracoes.length) {
      html += `<div class="card"><h3>Orações</h3>`;
      oracoes.forEach(o => {
        const texto = state.lang === 'latim' ? o.latim : o.portugues;
        html += `
          <div class="oracao-bloco">
            <div class="oracao-nome">${o.nome}</div>
            <div class="oracao-texto">${texto || '—'}</div>
          </div>`;
      });
      html += `</div>`;
    }

    if (exigeTerco) html += blocoTerco();

    content.innerHTML = html;
  }

  /* ---------- Acessibilidade ---------- */
  function aplicarFonte() {
    document.documentElement.style.setProperty('--font-base', state.fontSize + 'px');
  }

  function configurarControles() {
    document.querySelectorAll('.lang-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang;
        document.querySelectorAll('.lang-btn').forEach(b => {
          const ativo = b === btn;
          b.classList.toggle('active', ativo);
          b.setAttribute('aria-pressed', String(ativo));
        });
        if (document.getElementById('screen-day').classList.contains('active')) renderTelaDia();
      });
    });
    document.getElementById('fontMinus').addEventListener('click', () => {
      state.fontSize = Math.max(FONT_MIN, state.fontSize - FONT_STEP); aplicarFonte();
    });
    document.getElementById('fontPlus').addEventListener('click', () => {
      state.fontSize = Math.min(FONT_MAX, state.fontSize + FONT_STEP); aplicarFonte();
    });
  }

  function configurarNavegacao() {
    document.getElementById('backBtn').addEventListener('click', () => {
      history.back();
    });
    document.getElementById('customDateBtn').addEventListener('click', selecionarDataPersonalizada);
    window.addEventListener('popstate', (e) => {
      const telaDiaAtiva = document.getElementById('screen-day').classList.contains('active');
      if (telaDiaAtiva && (!e.state || e.state.screen !== 'day')) {
        voltarParaHome();
      }
    });
  }

  /* ---------- Aviso de novo endereço ---------- */
  function configurarBannerEndereco() {
    const newAddress = 'https://totustuusmariae.vercel.app';
    const copyBtn = document.getElementById('copyAddressBtn');

    if (!copyBtn) return;

    function feedbackCopiado() {
      const originalText = copyBtn.textContent;
      copyBtn.textContent = 'Endereço copiado!';
      copyBtn.disabled = true;
      setTimeout(() => {
        copyBtn.textContent = originalText;
        copyBtn.disabled = false;
      }, 2000);
    }

    function fallbackCopy(text) {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        feedbackCopiado();
      } catch (err) {
        alert('Não foi possível copiar. O endereço é: ' + newAddress);
      }
      document.body.removeChild(textarea);
    }

    copyBtn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(newAddress)
          .then(feedbackCopiado)
          .catch(() => fallbackCopy(newAddress));
      } else {
        fallbackCopy(newAddress);
      }
    });
  }

  async function init() {
    configurarControles();
    configurarNavegacao();
    configurarBannerEndereco();
    history.replaceState({ screen: 'home' }, '', '');
    try { await carregarDados(); } catch (e) { console.error(e); }
    renderTitulos();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', App.init);
