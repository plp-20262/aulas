"use strict";

/* =====================================================================
 * DADOS — as mini-linguagens e suas relações de derivação
 * ===================================================================== */

const FAMILIAS = {
  rpn:      { cor: "#f25c54", rotulo: "rpn — notação pós-fixada" },
  mlisp:    { cor: "#a06cd5", rotulo: "mlisp — expressões-S" },
  calc:     { cor: "#4dabf7", rotulo: "calc — notação infixa" },
  aljabr:   { cor: "#2dd4bf", rotulo: "aljabr — funcional" },
  algora:   { cor: "#ff9f1c", rotulo: "algora — imperativa" },
  minitalk: { cor: "#22c55e", rotulo: "minitalk — orientada a objetos" },
  church:   { cor: "#f472b6", rotulo: "church — tipos estáticos" },
};

const LINGUAGENS = [
  {
    id: "rpn",
    nome: "rpn",
    familia: "rpn",
    aula: "Aulas 01–02",
    unidade: "Unidade 1",
    descricao: "Aritmética em notação polonesa reversa: o primeiro interpretador do curso, que inaugura o pipeline de processamento de uma linguagem.",
    conceitos: [
      "Notação polonesa reversa (RPN): operandos antes do operador",
      "Pipeline léxico → sintático → semântico (lexer, parser, interpretador)",
      "Avaliação por pilha e tabela de rastreamento (estado da computação)",
      "Semântica operacional de pequeno passo (regras de transição)",
      "Tratamento monádico de erros",
    ],
  },
  {
    id: "mlisp",
    nome: "mlisp",
    familia: "mlisp",
    aula: "Aulas 03–05",
    unidade: "Unidade 2",
    descricao: "Expressões-S, em que a sintaxe concreta é literalmente a AST; aqui o léxico e a sintaxe são formalizados com REGEX, BNF e EBNF.",
    conceitos: [
      "Expressões-S: notação prefixa totalmente parentizada",
      "Sintaxe concreta idêntica à sintaxe abstrata (AST)",
      "Parser por pareamento de parênteses e avaliador recursivo",
      "Operações de aridade variável e entrada de dados `?`",
      "Léxico formalizado com REGEX e sintaxe com BNF/EBNF",
      "Parser descendente recursivo derivado da gramática",
    ],
  },
  {
    id: "calc",
    nome: "calc",
    familia: "calc",
    aula: "Aulas 06–08",
    unidade: "Unidades 2–3",
    descricao: "Notação infixa convencional, com precedência e associatividade, e a semântica operacional big-step.",
    conceitos: [
      "Notação infixa (operador entre operandos)",
      "Aridade, associatividade e precedência de operadores",
      "Eliminação de recursão à esquerda e fatoração (gramática LL(1))",
      "Semântica operacional big-step: ⟨e, ρ⟩ ⇓ v",
      "Regras de erro (DivZero e propagação ErrEsq/ErrDir)",
      "Operadores unários e operações semânticas totais (lift)",
    ],
  },
  {
    id: "aljabr",
    nome: "aljabr",
    familia: "aljabr",
    aula: "Aulas 08–17",
    unidade: "Unidades 3–4 e 7",
    descricao: "A linguagem funcional do curso: variáveis e ambientes, funções e closures, recursão e, ao final, tipos algébricos com `match`.",
    conceitos: [
      "Variáveis (NOME) e vinculação local `let … in …`",
      "Ambiente: Env = Var ⇀ Val",
      "Lambdas `fn (…) => …` e aplicação de função",
      "Closures e escopo léxico",
      "`if..then..else` como forma especial e `letrec` (recursão)",
      "Comparações `==` e `<`",
      "Tipos algébricos de dados (soma/produto) e `match`",
    ],
  },
  {
    id: "algora",
    nome: "algora",
    familia: "algora",
    aula: "Aulas 16–17",
    unidade: "Unidades 5–6",
    descricao: "A evolução imperativa de aljabr: estado e mutação (`var`, `:=`, `def`, blocos) e o comando `while`.",
    conceitos: [
      "Separação ambiente × store (ρ, σ)",
      "`var` e atribuição mutável `:=`",
      "Declaração de função nomeada `def`",
      "Blocos `{ … }` com retorno implícito",
      "Comandos × expressões (julgamento ⟨p, ρ, σ⟩ ⇓ ⟨v, ρ₁, σ₁⟩)",
      "Aliasing (duas variáveis apontando para a mesma célula)",
      "Comando de repetição `while`",
    ],
  },
  {
    id: "minitalk",
    nome: "minitalk",
    familia: "minitalk",
    aula: "Aula 18",
    unidade: "Unidade 7",
    descricao: "A versão orientada a objetos de algora: objetos como records + closures, sem `class`, `new` ou `this`.",
    conceitos: [
      "Records `{ k: e, … }` (incluindo `{}` vazio)",
      "Acesso a campo `e.n` e atribuição `e.n := e`",
      "Objetos = records + closures (sem `class`, `new` ou `this`)",
      "Dot notation como acesso a record (sem despacho de método nativo)",
    ],
  },
  {
    id: "church",
    nome: "church",
    familia: "church",
    aula: "Aula 20",
    unidade: "Unidade 8",
    descricao: "aljabr com anotações de tipo e verificação estática (Γ ⊢ e : τ), com apagamento de tipos antes da execução.",
    conceitos: [
      "Tipo `Bool` distinto de `Num`; literais verdadeiro/falso",
      "Anotações de tipo obrigatórias nos parâmetros",
      "Verificação estática: Γ ⊢ e : τ",
      "Apagamento de tipos antes da execução",
    ],
  },
];

