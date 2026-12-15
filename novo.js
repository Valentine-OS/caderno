// caderno. · versão aprendiz. Lê o feed.json e o hangar.json e desenha a prancha.
// Para ver a página cheia sem mexer no feed real, abra com ?exemplo (lê feed.exemplo.json).
//
// RAIZ: onde moram os dados (a raiz do site; em novo/ era '../').
// Esta é a versão da raiz.
const RAIZ = '';

/* ---------- tipos ---------- */
// Mesmos tipos do caderno.js (e da extensão e do conferir.py). Aqui cada tipo ganha uma peça da aprendiz.
const TIPOS = {
  curso:   { plural: 'cursos',   n: '1', peca: 'chapéu' },
  podcast: { plural: 'podcasts', n: '2', peca: 'pingente' },
  artigo:  { plural: 'artigos',  n: '3', peca: 'coelho' },
  escrito: { plural: 'escritos', n: '4', peca: 'capa' },
  projeto: { plural: 'projetos', n: '5', peca: 'botas' },
};
const GRUPOS = {
  consumido: ['curso', 'podcast', 'artigo'],
  criado: ['escrito', 'projeto'],
};
const grupoDe = (tipo) => Object.keys(GRUPOS).find(g => GRUPOS[g].includes(tipo)) || null;

const EXEMPLO = new URLSearchParams(location.search).has('exemplo');
// O feed é o diário do aprendiz: cada tipo vira um ofício, cada dia um carimbo.
const OFICIOS = { curso: 'estudo', podcast: 'escuta', artigo: 'leitura', escrito: 'escrita', projeto: 'construção' };
const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const FONTE = RAIZ + (EXEMPLO ? 'feed.exemplo.json' : 'feed.json');
const FONTE_HANGAR = RAIZ + (EXEMPLO ? 'hangar.exemplo.json' : 'hangar.json');
let FEED = [];
let HANGAR = [];

/* ---------- utilidades ---------- */
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const $ = id => document.getElementById(id);
const dataPontos = iso => iso.split('-').reverse().join('.');
const dataLonga = iso => `${Number(iso.slice(8))} de ${MESES[Number(iso.slice(5, 7)) - 1]} de ${iso.slice(0, 4)}`;
const tres = n => String(n).padStart(3, '0');
const chaveDe = e => e.data + '-' + e.titulo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function no(pai, tag, texto, classe) {
  const n = document.createElement(tag);
  if (texto != null) n.textContent = texto;
  if (classe) n.className = classe;
  pai.appendChild(n);
  return n;
}
function endereco(hash) {
  try { history.replaceState(null, '', hash || location.pathname + location.search); } catch (e) {}
}

