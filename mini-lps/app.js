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

/* diretório de cada aula no repositório do curso */
const URL_BASE_AULAS = "https://github.com/plp-20262/aulas/tree/main";

/* os textos vêm do próprio arquivo, mas escapamos para não quebrar o HTML */
function escapar(texto) {
  return String(texto).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}

const LINGUAGENS = [
  {
    id: "rpn",
    nome: "rpn",
    familia: "rpn",
    base: "rpn",
    aulas: ["aula-01", "aula-02"],
    unidade: "Unidade 1",
    descricao: "Aritmética em notação polonesa reversa: o primeiro interpretador do curso, que inaugura o pipeline de processamento de uma linguagem.",
    conceitos: [
      { texto: "Notação infixa, prefixa (polonesa) e RPN: por que a RPN dispensa parênteses e regras de precedência.", aulas: ["aula-01"] },
      { texto: "Pipeline léxico → sintático → semântico (lexer, parser, interpretador).", aulas: ["aula-01", "aula-02"] },
      { texto: "Avaliação por pilha e tabela de rastreamento (estado da computação).", aulas: ["aula-01"] },
      { texto: "Semântica operacional de pequeno passo (regras de transição).", aulas: ["aula-02"] },
      { texto: "Tratamento monádico de erros: erros como significados possíveis de programas.", aulas: ["aula-02"] },
      { texto: "Meta-linguagens de especificação: linguagem natural, implementação de referência, REGEX para o léxico e BNF para a sintaxe.", aulas: ["aula-02"] },
      { texto: "Especificação × implementação: a implementação de referência como especificação executável.", aulas: ["aula-02"] },
      { texto: "Erros léxicos, sintáticos e semânticos e as responsabilidades de cada etapa do pipeline.", aulas: ["aula-01", "aula-02"] },
    ],
  },
  {
    id: "mlisp",
    nome: "mlisp",
    familia: "mlisp",
    base: "mlisp",
    aulas: ["aula-03", "aula-04", "aula-05"],
    unidade: "Unidade 2",
    descricao: "Expressões-S, em que a sintaxe concreta é literalmente a AST; aqui o léxico e a sintaxe são formalizados com REGEX, BNF e EBNF.",
    conceitos: [
      { texto: "Expressões-S: notação prefixa totalmente parentizada.", aulas: ["aula-03"] },
      { texto: "AST (árvore de sintaxe abstrata); sintaxe concreta idêntica à sintaxe abstrata.", aulas: ["aula-03"] },
      { texto: "Avaliador recursivo sobre listas Python aninhadas (a estrutura já é a AST).", aulas: ["aula-03"] },
      { texto: "Operações de aridade variável e entrada de dados `?`.", aulas: ["aula-04"] },
      { texto: "Léxico formalizado com REGEX e sintaxe com BNF; exemplo de derivação sintática.", aulas: ["aula-04"] },
      { texto: "Parser descendente recursivo derivado da gramática; uso de `peek`/lookahead.", aulas: ["aula-04"] },
      { texto: "BNF × EBNF: EBNF como alternativa mais compacta para expressar a gramática.", aulas: ["aula-05"] },
      { texto: "Sintaxe concreta × sintaxe abstrata: a mesma AST pode ser escrita de mais de uma forma.", aulas: ["aula-05", "aula-06"] },
    ],
  },
  {
    id: "calc",
    nome: "calc",
    familia: "calc",
    base: "calc",
    aulas: ["aula-05", "aula-06", "aula-07", "aula-08"],
    unidade: "Unidades 2–3",
    descricao: "Notação infixa convencional, com precedência e associatividade, e a semântica operacional big-step.",
    conceitos: [
      { texto: "Notação infixa (operador entre operandos).", aulas: ["aula-05"] },
      { texto: "Aridade, associatividade e precedência de operadores.", aulas: ["aula-05"] },
      { texto: "Gramáticas BNF e EBNF; projeto da gramática e derivações sintáticas.", aulas: ["aula-05"] },
      { texto: "Transformações de gramáticas: eliminação de produções vazias, eliminação de recursão à esquerda e fatoração à esquerda (gramática LL(1)).", aulas: ["aula-06"] },
      { texto: "Parser descendente recursivo derivado da gramática.", aulas: ["aula-06"] },
      { texto: "RPN, expressões-S e notação infixa produzem a mesma AST: sintaxe e semântica são dimensões independentes.", aulas: ["aula-06"] },
      { texto: "Semântica operacional big-step/natural: julgamento ⟨e, ρ⟩ ⇓ v e regras de inferência (dedução natural).", aulas: ["aula-07"] },
      { texto: "Domínios semânticos: Val, Env e Erro; ambientes vazios em calc.", aulas: ["aula-07"] },
      { texto: "Regras de erro: DivZero e propagação ErrEsq/ErrDir.", aulas: ["aula-07"] },
      { texto: "Operadores unários e operações semânticas totais via lift.", aulas: ["aula-08"] },
    ],
  },
  {
    id: "aljabr",
    nome: "aljabr v3",
    familia: "aljabr",
    base: "aljabr",
    aulas: ["aula-08", "aula-09", "aula-11", "aula-12", "aula-14", "aula-15"],
    unidade: "Unidades 3–4",
    descricao: "A linguagem funcional do curso até a v3: variáveis e ambientes, funções e closures, recursão e condicionais. É a base puramente funcional da qual nascem os ramos de dados (v4), estado (algora) e tipos (church).",
    conceitos: [
      { texto: "Variáveis e vinculação local `let … in …`; ambiente Env = Var ⇀ Val.", aulas: ["aula-08"] },
      { texto: "Escopo léxico, sombreamento (shadowing) e variável não vinculada/livre.", aulas: ["aula-08"] },
      { texto: "Avaliação por substituição textual × avaliação por ambiente; divergência quando funções entram em cena.", aulas: ["aula-08", "aula-15"] },
      { texto: "Lambdas `fn (…) => …`, aplicação de função e currying como alternativa não adotada.", aulas: ["aula-09", "aula-11"] },
      { texto: "Closures como tripla (parâmetros, corpo, ambiente de criação) e captura de variáveis livres.", aulas: ["aula-09", "aula-12"] },
      { texto: "Escopo léxico × escopo dinâmico: o que muda se a função capturar o ambiente de chamada.", aulas: ["aula-09", "aula-14"] },
      { texto: "Funções de primeira classe e funções de alta ordem: passar, retornar, armazenar e criar funções em tempo de execução.", aulas: ["aula-14"] },
      { texto: "`if..then..else` como forma especial, condição numérica (0 é falso), `letrec` restrito a lambdas e recursão.", aulas: ["aula-14"] },
      { texto: "Comparações `==` e `<`; booleanos codificados com funções (Church booleans) como dados codificados.", aulas: ["aula-12", "aula-14"] },
      { texto: "Transparência referencial e linguagem funcional pura: o que foi introduzido e, principalmente, o que não foi introduzido (mutação).", aulas: ["aula-14", "aula-15"] },
      { texto: "Açúcar sintático/desugaring: `def` como açúcar, `let` como açúcar de aplicação; núcleo × formas derivadas.", aulas: ["aula-15"] },
      { texto: "Avaliação estrita, exceto `if`; o limite de v2 e as alternativas com thunks e o combinador Z.", aulas: ["aula-14"] },
    ],
  },
  {
    id: "aljabr-v4",
    nome: "aljabr v4",
    familia: "aljabr",
    base: "aljabr",
    aulas: ["aula-17", "aula-19"],
    unidade: "Unidade 7",
    descricao: "Extensão de aljabr v3 com tipos algébricos de dados (soma, produto e recursão) e `match`: o caminho funcional para modelar dados compostos.",
    conceitos: [
      { texto: "Tipos algébricos: produto (E), soma (OU com etiqueta) e tipos recursivos (Lista, Expr).", aulas: ["aula-17"] },
      { texto: "Construtores/etiquetas (Tag) e valores etiquetados `K(v₁, …, vₙ)`.", aulas: ["aula-17"] },
      { texto: "`match`/casamento de padrões: variável, curinga `_`, literal, construtor e padrões aninhados.", aulas: ["aula-17"] },
      { texto: "Ordem dos ramos, primeiro que casa, escopo das variáveis do padrão e `MatchNenhum`.", aulas: ["aula-17"] },
      { texto: "Exaustividade e o nome do tipo como documentação: a linguagem continua dinamicamente tipada.", aulas: ["aula-17"] },
      { texto: "ADTs × objetos: dois caminhos para modelar dados compostos; operações fora × dentro dos dados; estrutura visível × encapsulada.", aulas: ["aula-17", "aula-19"] },
      { texto: "`dataclass` + `match` em Python e armadilhas do `match` (ramo esquecido, `case Num:`, ordem).", aulas: ["aula-17"] },
      { texto: "Construtores inválidos/aridade e ausência de igualdade estrutural entre valores etiquetados.", aulas: ["aula-17"] },
    ],
  },
  {
    id: "algora",
    nome: "algora",
    familia: "algora",
    base: "algora",
    aulas: ["aula-15", "aula-16", "aula-17"],
    unidade: "Unidades 5–6",
    descricao: "A evolução imperativa de aljabr: estado e mutação (`var`, `:=`, `def`, blocos) e o comando `while`.",
    conceitos: [
      { texto: "Separação ambiente × store (ρ, σ); ambiente associa nomes a localizações e store associa localizações a valores.", aulas: ["aula-15"] },
      { texto: "`var` e atribuição mutável `:=`; consulta de variável no store.", aulas: ["aula-15"] },
      { texto: "Aliasing: dois nomes apontando para a mesma localização; efeitos colaterais.", aulas: ["aula-15"] },
      { texto: "Closures sobre localizações mutáveis: o contador que mantém estado entre chamadas.", aulas: ["aula-15"] },
      { texto: "Store mutável × imutável; mutação na linguagem × mutação na implementação.", aulas: ["aula-15"] },
      { texto: "Perda da substituição de iguais e ameaça à transparência referencial.", aulas: ["aula-15"] },
      { texto: "Declaração de função nomeada `def` e blocos `{ … }` com retorno implícito.", aulas: ["aula-16"] },
      { texto: "Comandos × expressões: julgamento ⟨p, ρ, σ⟩ ⇓ ⟨v, ρ₁, σ₁⟩ e orientação a expressões × comandos.", aulas: ["aula-16"] },
      { texto: "Comando de repetição `while`; condição numérica e regras WhileFalso, WhileVerd e WhileCondFuncao.", aulas: ["aula-17"] },
      { texto: "Semântica parcial: `while 1 { }` não tem derivação; a não-terminação aparece nas regras.", aulas: ["aula-17"] },
      { texto: "Sequenciamento de comandos em blocos e descarte do ambiente final do corpo do laço.", aulas: ["aula-16", "aula-17"] },
    ],
  },
  {
    id: "minitalk",
    nome: "minitalk",
    familia: "minitalk",
    base: "algora",
    aulas: ["aula-18", "aula-19"],
    unidade: "Unidade 7",
    descricao: "A linha de objetos de algora (v3): records + closures + estado mutável, sem `class`, `new` ou `this`. Também chamada de algora com objetos.",
    conceitos: [
      { texto: "Records `{ k: e, … }` (incluindo `{}` vazio), acesso `e.n` e atribuição `e.n := e`.", aulas: ["aula-18"] },
      { texto: "Objetos = records + closures + estado mutável; sem `class`, `new` ou `this`.", aulas: ["aula-18"] },
      { texto: "Identidade, estado e comportamento de objetos; aliasing de objetos.", aulas: ["aula-18", "aula-19"] },
      { texto: "Métodos como campos que guardam closures; construtor como função que cria, equipa e devolve o record.", aulas: ["aula-18"] },
      { texto: "Progressão closure sobre variável → dispatcher/message passing → record como feixe de closures.", aulas: ["aula-18"] },
      { texto: "Estado público (campo do record) × privado (variável capturada); encapsulamento via escopo léxico.", aulas: ["aula-18", "aula-19"] },
      { texto: "Agregação × encapsulamento; information hiding e invariantes (exemplo da conta com saldo ≥ 0).", aulas: ["aula-19"] },
      { texto: "`this`/`self`/`obj` como variável comum; métodos destacados continuam funcionando por serem closures.", aulas: ["aula-19"] },
      { texto: "Herança e polimorfismo sem `class`: a subclasse reusa o construtor da superclasse e sobrescreve campos; ligação tardia/despacho dinâmico.", aulas: ["aula-19"] },
      { texto: "ADTs × objetos e o problema da expressão (Wadler): nova variante × nova operação; cada estilo é aberto em uma dimensão e fechado na outra.", aulas: ["aula-19"] },
      { texto: "Alternativas e história: Visitor, traits, type classes, protocols, interfaces; Algol W, Simula 67, Smalltalk, Self, ML/Haskell/Rust.", aulas: ["aula-19"] },
    ],
  },
  {
    id: "church",
    nome: "church",
    familia: "church",
    base: "church",
    aulas: ["aula-20", "aula-21", "aula-22"],
    unidade: "Unidade 8",
    descricao: "aljabr v3 com anotações de tipo e verificação estática (Γ ⊢ e : τ), com apagamento de tipos antes da execução.",
    conceitos: [
      { texto: "Sistema de tipos e tipo como classificação de valores; verificação antes da execução.", aulas: ["aula-20"] },
      { texto: "Tipo `Bool` distinto de `Num`; literais verdadeiro/falso; comparações devolvem `Bool`; `if` exige `Bool`.", aulas: ["aula-20"] },
      { texto: "Anotações de tipo obrigatórias nos parâmetros e no retorno do `letrec`; sem inferência automática.", aulas: ["aula-20"] },
      { texto: "Tipos de função `(τ₁, …, τₙ) -> τ` e igualdade estrutural de tipos.", aulas: ["aula-20", "aula-21"] },
      { texto: "Contexto de tipos Γ, julgamento Γ ⊢ e : τ e assinaturas dos operadores.", aulas: ["aula-21"] },
      { texto: "Regras de tipo por construção: T-Num, T-Verd, T-Falso, T-Var, T-Let, T-Op, T-OpUn, T-Lam, T-App, T-If e T-LetRec.", aulas: ["aula-21"] },
      { texto: "Apagamento de tipos: a execução é a de aljabr v3 e o interpretador ignora as anotações.", aulas: ["aula-20", "aula-21"] },
      { texto: "Propriedades do verificador: determinismo e terminação; segurança de tipos (enunciada) e conservadorismo.", aulas: ["aula-21"] },
      { texto: "O que o verificador promete e não promete: `1 / 0` é bem tipado e dá erro; `letrec f = … => f(n)` é bem tipado e não termina.", aulas: ["aula-20", "aula-22"] },
      { texto: "Tipagem estática × dinâmica e o jargão tipagem forte × fraca.", aulas: ["aula-22"] },
      { texto: "Inferência de tipos/Hindley–Milner, polimorfismo e recursão mútua como dívidas ou fora de escopo.", aulas: ["aula-20", "aula-22"] },
      { texto: "O verificador como terceira forma de dar significado a programas: prevê propriedades sem executar.", aulas: ["aula-20"] },
      { texto: "Força de especificação: da execução à verificação estática, com gancho para contratos e invariantes.", aulas: ["aula-22"] },
      { texto: "Cobertura do verificador: aritmética + variáveis + funções + `letrec`/`if`; não cobre objetos, `match` nem algora.", aulas: ["aula-20", "aula-21"] },
    ],
  },
];