/* arestas direcionadas: `de` deriva `para` (seta aponta para o descendente) */
const ARESTAS = [
  { de: "rpn",      para: "mlisp" },
  { de: "mlisp",    para: "calc" },
  { de: "calc",     para: "aljabr" },
  // ponto de ramificação: aljabr dá origem à linha imperativa e à linha tipada
  { de: "aljabr",   para: "algora" },
  { de: "aljabr",   para: "church" },
  { de: "algora",   para: "minitalk" },
];

const POR_ID = new Map(LINGUAGENS.map((l) => [l.id, l]));

/* =====================================================================
 * GRAFO — estado, layout e renderização
 * ===================================================================== */

const LARGURA = 1560;
const ALTURA = 880;

const svg = document.getElementById("grafo");
svg.setAttribute("viewBox", `0 0 ${LARGURA} ${ALTURA}`);
svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

// marker da seta (persistente)
const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
defs.innerHTML = `
  <marker id="seta" viewBox="0 0 10 10" refX="8.5" refY="5"
          markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
    <path d="M 0 0.5 L 9 5 L 0 9.5 z" fill="#6b7a8f"></path>
  </marker>`;
svg.appendChild(defs);

const camada = document.createElementNS("http://www.w3.org/2000/svg", "g");
svg.appendChild(camada);

// estado dos nós (posição/velocidade)
const nos = new Map();
LINGUAGENS.forEach((l) => {
  nos.set(l.id, { id: l.id, x: 0, y: 0, vx: 0, vy: 0, fx: null, fy: null });
});

const filhosDe = new Map();
const paisDe = new Map();
ARESTAS.forEach((a) => {
  if (!filhosDe.has(a.de)) filhosDe.set(a.de, []);
  filhosDe.get(a.de).push(a.para);
  paisDe.set(a.para, a.de);
});

let selecionado = null;
let arrastando = null;
let moveu = false;

/* ---- medidas dos nós ---- */
function rotuloNo(l) {
  return l.nome;
}

function medidasNo(l) {
  const texto = rotuloNo(l);
  const w = texto.length * 8.6 + 30;
  const h = 36;
  return { w, h, rx: h / 2 };
}

/* distância do centro até a borda do "pill" na direção (ux, uy) */
function raioDirecional(l, ux, uy) {
  const { w, h } = medidasNo(l);
  const a = w / 2;
  const b = h / 2;
  const den = Math.hypot(b * ux, a * uy) || 1;
  return (a * b) / den;
}