/* ---------- leitura do feed (mesma rede de segurança do caderno.js) ---------- */
function dataValida(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}
function limpar(bruto, i) {
  const motivo = !bruto || typeof bruto !== 'object' ? 'não é um objeto'
    : !dataValida(bruto.data) ? 'data inválida (use AAAA-MM-DD)'
    : !TIPOS[bruto.tipo] ? `tipo desconhecido: ${bruto.tipo}`
    : typeof bruto.titulo !== 'string' || !bruto.titulo.trim() ? 'título vazio'
    : null;
  if (motivo) { console.warn(`caderno: entrada ${i} ignorada, ${motivo}`, bruto); return null; }
  const texto = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  const e = { data: bruto.data, tipo: bruto.tipo, titulo: bruto.titulo.trim(), fonte: texto(bruto.fonte), nota: texto(bruto.nota) };
  if (typeof bruto.link === 'string' && /^https?:\/\//i.test(bruto.link)) e.link = bruto.link;
  if (Array.isArray(bruto.texto)) {
    const paragrafos = bruto.texto.filter(p => typeof p === 'string' && p.trim());
    if (paragrafos.length) e.texto = paragrafos;
  }
  return e;
}
async function carregarFeed() {
  const resposta = await fetch(FONTE, { cache: 'no-cache' });
  if (!resposta.ok) throw new Error(`${FONTE} respondeu ${resposta.status}`);
  const dados = await resposta.json();
  if (!Array.isArray(dados)) throw new Error(`${FONTE} precisa ser uma lista de entradas`);
  // Ordem fixa: mais recente primeiro. O número de cada entrada conta da mais antiga (001) e não muda com o filtro.
  const lista = dados.map(limpar).filter(Boolean).sort((a, b) => b.data.localeCompare(a.data));
  lista.forEach((e, i) => { e.num = lista.length - i; });
  return lista;
}

/* ---------- tela de carga ---------- */
// A laje aparece só na primeira visita da sessão (o index.html decide e põe .com-carga no <html>).
// Ela mostra as primeiras linhas do feed chegando, conta as entradas e sobe em degraus revelando a prancha.
const carga = {
  ativa: document.documentElement.classList.contains('com-carga'),
  inicio: performance.now(),
  feita: false,
  preencher(lista) {
    if (!this.ativa) return;
    const tab = $('c-tab');
    const total = lista.length;
    // As linhas entram a partir de 2 s (depois do nome), uma a cada 0,28 s, como no protótipo.
    const atraso = Math.max(0, 2000 - (performance.now() - this.inicio));
    lista.slice(0, 12).forEach((e, i) => {
      const l = no(tab, 'div', null, 'l');
      [tres(e.num), dataPontos(e.data), e.titulo, e.fonte || '—', e.tipo].forEach(v => {
        const c = no(l, 'div', v);
        c.style.animationDelay = `${(atraso + i * 280) / 1000}s`;
      });
    });
    let k = 0;
    const passo = Math.max(30, Math.min(280, 2000 / Math.max(1, total)));
    setTimeout(() => {
      const iv = setInterval(() => { const n = $('c-n'); if (!n) { clearInterval(iv); return; } k++; n.textContent = tres(Math.min(k, total)); if (k >= total) clearInterval(iv); }, passo); // se pulou, a carga já saiu
    }, atraso);
    const rev = lista[0] ? lista[0].data : '';
    if (rev) { $('c-rev').textContent = dataPontos(rev).slice(0, 5); $('c-ano').textContent = rev.slice(0, 4); }
  },
  sair() {
    if (!this.ativa || this.feita) return;
    this.feita = true;
    try { sessionStorage.setItem('caderno-carga', '1'); } catch (e) {}
    const el = $('carga');
    el.classList.add('sai');
    // Crossfade: a prancha começa a aparecer junto com a saída da laje, sem quadro vazio no meio.
    // A laje só some do DOM (e o .com-carga só sai) depois que a dissolução terminou.
    const pagina = document.querySelector('.pagina');
    pagina.classList.add('entra');
    fx.agendar(700);
    setTimeout(() => {
      document.documentElement.classList.remove('com-carga');
      el.remove();
    }, 1500);
  },
};
if (carga.ativa) {
  // Sai sozinha aos 4,4 s; o botão, um clique em qualquer lugar ou Esc pulam.
  const tempo = setTimeout(() => carga.sair(), 4400);
  const pular = () => { clearTimeout(tempo); carga.sair(); };
  $('c-pular').addEventListener('click', pular);
  $('carga').addEventListener('click', pular);
  addEventListener('keydown', function esc(ev) { if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') { removeEventListener('keydown', esc); pular(); } });
} else {
  const c = $('carga'); if (c) c.remove();
}

/* ---------- fx laranja na prancha ---------- */
// Quando a laje se dissolve, a aprendiz é riscada em laranja incandescente sobre o preto, segura no pico,
// esfria pedaço por pedaço de volta para o osso, o resto do laranja escorre pelas botas até o 5
// e só então as linhas do feed entram, uma por vez. Toca junto com o load (primeira visita da sessão).
// Para testar: ?fx=1 força o efeito em toda abertura (com um botão de repetir); ?fx=0 desliga.
const fx = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const LARANJA = '#ff4d1a';
  const DESENHO = 'desenhos/aprendiz-coelhos-osso.svg';
  const X = 80, L = 736, A = 1079; // onde o desenho está dentro do svg da prancha
  const pedido = new URLSearchParams(location.search).get('fx');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ligado = !calmo && pedido !== '0' && (pedido === '1' || carga.ativa);
  const svg = $('prancha');
  const img = svg.querySelector('image');
  const ESPERA = 'fx-espera';
  let camada = null, contorno = null, agendado = false;

  function el(tag, attrs, pai) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(n);
    return n;
  }
  function limpar() { img.removeAttribute('mask'); if (camada) camada.remove(); camada = el('g', { class: 'fx', 'pointer-events': 'none' }); img.after(camada); }
  function desistir() { img.removeAttribute('mask'); img.style.opacity = ''; if (camada) camada.replaceChildren(); document.documentElement.classList.remove(ESPERA); }

  // Tempos: fim do pico, a onda que esfria de cima a baixo, quanto o osso leva para acender
  // e quanto o laranja leva para ir embora (mais devagar e um pouco depois: por um instante é brasa sobre o osso).
  const PICO = 2000, ONDA = 1600, OSSO = 650, LARANJA_SAI = 1100, ATRASO_LARANJA = 150, PULSO = 900;

  async function contornoVivo() {
    if (!contorno) {
      const txt = await fetch(DESENHO).then(r => r.text());
      contorno = new DOMParser().parseFromString(txt, 'image/svg+xml').querySelector('path').getAttribute('d');
    }
    // O desenho é uma forma só, feita de ~490 pedaços. Cada pedaço vira um fio próprio (o tracejado reinicia a cada pedaço),
    // todos riscando juntos com uma leve onda de cima para baixo, com brilho laranja em volta.
    const g = el('g', { transform: `translate(${X} 0)`, fill: 'none', stroke: LARANJA, 'stroke-width': 3.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', style: `filter: drop-shadow(0 0 3px ${LARANJA}) drop-shadow(0 0 10px rgba(255, 77, 26, .55))` }, camada);
    // O osso entra pedaço por pedaço: uma máscara com cada pedaço preenchido cobre o desenho,
    // e quando o laranja de um pedaço começa a sair, o osso daquele pedaço acende.
    const defs = el('defs', {}, camada);
    const m = el('mask', { id: 'fx-osso', maskUnits: 'userSpaceOnUse', x: X, y: 0, width: L, height: A }, defs);
    const mascara = el('g', { transform: `translate(${X} 0)`, fill: '#fff' }, m);
    img.setAttribute('mask', 'url(#fx-osso)');
    img.style.opacity = '';
    for (const d of contorno.split(/(?=M)/)) {
      const y = Number((d.match(/^M\s*[\d.-]+[\s,]+([\d.-]+)/) || [0, 0])[1]);
      const troca = PICO + ONDA * y / A + Math.random() * 220;
      if (d.length >= 40) { // migalhas não valem um fio (mas entram na máscara, para o osso ficar inteiro)
        const p = el('path', { d, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, g);
        p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1400, delay: 500 * y / A, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'both' });
        p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LARANJA_SAI, delay: troca + ATRASO_LARANJA, easing: 'cubic-bezier(.35, 0, .25, 1)', fill: 'both' });
      }
      el('path', { d, opacity: 0 }, mascara).animate([{ opacity: 0 }, { opacity: 1 }], { duration: OSSO, delay: troca, easing: 'ease-in-out', fill: 'both' });
    }
    escoar(PICO + ONDA * 1050 / A + ATRASO_LARANJA);
    // terminou: tira a máscara e o fio, o desenho fica exatamente como antes
    const esta = camada;
    setTimeout(() => { if (camada !== esta) return; img.removeAttribute('mask'); camada.replaceChildren(); },
      Math.max(PICO + ONDA + 220 + ATRASO_LARANJA + LARANJA_SAI, PICO + ONDA + ATRASO_LARANJA + PULSO * .8 + 1300) + 100);
  }

  // O laranja que sobra escorre pelas botas e corre a chamada até o 5, que acende e apaga; aí o feed entra.
  function escoar(inicio) {
    const brilho = `drop-shadow(0 0 4px ${LARANJA}) drop-shadow(0 0 14px rgba(255, 77, 26, .75))`;
    const botas = svg.querySelector('.chamada[data-tipo="projeto"]');
    if (botas) {
      const base = botas.querySelector('path');
      const p = el('path', { d: base.getAttribute('d'), fill: 'none', stroke: LARANJA, 'stroke-width': 6, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '0.45 2', 'stroke-dashoffset': 0.45, style: `filter: ${brilho}` }, camada);
      p.animate([{ strokeDashoffset: 0.45, opacity: 1 }, { strokeDashoffset: -0.8, opacity: 1, offset: .8 }, { strokeDashoffset: -1, opacity: 0 }], { duration: PULSO, delay: inicio, easing: 'cubic-bezier(.45, 0, .55, 1)', fill: 'both' });
      const c = botas.querySelector('circle');
      el('circle', { cx: c.getAttribute('cx'), cy: c.getAttribute('cy'), r: 18, fill: LARANJA, opacity: 0, style: `filter: ${brilho}` }, camada)
        .animate([{ opacity: 0 }, { opacity: 1, offset: .22 }, { opacity: 1, offset: .38 }, { opacity: 0 }], { duration: 1300, delay: inicio + PULSO * .8, fill: 'both' });
    }
    setTimeout(revelarLista, inicio + PULSO);
  }

  // Filtros, cabeçalho e carimbo ficam desde o início; só o feed (meses e linhas) espera e entra um por vez.
  function esconderLista() {
    document.documentElement.classList.add(ESPERA);
    clearTimeout(esconderLista.seguro);
    esconderLista.seguro = setTimeout(() => document.documentElement.classList.remove(ESPERA), 12000); // rede de segurança
  }
  function revelarLista() {
    if (!document.documentElement.classList.contains(ESPERA)) return; // já revelada (clique durante o efeito)
    const grupos = [];
    for (const item of $('feed').children) {
      if (item.classList.contains('cab')) continue;
      grupos.push(item.classList.contains('linha') ? [...item.children] : [item]);
    }
    const passo = Math.min(150, 2500 / Math.max(1, grupos.length)); // lista longa: no máximo ~2,5 s no total
    grupos.forEach((els, i) => els.forEach(e => e.animate(
      [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
      { duration: 600, delay: i * passo, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'backwards' })));
    document.documentElement.classList.remove(ESPERA);
  }

  function tocar() {
    if (!ligado) return;
    limpar();
    esconderLista();
    contornoVivo().catch(erro => { console.warn('caderno: fx não tocou', erro); desistir(); });
  }
  function agendar(ms) { if (!ligado || agendado) return; agendado = true; setTimeout(tocar, ms); }

  if (ligado) {
    // o osso fica escondido desde o início, para não piscar antes do fio começar
    img.style.opacity = '0';
    esconderLista();
    // quem clica numa peça ou num filtro durante o efeito vê a lista na hora
    const mostrar = () => document.documentElement.classList.remove(ESPERA);
    svg.addEventListener('click', mostrar);
    $('chave').addEventListener('click', mostrar);
    if (pedido === '1') {
      const bt = no(document.body, 'button', '[repetir fx]', 'fx-repetir mono');
      bt.type = 'button';
      bt.addEventListener('click', tocar);
    }
  }
  return { agendar };
})();
if (!carga.ativa) fx.agendar(300);