/* versões implementadas, agrupadas pela linguagem-base de cada nó */
const VERSOES = {
  rpn: {
    nome: "rpn",
    itens: [
      { versao: "v1", aulas: ["aula-01"] },
      { versao: "v2", aulas: ["aula-02"] },
    ],
  },
  mlisp: {
    nome: "mlisp",
    itens: [
      { versao: "v1", aulas: ["aula-03"] },
      { versao: "v2", aulas: ["aula-04"] },
      { versao: "v3", aulas: ["aula-05"] },
      { versao: "v4", aulas: ["aula-05"] },
    ],
  },
  calc: {
    nome: "calc",
    itens: [
      { versao: "v1", aulas: ["aula-06"] },
      { versao: "v2", aulas: ["aula-07"] },
      { versao: "v3", aulas: ["aula-07"] },
      { versao: "v4", aulas: ["aula-08"] },
    ],
  },
  aljabr: {
    nome: "aljabr",
    itens: [
      { versao: "v1", aulas: ["aula-08"] },
      { versao: "v2", aulas: ["aula-12"] },
      { versao: "v3", aulas: ["aula-14"] },
      { versao: "v4", aulas: ["aula-17"] },
    ],
  },
  algora: {
    nome: "algora",
    itens: [
      { versao: "v1", aulas: ["aula-16"] },
      { versao: "v2", aulas: ["aula-17"] },
      { versao: "v3", aulas: ["aula-18"] },
    ],
  },
  church: {
    nome: "church",
    itens: [{ versao: "v1", aulas: ["aula-20"] }],
  },
};