/* ---- layout inicial em camadas (por profundidade) ---- */
function profundidades() {
  const prof = new Map();
  const raiz = LINGUAGENS.find((l) => !paisDe.has(l.id));
  const fila = [raiz.id];
  prof.set(raiz.id, 0);
  while (fila.length) {
    const atual = fila.shift();
    const p = prof.get(atual);
    (filhosDe.get(atual) || []).forEach((f) => {
      if (!prof.has(f)) {
        prof.set(f, p + 1);
        fila.push(f);
      }
    });
  }
  return prof;
}

function posicionarInicial() {
  const prof = profundidades();
  const maxProf = Math.max(...Array.from(prof.values()));
  const porNivel = new Map();
  prof.forEach((p, id) => {
    if (!porNivel.has(p)) porNivel.set(p, []);
    porNivel.get(p).push(id);
  });

  const x0 = 150;
  const xEspaco = (LARGURA - 2 * x0) / maxProf;
  const yCentro = ALTURA / 2;
  const yEspaco = 160;

  porNivel.forEach((ids, nivel) => {
    const n = ids.length;
    const x = x0 + nivel * xEspaco;
    ids.forEach((id, i) => {
      const no = nos.get(id);
      const y = yCentro + (i - (n - 1) / 2) * yEspaco;
      no.x = x + (Math.random() - 0.5) * 30;
      no.y = y + (Math.random() - 0.5) * 30;
      no.vx = 0;
      no.vy = 0;
      no.fx = null;
      no.fy = null;
    });
  });
}

/* ---- física (forças) ---- */
const REPULSAO = 42000;
const MOLA = 0.028;
const COMPRIMENTO_ALVO = 190;
const ATRITO = 0.82;

function passo() {
  // repulsão entre todos os pares
  const ids = Array.from(nos.keys());
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = nos.get(ids[i]);
      const b = nos.get(ids[j]);
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let d2 = dx * dx + dy * dy;
      if (d2 < 1) {
        dx = (Math.random() - 0.5);
        dy = (Math.random() - 0.5);
        d2 = dx * dx + dy * dy;
      }
      const d = Math.sqrt(d2);
      const f = REPULSAO / d2;
      const fx = (dx / d) * f;
      const fy = (dy / d) * f;
      a.vx -= fx;
      a.vy -= fy;
      b.vx += fx;
      b.vy += fy;
    }
  }

  // molas ao longo das arestas
  ARESTAS.forEach((ar) => {
    const a = nos.get(ar.de);
    const b = nos.get(ar.para);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    const f = (d - COMPRIMENTO_ALVO) * MOLA;
    const fx = (dx / d) * f;
    const fy = (dy / d) * f;
    a.vx += fx;
    a.vy += fy;
    b.vx -= fx;
    b.vy -= fy;
  });

  // gravidade suave em direção ao centro
  nos.forEach((no) => {
    no.vx += (LARGURA / 2 - no.x) * 0.0012;
    no.vy += (ALTURA / 2 - no.y) * 0.0012;
  });

  // integração + atrito + limites
  nos.forEach((no) => {
    if (no.fx !== null) {
      no.x = no.fx;
      no.vx = 0;
    } else {
      no.vx *= ATRITO;
      no.x += no.vx;
    }
    if (no.fy !== null) {
      no.y = no.fy;
      no.vy = 0;
    } else {
      no.vy *= ATRITO;
      no.y += no.vy;
    }
    no.x = Math.min(LARGURA - 40, Math.max(40, no.x));
    no.y = Math.min(ALTURA - 40, Math.max(40, no.y));
  });
}

function simular(iteracoes) {
  for (let k = 0; k < iteracoes; k++) passo();
}

/* ---- renderização ---- */
function corFamilia(l) {
  return (FAMILIAS[l.familia] || { cor: "#888" }).cor;
}