/* ---------- filtros: chave de grupo e peças da aprendiz ---------- */
// Mesmas rotas do caderno atual: #artigos, #consumido, #ler/<chave>; #bancada (e o antigo #hangar) leva à bancada.
let filtro = null, grupo = null;
function filtroDoEndereco() {
  const h = decodeURIComponent(location.hash.slice(1));
  filtro = Object.keys(TIPOS).find(t => TIPOS[t].plural === h) || null;
  grupo = filtro ? grupoDe(filtro) : (GRUPOS[h] ? h : null);
}
filtroDoEndereco();
const hashDoFiltro = () => (filtro ? '#' + TIPOS[filtro].plural : grupo ? '#' + grupo : '');
function filtrar(tipo) { filtro = tipo; if (tipo) grupo = grupoDe(tipo); endereco(hashDoFiltro()); desenhar(); }
function escolherGrupo(g) { grupo = g || null; filtro = null; endereco(hashDoFiltro()); desenhar(); }
const visivel = (e) => (filtro ? e.tipo === filtro : grupo ? GRUPOS[grupo].includes(e.tipo) : true);

function desenharChave() {
  const caixa = $('chave');
  [...caixa.querySelectorAll('button')].forEach(b => {
    const g = b.dataset.grupo || null;
    const qtd = g ? FEED.filter(e => GRUPOS[g].includes(e.tipo)).length : FEED.length;
    b.textContent = g || 'tudo';
    no(b, 'sup', String(qtd));
    b.setAttribute('aria-checked', String(g === grupo));
    b.tabIndex = g === grupo ? 0 : -1;
  });
}
$('chave').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) escolherGrupo(b.dataset.grupo); });
$('chave').addEventListener('keydown', ev => {
  if (!['ArrowLeft', 'ArrowRight'].includes(ev.key)) return;
  ev.preventDefault();
  const ordem = ['', 'consumido', 'criado'];
  const i = ordem.indexOf(grupo || '');
  escolherGrupo(ordem[(i + (ev.key === 'ArrowRight' ? 1 : 2)) % 3]);
  $('chave').querySelector('[aria-checked="true"]').focus();
});