/* arestas direcionadas: `de` deriva `para` (seta aponta para o descendente) */
const ARESTAS = [
  { de: "rpn",        para: "mlisp" },
  { de: "mlisp",      para: "calc" },
  { de: "calc",       para: "aljabr" },
  // ponto de ramificação: aljabr v3 dá origem a dados, estado e tipos
  { de: "aljabr",     para: "aljabr-v4" },
  { de: "aljabr",     para: "algora" },
  { de: "aljabr",     para: "church" },
  { de: "algora",     para: "minitalk" },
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
  </marker>
  <marker id="seta-destaque" viewBox="0 0 10 10" refX="8.5" refY="5"
          markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M 0 0.5 L 9 5 L 0 9.5 z" fill="#58a6ff"></path>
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
      // cada nível ocupa uma coluna fixa: descendentes sempre à direita
      no.alvoX = x;
      no.x = x;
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
    // mantém a coluna do nível: o fluxo temporal cresce da esquerda para a direita
    if (no.fx === null && no.alvoX != null) {
      no.x = no.alvoX;
      no.vx = 0;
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
  if (selecionado) {
    // apenas a linhagem de precursoras é destacada
    let p = paisDe.get(selecionado);
    while (p) {
      ehAncestral.add(p);
      p = paisDe.get(p);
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
      // só os arcos da linhagem de precursoras ficam em destaque;
      // arcos para ramos laterais ou descendentes ficam esmaecidos
      const naCadeia =
        ar.para === selecionado ||
        (ehAncestral.has(ar.de) && ehAncestral.has(ar.para));
      cls += naCadeia ? " destaque" : " dim";
      if (ar.para === selecionado) {
        cls += " entrada";
        linha.setAttribute("marker-end", "url(#seta-destaque)");
      }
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
      else if (ehAncestral.has(l.id)) cls += " destaque";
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

  const rotuloAula = (a) => "Aula " + a.slice(-2);
  const linkAula = (a) =>
    `<a class="link-aula" href="${URL_BASE_AULAS}/${a}" target="_blank" rel="noopener">${rotuloAula(a)}</a>`;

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
      return `<span class="${cls}">${escapar(rotuloNo(n))}</span>`;
    })
    .join('<span class="chip seta">→</span>');

  const base = VERSOES[l.base];
  const blocoVersoes = base
    ? `
    <div class="bloco">
      <h3>Versões implementadas${base.nome !== l.nome ? ` de ${escapar(base.nome)}` : ""}</h3>
      <ul class="versoes-lista">${base.itens
        .map(
          (v) => `
        <li class="versao-item">
          <span class="versao-nome">${escapar(v.versao)}</span>
          <span class="aulas-conceito">${v.aulas.map(linkAula).join("")}</span>
        </li>`
        )
        .join("")}
      </ul>
    </div>`
    : "";

  document.getElementById("detalhe-conteudo").innerHTML = `
    <div class="detalhe-nome">
      <h2 style="color:${cor}">${escapar(l.nome)}</h2>
    </div>
    <div>
      <span class="selo familia" style="color:${cor}; border-color:${cor}">${escapar(FAMILIAS[l.familia].rotulo)}</span>
      <span class="selo">${escapar(l.unidade)}</span>
      <span class="selo">${l.aulas.length} aulas</span>
    </div>
    <p class="descricao">${escapar(l.descricao)}</p>
    <div class="bloco">
      <h3>Aulas cobertas</h3>
      <div class="aulas-lista">${l.aulas.map(linkAula).join("")}</div>
    </div>
    <div class="bloco">
      <h3>Conceitos / elementos adicionados</h3>
      <ul>${l.conceitos
        .map((c) => {
          const texto = typeof c === "string" ? c : c.texto;
          const refs = typeof c === "string" ? [] : c.aulas || [];
          const refsHtml = refs.length
            ? `<span class="aulas-conceito">${refs.map(linkAula).join("")}</span>`
            : "";
          return `<li><span>${escapar(texto)}${refsHtml}</span></li>`;
        })
        .join("")}</ul>
    </div>
    <div class="bloco">
      <h3>Linhagem de derivação</h3>
      <div class="linhagem">${chips}</div>
    </div>${blocoVersoes}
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