function render() {
  // limpa
  while (camada.firstChild) camada.removeChild(camada.firstChild);

  const ehAncestral = new Set();
  const ehDescendente = new Set();
  if (selecionado) {
    // ancestrais
    let p = paisDe.get(selecionado);
    while (p) {
      ehAncestral.add(p);
      p = paisDe.get(p);
    }
    // descendentes
    const fila = [...(filhosDe.get(selecionado) || [])];
    while (fila.length) {
      const f = fila.shift();
      ehDescendente.add(f);
      (filhosDe.get(f) || []).forEach((g) => fila.push(g));
    }
  }

  // arestas
  ARESTAS.forEach((ar) => {
    const de = nos.get(ar.de);
    const para = nos.get(ar.para);
    const dx = para.x - de.x;
    const dy = para.y - de.y;
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d;
    const uy = dy / d;

    const ld = POR_ID.get(ar.de);
    const lp = POR_ID.get(ar.para);
    const x1 = de.x + ux * (raioDirecional(ld, ux, uy) + 4);
    const y1 = de.y + uy * (raioDirecional(ld, ux, uy) + 4);
    const x2 = para.x - ux * (raioDirecional(lp, ux, uy) + 5);
    const y2 = para.y - uy * (raioDirecional(lp, ux, uy) + 5);

    const linha = document.createElementNS("http://www.w3.org/2000/svg", "line");
    linha.setAttribute("x1", x1);
    linha.setAttribute("y1", y1);
    linha.setAttribute("x2", x2);
    linha.setAttribute("y2", y2);
    linha.setAttribute("stroke", "#6b7a8f");
    linha.setAttribute("stroke-width", 1.8);
    linha.setAttribute("marker-end", "url(#seta)");

    let cls = "aresta";
    if (selecionado) {
      const ligada = ehAncestral.has(ar.para) || ehDescendente.has(ar.para);
      cls += ligada ? " destaque" : " dim";
    }
    linha.setAttribute("class", cls);

    const titulo = document.createElementNS("http://www.w3.org/2000/svg", "title");
    titulo.textContent = `${rotuloNo(lp)} deriva de ${rotuloNo(ld)}`;
    linha.appendChild(titulo);

    camada.appendChild(linha);
  });

  // nós
  LINGUAGENS.forEach((l) => {
    const no = nos.get(l.id);
    const { w, h, rx } = medidasNo(l);
    const cor = corFamilia(l);
    const texto = rotuloNo(l);

    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "no");
    g.setAttribute("transform", `translate(${no.x}, ${no.y})`);

    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", -w / 2);
    rect.setAttribute("y", -h / 2);
    rect.setAttribute("width", w);
    rect.setAttribute("height", h);
    rect.setAttribute("rx", rx);
    rect.setAttribute("fill", cor);
    rect.setAttribute("stroke", "rgba(255,255,255,0.35)");
    rect.setAttribute("stroke-width", 1.5);

    let cls = "caixa";
    if (selecionado) {
      if (l.id === selecionado) cls += " selecionado";
      else if (ehAncestral.has(l.id) || ehDescendente.has(l.id)) cls += " destaque";
      else cls += " dim";
    }
    rect.setAttribute("class", cls);

    const textoEl = document.createElementNS("http://www.w3.org/2000/svg", "text");
    textoEl.setAttribute("x", 0);
    textoEl.setAttribute("y", 0);
    textoEl.textContent = texto;

    const titulo = document.createElementNS("http://www.w3.org/2000/svg", "title");
    titulo.textContent = `${l.nome} — ${l.unidade}`;

    g.appendChild(rect);
    g.appendChild(textoEl);
    g.appendChild(titulo);

    // interação: arrastar com pointer events; soltar sem arrastar = selecionar
    g.addEventListener("pointerdown", (e) => iniciarArrasto(e, l.id));

    camada.appendChild(g);
  });
}

/* ---- seleção ---- */
function selecionar(id) {
  selecionado = id;
  render();
  atualizarPainel(id);
}

function desselecionar() {
  selecionado = null;
  render();
  const vazio = document.getElementById("painel-vazio");
  const detalhe = document.getElementById("painel-detalhe");
  vazio.hidden = false;
  detalhe.hidden = true;
}