function desenharPecas() {
  document.querySelectorAll('.chamada').forEach(c => {
    const t = c.dataset.tipo;
    c.classList.toggle('ativa', t === filtro);
    c.classList.toggle('fora', !!grupo && grupoDe(t) !== grupo);
    c.setAttribute('aria-pressed', String(t === filtro));
    const qtd = FEED.filter(e => e.tipo === t).length;
    c.setAttribute('aria-label', `${TIPOS[t].peca}: ${TIPOS[t].plural}, ${qtd} ${qtd === 1 ? 'registro' : 'registros'}`);
  });
  desenharChave();
}
document.querySelectorAll('.chamada').forEach(c => {
  c.setAttribute('role', 'button');
  c.setAttribute('tabindex', '0');
  const alternar = () => filtrar(filtro === c.dataset.tipo ? null : c.dataset.tipo);
  c.addEventListener('click', alternar);
  c.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); alternar(); } });
});

/* ---------- feed: a tabela ---------- */
function desenharEstado(qtd) {
  const onde = filtro ? `${TIPOS[filtro].n} · ${TIPOS[filtro].plural}` : grupo || 'tudo';
  $('estado').textContent = `filtro: ${onde} · ${tres(qtd)} ${qtd === 1 ? 'entrada' : 'entradas'}`;
}
function desenharFeed() {
  const feed = $('feed');
  feed.replaceChildren();
  const visiveis = FEED.filter(visivel);
  desenharEstado(visiveis.length);
  if (!FEED.length && !filtro && !grupo) { // diário em branco: o almanaque e a bancada continuam no lugar
    almanaque(feed);
    no(feed, 'div', 'Nenhuma lição ainda.', 'vazio');
    desenharBancada(feed);
    return;
  }
  if (!visiveis.length) {
    const msg = filtro ? `Nenhum registro em ${TIPOS[filtro].plural} ainda.`
      : grupo ? `Nada ${grupo} registrado ainda.` : 'Nada registrado ainda.';
    no(feed, 'div', msg, 'vazio');
    return;
  }
  almanaque(feed);
  let mes = null, dia = null, onde = feed;
  for (const e of visiveis) {
    const m = e.data.slice(0, 7);
    if (m !== mes) {
      mes = m;
      const qtd = visiveis.filter(x => x.data.startsWith(m)).length;
      const nome = MESES[Number(m.slice(5)) - 1];
      const licoes = `${qtd} ${qtd === 1 ? 'lição' : 'lições'}`;
      no(feed, 'div', `${nome[0].toUpperCase() + nome.slice(1)} ${m.slice(0, 4)} · ${licoes}`, 'mes');
    }
    if (e.data !== dia) { // diário: um carimbo por dia, as entradas do dia ao lado
      dia = e.data;
      const bloco = no(feed, 'div', null, 'dia');
      bloco.id = 'dia-' + dia;
      const carimbo = no(bloco, 'div', null, 'carimbo-dia');
      no(carimbo, 'b', String(Number(dia.slice(8))));
      no(carimbo, 'span', `${MES_CURTO[Number(dia.slice(5, 7)) - 1]} · ${dia.slice(2, 4)}`);
      onde = no(bloco, 'div', null, 'dia-itens');
    }
    const linha = no(onde, 'div', null, `linha ${grupoDe(e.tipo) || ''}`);
    linha.tabIndex = 0;
    linha.setAttribute('role', 'button');
    linha.setAttribute('aria-label', `${e.titulo}, ${e.tipo}, ${dataLonga(e.data)}. Abrir ficha.`);
    no(linha, 'div', tres(e.num), 'n');
    no(linha, 'div', dataPontos(e.data), 'd');
    const t = no(linha, 'div', null, 't');
    no(t, 'em', OFICIOS[e.tipo], 'oficio');
    no(t, 'strong', e.titulo);
    if (e.nota) no(t, 'small', e.nota);
    no(linha, 'div', e.fonte || '—', 'f');
    no(no(linha, 'div', null, 'p'), 'span', TIPOS[e.tipo].n);
    linha.addEventListener('click', () => abrir(e));
    { // passar numa entrada acende a peça dela na aprendiz
      const peca = document.querySelector(`.chamada[data-tipo="${e.tipo}"]`);
      if (peca) {
        const acende = on => () => peca.classList.toggle('acesa', on);
        linha.addEventListener('mouseenter', acende(true)); linha.addEventListener('mouseleave', acende(false));
        linha.addEventListener('focus', acende(true)); linha.addEventListener('blur', acende(false));
      }
    }
    linha.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); abrir(e); } });
  }
  if (!filtro && !grupo) desenharBancada(feed);
}

/* diário: almanaque das últimas 12 semanas, um quadradinho por dia (osso = consumido, laranja = criado) */
function almanaque(feed) {
  const caixa = no(feed, 'div', null, 'almanaque');
  const porDia = {};
  for (const e of FEED) (porDia[e.data] ||= []).push(e);
  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const inicio = new Date(hoje); inicio.setDate(hoje.getDate() - 83);
  inicio.setDate(inicio.getDate() - ((inicio.getDay() + 6) % 7)); // começa numa segunda
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const grade = no(caixa, 'div', null, 'alm-grade');
  let dias = 0, feitos = 0;
  for (const d = new Date(inicio); d <= hoje; d.setDate(d.getDate() + 1)) {
    const k = iso(d), lista = porDia[k] || [];
    const q = no(grade, 'span', null, 'alm-dia' + (lista.some(e => grupoDe(e.tipo) === 'criado') ? ' criado' : lista.length ? ' consumido' : ''));
    q.title = `${dataPontos(k)}${lista.length ? ' · ' + lista.map(e => OFICIOS[e.tipo]).join(', ') : ''}`;
    if (lista.length) {
      feitos++;
      q.addEventListener('click', () => { const alvo = $('dia-' + k); if (alvo) { alvo.scrollIntoView({ behavior: 'smooth', block: 'center' }); alvo.classList.remove('lembra'); void alvo.offsetWidth; alvo.classList.add('lembra'); } });
    }
    dias++;
  }
  no(caixa, 'div', `almanaque · últimas ${Math.round(dias / 7)} semanas · ${feitos} ${feitos === 1 ? 'dia' : 'dias'} com lição`, 'alm-legenda');
}