function atualizarPainel(id) {
  const l = POR_ID.get(id);
  const vazio = document.getElementById("painel-vazio");
  const detalhe = document.getElementById("painel-detalhe");
  vazio.hidden = true;
  detalhe.hidden = false;

  const cor = corFamilia(l);

  // monta a linhagem (ancestrais → este nó)
  const cadeia = [];
  let p = paisDe.get(id);
  const pilha = [];
  while (p) {
    pilha.push(p);
    p = paisDe.get(p);
  }
  pilha.reverse().forEach((anc) => cadeia.push(anc));
  cadeia.push(id);

  const chips = cadeia
    .map((cid) => {
      const n = POR_ID.get(cid);
      const cls = cid === id ? "chip atual" : "chip";
      return `<span class="${cls}">${rotuloNo(n)}</span>`;
    })
    .join('<span class="chip seta">→</span>');

  document.getElementById("detalhe-conteudo").innerHTML = `
    <div class="detalhe-nome">
      <h2 style="color:${cor}">${l.nome}</h2>
    </div>
    <div>
      <span class="selo familia" style="color:${cor}; border-color:${cor}">${FAMILIAS[l.familia].rotulo}</span>
      <span class="selo">${l.unidade}</span>
      <span class="selo">${l.aula}</span>
    </div>
    <p class="descricao">${l.descricao}</p>
    <div class="bloco">
      <h3>Conceitos / elementos adicionados</h3>
      <ul>${l.conceitos.map((c) => `<li>${c}</li>`).join("")}</ul>
    </div>
    <div class="bloco">
      <h3>Linhagem de derivação</h3>
      <div class="linhagem">${chips}</div>
    </div>
  `;
}

/* ---- arrastar ---- */
function iniciarArrasto(e, id) {
  moveu = false;
  arrastando = id;
  const no = nos.get(id);
  const p = pontoNoSvg(e);
  no.fx = no.x;
  no.fy = no.y;
  // deslocamento entre o centro e o clique, para não "pular"
  no._dx = no.x - p.x;
  no._dy = no.y - p.y;

  try {
    e.currentTarget.setPointerCapture(e.pointerId);
  } catch (err) { /* pointer capture opcional */ }

  const mover = (ev) => {
    const pt = pontoNoSvg(ev);
    const n = nos.get(id);
    if (n && Math.hypot(pt.x + n._dx - n.x, pt.y + n._dy - n.y) > 3) moveu = true;
    n.fx = pt.x + n._dx;
    n.fy = pt.y + n._dy;
    render();
  };
  const soltar = () => {
    const n = nos.get(id);
    if (n) {
      n.fx = null;
      n.fy = null;
    }
    arrastando = null;
    window.removeEventListener("pointermove", mover);
    window.removeEventListener("pointerup", soltar);

    if (moveu) {
      // foi um arrasto: reacomoda o grafo
      simular(220);
      render();
    } else {
      // foi um clique: abre os detalhes
      selecionar(id);
    }
  };

  window.addEventListener("pointermove", mover);
  window.addEventListener("pointerup", soltar);
}

function pontoNoSvg(e) {
  const ctm = svg.getScreenCTM();
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  return pt.matrixTransform(ctm.inverse());
}

/* ---- legenda ---- */
function montarLegenda() {
  const legenda = document.getElementById("legenda");
  const linhas = Object.entries(FAMILIAS)
    .map(
      ([chave, f]) => `
        <div class="legenda-item">
          <span class="legenda-ponto" style="background:${f.cor}"></span>
          <span>${f.rotulo}</span>
        </div>`
    )
    .join("");
  legenda.innerHTML = `
    <div class="legenda-item" style="font-size:12px; color:var(--texto-suave); margin-bottom:2px">
      ← a seta aponta de quem deriva para a linguagem que deriva
    </div>
    ${linhas}`;
}

/* ---- eventos globais ---- */
document.getElementById("btn-organizar").addEventListener("click", () => {
  posicionarInicial();
  simular(700);
  render();
});

document.getElementById("btn-fechar").addEventListener("click", desselecionar);

svg.addEventListener("pointerdown", (e) => {
  if (!e.target.closest || !e.target.closest(".no")) {
    desselecionar();
  }
});

/* ---- inicialização ---- */
montarLegenda();
posicionarInicial();
simular(700);
render();