/* ---------- ficha de uma entrada ---------- */
const diario = $('diario'), folha = $('folha');
function abrir(e) {
  folha.replaceChildren();
  const topo = no(folha, 'div', null, 'topo');
  no(topo, 'div', `Folha ${tres(e.num)} · ${chaveDe(e)}`, 'mono');
  no(topo, 'button', 'fechar ✕', 'fechar').addEventListener('click', fechar);
  no(folha, 'h2', e.titulo).id = 'diario-titulo';
  const selo = no(folha, 'table', null, 'selo');
  const linha = (rotulo, valor, classe) => { const tr = no(selo, 'tr'); no(tr, 'th', rotulo); no(tr, 'td', valor, classe); };
  linha('Peça', `${TIPOS[e.tipo].n} · ${TIPOS[e.tipo].peca} · ${e.tipo}`);
  linha('Concluído', dataLonga(e.data));
  if (e.fonte) linha('Fonte', e.fonte);
  if (e.nota) linha('O que ficou', e.nota, 'ficou');
  if (e.texto) { const txt = no(folha, 'div', null, 'texto'); e.texto.forEach(p => no(txt, 'p', p)); }
  if (e.link) { const a = no(folha, 'a', 'Abrir o original ↗', 'original'); a.href = e.link; a.target = '_blank'; a.rel = 'noopener'; }
  no(folha, 'div', `rev. caderno. · ${dataPontos(e.data)}`, 'mono rev');
  endereco('#ler/' + chaveDe(e));
  document.documentElement.style.overflow = 'hidden';
  if (!diario.open) diario.showModal();
  diario.scrollTop = 0;
}
function arrumar() { document.documentElement.style.overflow = ''; endereco(hashDoFiltro()); }
function fechar() { if (diario.open) diario.close(); arrumar(); }
diario.addEventListener('close', arrumar);
diario.addEventListener('click', ev => { if (ev.target === diario) fechar(); });
function abrirDoEndereco() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (!h.startsWith('ler/')) return;
  const e = FEED.find(x => chaveDe(x) === h.slice(4));
  if (e) abrir(e);
}

/* ---------- o hangar ---------- */
// Fica à parte do feed: não entra nas contagens, nos filtros nem no RSS.
const DIAS_DE_POEIRA = 30;
function limparItemHangar(bruto, i) {
  const ok = bruto && typeof bruto === 'object' && dataValida(bruto.data) && typeof bruto.titulo === 'string' && bruto.titulo.trim();
  if (!ok) { console.warn(`caderno: item ${i} do hangar ignorado`, bruto); return null; }
  const texto = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  const item = { data: bruto.data, titulo: bruto.titulo.trim(), fonte: texto(bruto.fonte), nota: texto(bruto.nota) };
  if (typeof bruto.link === 'string' && /^https?:\/\//i.test(bruto.link)) item.link = bruto.link;
  return item;
}
async function carregarHangar() {
  try {
    const r = await fetch(FONTE_HANGAR, { cache: 'no-cache' });
    if (!r.ok) return [];
    const dados = await r.json();
    return Array.isArray(dados) ? dados.map(limparItemHangar).filter(Boolean) : [];
  } catch { return []; }
}
function diasDesde(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  const hoje = new Date();
  return Math.max(0, Math.round((Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()) - Date.UTC(a, m - 1, d)) / 864e5));
}
const haQuanto = (n) => (n === 0 ? 'guardado hoje' : n === 1 ? 'guardado ontem' : `guardado há ${n} dias`);
// Na bancada: o que guardei para testar e ainda não virou lição. Fica no fim do diário, com carimbo vazio (ainda não carimbado);
// quando uma ferramenta é usada de verdade, ela sai da bancada e vira uma entrada com carimbo de verdade.
function desenharBancada(feed) {
  if (!HANGAR.length) return;
  const cab = no(feed, 'div', null, 'mes bancada-cab');
  cab.id = 'bancada';
  cab.textContent = `Na bancada · ainda não testado · ${HANGAR.length}`;
  for (const item of [...HANGAR].sort((a, b) => b.data.localeCompare(a.data))) {
    const dias = diasDesde(item.data);
    const bloco = no(feed, 'div', null, 'dia na-bancada' + (dias >= DIAS_DE_POEIRA ? ' poeira' : ''));
    const carimbo = no(bloco, 'div', null, 'carimbo-dia em-branco');
    no(carimbo, 'b', '—');
    no(carimbo, 'span', dataPontos(item.data).slice(0, 5));
    const it = no(no(bloco, 'div', null, 'dia-itens'), 'div', null, 'item-bancada');
    const nome = no(it, 'strong');
    if (item.link) { const a = no(nome, 'a', `${item.titulo} ↗`); a.href = item.link; a.target = '_blank'; a.rel = 'noopener'; }
    else nome.append(item.titulo);
    no(it, 'small', [haQuanto(dias), item.fonte].filter(Boolean).join(' · '), 'mono');
    if (item.nota) no(it, 'p', item.nota);
  }
}
const ehBancada = () => ['#bancada', '#hangar'].includes(location.hash); // #hangar: links antigos
function irBancada(suave = true) {
  if (filtro || grupo) { filtro = grupo = null; desenhar(); } // a bancada só aparece com o diário inteiro
  const alvo = $('bancada');
  if (!alvo) return;
  document.documentElement.classList.remove('fx-espera');
  alvo.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
}
$('abrir-hangar').addEventListener('click', () => { endereco('#bancada'); irBancada(); });

/* ---------- início ---------- */
function desenhar() { desenharPecas(); desenharFeed(); }
addEventListener('hashchange', () => {
  if (location.hash.startsWith('#ler/')) { abrirDoEndereco(); return; }
  if (ehBancada()) { irBancada(); return; }
  filtroDoEndereco(); desenhar();
});
desenharPecas();

carregarFeed()
  .then(entradas => {
    FEED = entradas;
    $('revisao').textContent = FEED[0] ? dataPontos(FEED[0].data) : '—';
    // legenda do topo: quantas lições e, se houver alguma, desde quando (a mais antiga)
    const ini = FEED.length ? FEED[FEED.length - 1].data : '';
    $('legenda-topo').textContent = `Diário do aprendiz · ${FEED.length} ${FEED.length === 1 ? 'lição' : 'lições'}`
      + (ini ? ` · desde ${MES_CURTO[Number(ini.slice(5, 7)) - 1]} ${ini.slice(0, 4)}` : '');
    carga.preencher(FEED);
    desenhar();
    abrirDoEndereco();
  })
  .then(carregarHangar)
  .then(itens => {
    HANGAR = itens || [];
    $('hangar-n').textContent = String(HANGAR.length);
    $('abrir-hangar').hidden = !HANGAR.length;
    desenharFeed(); // a bancada entra no fim do diário
    if (ehBancada()) irBancada(false);
  })
  .catch(erro => {
    console.error('caderno:', erro);
    carga.sair();
    const feed = $('feed');
    feed.replaceChildren();
    const aviso = location.protocol === 'file:'
      ? 'Não deu para ler o feed: abra a página por um servidor local, não direto do disco.'
      : 'Não deu para ler o feed agora.';
    no(feed, 'div', aviso, 'vazio');
  });
