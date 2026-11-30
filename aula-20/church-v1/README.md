# Especificação de `church`

A LP `church` versão `v1` é a LP `aljabr` versão `v3` com **anotações de tipo**
e um **verificador estático de tipos**. Principais mudanças em comparação a
`aljabr` v3:

- inclui o tipo `Bool`, distinto de `Num`, com os literais `verdadeiro` e `falso`;
- inclui a sintaxe de **tipos** (`Num`, `Bool` e tipos de função
  `(τ₁, …, τₙ) -> τ`) e as **anotações** de tipo nos parâmetros de `fn` e no
  retorno de `letrec`;
- inclui uma nova etapa, a **verificação estática**, especificada por regras de
  tipo $\Gamma \vdash e : \tau$;
- a **semântica dinâmica** continua sendo a de `aljabr` v3: os tipos são
  **apagados** antes da execução.

Esta especificação é **auto-contida**: reúne tudo o que foi especificado em
`aljabr` v1, v2 e v3 e acrescenta o que é próprio de `church`. Marcamos o que é
novo em relação a `aljabr` v3 com `← NOVO` e `← ALTERADO`.

## 0. Visão geral: o pipeline

```text
  código fonte
       ↓
   [ lexer ]            ← especificado por REGEX                 (Seção 1)
       ↓
    tokens
       ↓
  [ parser ]            ← especificado por EBNF                  (Seção 2)
       ↓
  AST com anotações
       ↓
[ verificador ]         ← especificado por regras Γ ⊢ e : τ      (Seção 4)   ← NOVO
       ↓
 AST aprovada + tipo τ
       ↓
[ interpretador ]       ← especificado por regras ⟨e, ρ⟩ ⇓ v     (Seção 3)
       ↓
   resultado
```

Um programa pode ser recusado em quatro momentos distintos:

| Etapa         | Erro                                   | Exemplo                                  |
|---------------|----------------------------------------|------------------------------------------|
| lexer         | erro **léxico**                        | `2 @ 3`, `fn (x: Foo) => x`              |
| parser        | erro **sintático**                     | `fn (x) => x`, `1 < 2 < 3`               |
| verificador   | erro de **tipo** (semântica estática)  | `2 + verdadeiro`, `x + 1`                |
| interpretador | erro **dinâmico** (semântica dinâmica) | `1 / 0`                                  |

Um programa rejeitado em uma das três primeiras etapas **nunca executa**. Um
programa aprovado pelo verificador executa exatamente como em `aljabr` v3: o
interpretador **ignora** as anotações (decisão de _apagamento de tipos_,
Seção 6).

## 1. Léxico

As categorias léxicas de `church` são as seguintes. A ordem em que as regras
são tentadas importa e é a indicada abaixo (as palavras reservadas e os nomes
de tipo são tratados pela estratégia descrita adiante).

```text
INTEIRO    ::=  [0-9]+
NOME       ::=  [a-z_][a-z0-9_]*       (exceto as palavras reservadas)
LET        ::=  let
IN         ::=  in
FN         ::=  fn
LETREC     ::=  letrec
IF         ::=  if
THEN       ::=  then
ELSE       ::=  else
VERDADEIRO ::=  verdadeiro             ← NOVO
FALSO      ::=  falso                  ← NOVO
TNUM       ::=  Num                    ← NOVO
TBOOL      ::=  Bool                   ← NOVO
POW        ::=  \*\*
ADD        ::=  \+
SUB        ::=  -
MULT       ::=  \*
DIV        ::=  /
EQEQ       ::=  ==
LT         ::=  <
EQUAL      ::=  =
ARROW      ::=  =>
TARROW     ::=  ->                     ← NOVO  (seta de tipo)
COLON      ::=  :                      ← NOVO
COMMA      ::=  ,
LPAREN     ::=  \(
RPAREN     ::=  \)
```

**Espaços em branco** (espaço, tabulação e quebra de linha) separam tokens e
são descartados.

**Palavras reservadas.** São nove: `let`, `in`, `fn`, `letrec`, `if`, `then`,
`else`, `verdadeiro` e `falso`. Nenhuma pode ser usada como nome de variável.

**Nomes de tipo.** `Num` e `Bool` são categorias léxicas próprias (`TNUM` e
`TBOOL`). Como começam com letra maiúscula, **nunca casam com `NOME`**.

> A estratégia no LEXER é a mesma de `aljabr`: casar uma _palavra_
> (`[A-Za-z_][A-Za-z0-9_]*`) e, depois do match, decidir a categoria:
>
> 1. se a palavra casa com `NOME` e está no mapa de palavras reservadas,
>    retorna o token da palavra reservada;
> 2. se casa com `NOME` e não está no mapa, retorna `NOME`;
> 3. se é exatamente `Num` ou `Bool`, retorna `TNUM` ou `TBOOL`;
> 4. caso contrário (palavra iniciada por maiúscula que não é `Num` nem
>    `Bool`), **erro léxico**.

Como sempre, a reserva vale para o lexema **inteiro**: `verdadeiro1` e `falsos`
são `NOME`s válidos; `Numero`, `Foo` e `Num1` são erros léxicos.

**Ordem das regras.** Pares de tokens que compartilham prefixo devem ser
tentados do mais longo para o mais curto:

- `**` antes de `*` (para não confundir `**` com dois `*`);
- `==` e `=>` antes de `=` (para não confundir com `=` seguido de `=` ou `>`);
- `->` antes de `-` (para não confundir com `-` seguido de `>`) ← NOVO.

Observe que `->` (seta de **tipo**) e `=>` (seta de **função**) são tokens
diferentes: a primeira separa os parâmetros do retorno em um **tipo**, a
segunda separa os parâmetros do corpo em um **lambda**.

O léxico não sabe nada sobre tipos: `Num`, `:` e `->` são apenas palavras da
linguagem. Quem sabe que `(Num) -> Bool` é um tipo é o parser.

**Exemplo.** O programa `fn (f: (Num) -> Bool) => f(1)` é tokenizado como:

| Lexema | Categoria |
|--------|-----------|
| `fn`   | `FN`      |
| `(`    | `LPAREN`  |
| `f`    | `NOME`    |
| `:`    | `COLON`   |
| `(`    | `LPAREN`  |
| `Num`  | `TNUM`    |
| `)`    | `RPAREN`  |
| `->`   | `TARROW`  |
| `Bool` | `TBOOL`   |
| `)`    | `RPAREN`  |
| `=>`   | `ARROW`   |
| `f`    | `NOME`    |
| `(`    | `LPAREN`  |
| `1`    | `INTEIRO` |
| `)`    | `RPAREN`  |

## 2. Sintaxe

Os parênteses da _linguagem_ são `LPAREN`/`RPAREN`; os parênteses `( … )` da
EBNF são meta-símbolos.

### 2.1 Conceitual, idealizada

```python
exp ::= INTEIRO                                   (número inteiro)
      | verdadeiro | falso                        (literais booleanos)           ← NOVA SINTAXE
      | NOME                                      (identificador/variável)
      | let NOME = exp1 in exp2                   (vinculação local)
      | letrec NOME = fn (params) : tipo => exp1 in exp2
                                                  (vinculação recursiva)         ← ALTERADA
      | fn (params) => exp                        (lambda)                       ← ALTERADA
      | exp1(exp2, ..., expn)                     (aplicação)
      | if exp1 then exp2 else exp3               (condicional)
      | exp1 == exp2                              (igualdade)
      | exp1 < exp2                               (menor que)
      | exp1 + exp2                               (soma)
      | exp1 - exp2                               (subtração)
      | exp1 * exp2                               (multiplicação)
      | exp1 / exp2                               (divisão inteira)
      | exp1 ** exp2                              (exponenciação)
      | + exp1                                    (+ unário)
      | - exp1                                    (- unário)
      | (exp)                                     (parênteses)

params ::= NOME : tipo { , NOME : tipo }                                          ← ALTERADA

tipo   ::= Num                                    (números)                      ← NOVA SINTAXE
         | Bool                                   (booleanos)                    ← NOVA SINTAXE
         | (tipo1, ..., tipon) -> tipo            (funções de n ≥ 0 argumentos)  ← NOVA SINTAXE
```

### 2.2 EBNF efetiva usada

Esta é a EBNF efetiva a usar para derivar o parser.

```text
exp     ::= let NOME = exp in exp
          | letrec NOME = fn LPAREN [ params ] RPAREN : tipo => exp in exp     ← ALTERADO
          | fn LPAREN [ params ] RPAREN => exp
          | if exp then exp else exp
          | comp
comp    ::= soma [ ( == | < ) soma ]
soma    ::= termo { ( + | - ) termo }
termo   ::= fator { ( * | / ) fator }
fator   ::= unario [ ** fator ]
unario  ::= [ + | - ] chamada
chamada ::= atomo { LPAREN [ args ] RPAREN }
atomo   ::= INTEIRO | NOME | verdadeiro | falso                                ← ALTERADO
          | LPAREN exp RPAREN
params  ::= param { , param }                                                  ← ALTERADO
param   ::= NOME : tipo                                                        ← NOVO
args    ::= exp { , exp }
tipo    ::= Num | Bool                                                         ← NOVO
          | LPAREN [ tipos ] RPAREN -> tipo
tipos   ::= tipo { , tipo }                                                    ← NOVO
```

Na EBNF acima, `:` é o token `COLON`, `->` é `TARROW`, `=>` é `ARROW`, e
`Num`, `Bool`, `verdadeiro` e `falso` são `TNUM`, `TBOOL`, `VERDADEIRO` e
`FALSO`.

Mudanças em relação a `aljabr` v3:

1. `atomo` ganhou os literais `verdadeiro` e `falso`;
2. `params` agora é uma lista de `param`, e cada `param` tem a forma
   `NOME : tipo` (a anotação é **obrigatória**);
3. o `letrec` exige o tipo de retorno entre o `)` e o `=>`;
4. nasceu a categoria sintática `tipo` (com `tipos` auxiliar).

A gramática continua LL(1): `LETREC`, `IF`, `FN` e `LET` decidem a alternativa
de `exp`; `==` ou `<` decidem se `comp` tem o lado direito opcional; `NOME` ou
`RPAREN` decidem se há `params`, `args` ou `tipos`; `TNUM`, `TBOOL` ou `LPAREN`
decidem a alternativa de `tipo`; `COLON` ou `ARROW` depois do `RPAREN` decidem
se estamos num `letrec` ou num `fn` comum; e um `LPAREN` logo após um `atomo`
só pode iniciar uma aplicação.

#### Precedência e associatividade

Da **menor** para a **maior** precedência (a EBNF acima as codifica):

| Nível     | Construção                       | Associatividade                 |
|-----------|----------------------------------|---------------------------------|
| `exp`     | `let`, `letrec`, `fn`, `if`      | (o corpo se estende o máximo possível) |
| `comp`    | `==`, `<`                        | **não associativa**             |
| `soma`    | `+`, `-` (binários)              | à esquerda                      |
| `termo`   | `*`, `/`                         | à esquerda                      |
| `fator`   | `**`                             | à **direita**                   |
| `unario`  | `+`, `-` (unários)               | —                               |
| `chamada` | `f(…)(…)`                        | à esquerda: `f(1)(2) = (f(1))(2)` |
| `atomo`   | literais, nomes, `( exp )`       | —                               |

Consequências a registrar:

- `1 < 2 < 3` é rejeitado pelo **parser** (`comp` não é associativa); já
  `(1 < 2) < 3` é sintaticamente válido (e é rejeitado depois, pelo
  verificador);
- `let`, `letrec`, `fn` e `if` só aparecem onde a gramática espera uma `exp`
  (corpo de `fn`, ramos de `if`, argumentos, entre parênteses, etc.). Como
  operando de operador, só com parênteses: `1 + if verdadeiro then 2 else 3` é
  rejeitado, mas `1 + (if verdadeiro then 2 else 3)` é aceito;
- como `unario` liga mais forte que `**` (`fator ::= unario [ ** fator ]`),
  `-2 ** 2` é `(-2) ** 2`; para `-(2 ** 2)` os parênteses são necessários.

#### Decisões de design codificadas na gramática

- **Anotação obrigatória.** Como `params` exige `: tipo` em cada parâmetro,
  `fn (x) => x` **não é** um programa de `church`: é erro **sintático**, e não
  de tipo.
- **Função comum sem anotação de retorno.** Só o `letrec` tem `: tipo` após os
  parênteses. `fn (x: Num) : Num => x` é erro sintático.
- **Associatividade da seta de tipo.** Na regra de `tipo`, o que vem **depois**
  da seta é um `tipo` completo; por isso `->` é associativo à **direita**:

  ```text
  (Num) -> (Num) -> Num      # é (Num) -> ((Num) -> Num)
  ```

  Pelo mesmo motivo, **o lado esquerdo da seta é sempre uma lista parentesada
  de tipos** e não há como parentesar um tipo sem seta: `(Num) -> (Num)` é erro
  sintático, porque o segundo `(Num)` seria seguido de `->`.
- **Lista de parâmetros do tipo sempre parentesada**, mesmo com um parâmetro ou
  nenhum: `(Num) -> Num`, `() -> Bool`. Assim, `(f: Num -> Num)` é erro
  sintático; o correto é `(f: (Num) -> Num)`.
- **Sem anotação em `let`.** `let x: Num = 1 in x` é erro sintático: o tipo de
  `x` é calculado pelo verificador.
- **Sem `Bool` como expressão de tipo em posição de valor.** Um tipo não é uma
  expressão: `Num` sozinho é erro sintático.

### 2.3 Sintaxe abstrata

A sintaxe abstrata ignora parênteses, vírgulas, `:` e setas. As anotações viram
**tipos**, que também são árvores.

**Expressões:**

| Nó                                              | Forma concreta                                   |
|-------------------------------------------------|--------------------------------------------------|
| `Num(n)`                                        | `n`                                              |
| `Bool(b)`                                       | `verdadeiro` (`b = True`), `falso` (`b = False`) ← NOVO |
| `Var(x)`                                        | `x`                                              |
| `Let(x, e1, e2)`                                | `let x = e1 in e2`                               |
| `BinOp(op, e1, e2)`                             | `e1 op e2`, para `op ∈ {+, -, *, /, **, ==, <}`  |
| `UnOp(op, e)`                                   | `op e`, para `op ∈ {+, -}`                       |
| `Lambda([(x₁, τ₁), …, (xₙ, τₙ)], corpo)`        | `fn (x₁: τ₁, …, xₙ: τₙ) => corpo`  ← ALTERADO    |
| `App(ef, [a₁, …, aₘ])`                          | `ef(a₁, …, aₘ)`                                  |
| `If(c, e1, e2)`                                 | `if c then e1 else e2`                           |
| `LetRec(f, Lambda(params, corpo_fn), τ_ret, e2)`| `letrec f = fn (params) : τ_ret => corpo_fn in e2` ← ALTERADO |

**Tipos** (uma segunda sintaxe abstrata, a dos tipos):

```text
τ ::= Num                              TNum
    | Bool                             TBool
    | (τ₁, …, τₙ) -> τ    (n ≥ 0)      TFun([τ₁, …, τₙ], τ)
```

Exemplos de sintaxe concreta → sintaxe abstrata:

| Programa                                    | AST                                                                |
|---------------------------------------------|--------------------------------------------------------------------|
| `verdadeiro`                                | `Bool(True)`                                                       |
| `fn (x: Num) => x + 1`                      | `Lambda([("x", TNum)], BinOp("+", Var("x"), Num(1)))`              |
| `fn (f: (Num) -> Bool) => f(1)`             | `Lambda([("f", TFun([TNum], TBool))], App(Var("f"), [Num(1)]))`    |
| `fn () => 42`                               | `Lambda([], Num(42))`                                              |
| `letrec f = fn (n: Num) : Num => n in f(1)` | `LetRec("f", Lambda([("n", TNum)], Var("n")), TNum, App(Var("f"), [Num(1)]))` |

Dois tipos são **iguais** quando são a mesma árvore: mesmos construtores, mesmo
número de parâmetros, parâmetros iguais dois a dois e retornos iguais. Em
`church`, a igualdade de tipos é **estrutural**.

> **Questão de projeto (herdada de `aljabr` v2):** se a AST for feita de
> listas, `Lambda`, `App`, `If` e `LetRec` podem ser confundidos com operadores
> unários e binários pelo tamanho da lista. A especificação não impõe a
> representação, mas exige que o `eval` e o verificador distingam todos os nós
> acima sem ambiguidade (por exemplo, com `dataclass`es, um por nó).

## 3. Semântica dinâmica

A semântica dinâmica é expressa no estilo semântica operacional big-step (ou
semântica natural), baseada em regras de derivação. **Os domínios e as regras de
avaliação de `church` são os de `aljabr` v3**, com a única adição dos dois
literais booleanos.

> **Apagamento de tipos.** `Bool` é um tipo que existe **apenas no
> verificador**. Em tempo de execução não há valores booleanos: as comparações
> devolvem `1` ou `0`, `verdadeiro` vale `1`, `falso` vale `0` e `if` testa
> "diferente de zero". As anotações de tipo nunca são consultadas pelo
> interpretador.

### 3.1 Domínios semânticos

| Domínio                                                                  | Descrição                                            |
|--------------------------------------------------------------------------|------------------------------------------------------|
| $ℝ$                                                                      | Os números reais.                                    |
| $\mathrm{Clo} = \mathrm{Var}^* \times \mathrm{Exp} \times \mathrm{Env}$  | _Closures_: (parâmetros, corpo, ambiente de criação) |
| $\mathrm{Val} = ℝ ∪ \mathrm{Clo} ∪ \\{ \mathtt{erro} \\}$                | Valores possíveis                                    |
| $\mathrm{Env} = \mathrm{Var} ⇀ \mathrm{Val}$                             | Ambientes                                            |

> **Notas:**
> - `Var` é o conjunto (infinito) de identificadores válidos da linguagem.
> - Em $\mathrm{Clo}$, os parâmetros são apenas os **nomes** $p_1, \ldots, p_n$:
>   as anotações de tipo não fazem parte do closure. O closure de
>   `fn (x: Num) => e` é $\mathsf{clo}((x), e, \rho)$, igual ao de
>   `fn (x) => e` em `aljabr`.
> - Não há valor booleano em $\mathrm{Val}$: `Bool` não existe na execução.

Closures serão expressos como $\mathsf{clo}((p_1, \ldots, p_n),\, e,\, \rho)$.

**Notação.** Para vincular vários parâmetros de uma vez, usaremos a extensão
sucessiva do ambiente:

$$
\rho[p_1 \mapsto v_1, \ldots, p_n \mapsto v_n]
= (\cdots(\rho[p_1 \mapsto v_1])[p_2 \mapsto v_2] \cdots)[p_n \mapsto v_n]
$$

Como sempre, $\rho[x \mapsto v]$ é uma **nova** função, igual a $\rho$ exceto
que associa $x$ a $v$ (escondendo qualquer associação anterior de $x$). O
ambiente inicial é $\emptyset$.

### 3.2 Operações semânticas e operadores

Para simplificar as regras de inferência, usaremos apenas operações semânticas
totais, obtidas através de um _lift_. Ou seja, as operações retornarão
$\mathrm{erro}$ para todo valor do domínio em que a original esteja indefinida.
As funções lifted também devem propagar erros em estilo monádico. Esta decisão
permite eliminar as regras de inferência para lidar com erros de funções
parciais e as regras de propagação de erro.

**Notação** Nos referiremos às operações semânticas com a notação
$f_{\text{op}}$ (original) e $f_{\text{op}}^{\uparrow}$ (_lifted_), para a
operação relacionada ao operador $\text{op}$. Por exemplo, para a operação de
soma podemos usar $f_{+}$ (original) e $f_{+}^{\uparrow}$ (_lifted_).

As operações semânticas originais são:

| Operador       | Operação original                                                                       |
|----------------|-----------------------------------------------------------------------------------------|
| `+` `-` `*`    | $f : ℝ \times ℝ \to ℝ$ (soma, subtração, multiplicação), totais                         |
| `/`            | $f_{/} : ℝ \times ℝ \rightharpoonup ℝ$, divisão **inteira**; **indefinida** se $v_2 = 0$ |
| `**`           | $f_{**} : ℝ \times ℝ \rightharpoonup ℝ$, exponenciação; indefinida onde a exponenciação não é definida |
| `==` `<`       | $f_{==}, f_{<} : ℝ \times ℝ \to \\{0, 1\\}$, totais (valem $1$ se a relação vale e $0$ caso contrário) |
| `+` `-` (unários) | $f : ℝ \rightharpoonup ℝ$ (identidade e negação), totais                             |

Se assumirmos que cada operação semântica original binária é uma função parcial

$$
f_{\mathrm{op}} : \mathbb{R} \times \mathbb{R} \rightharpoonup \mathbb{R},
$$

podemos definir sua versão _lifted_ como uma função total

$$
f_{\mathrm{op}}^{\uparrow} :
\mathrm{Val} \times \mathrm{Val}
\to
\mathrm{Val},
$$

em que $\mathrm{Val} = \mathbb{R} \cup \mathrm{Clo} \cup \\{ \mathbf{erro} \\}$. A
função _lifted_ propaga $\mathbf{erro}$ e transforma em $\mathbf{erro}$ qualquer
aplicação da operação original para a qual ela não esteja definida:

$$
f_{\mathrm{op}}^{\uparrow}(v_1,v_2) =
\begin{cases}
\mathbf{erro},
  & \text{se } v_1 = \mathbf{erro}\ \text{ou}\ v_2 = \mathbf{erro}, \\
f_{\mathrm{op}}(v_1,v_2),
  & \text{se } v_1,v_2 \in ℝ\ \text{e} \ f_{\mathrm{op}}(v_1,v_2)\mathrel{\downarrow}, \\
\mathbf{erro},
  & \text{caso contrário}.
\end{cases}
$$

Aqui, $f_{\mathrm{op}}(v_1,v_2)\mathrel{\downarrow}$ significa que a função
parcial $f_{\mathrm{op}}$ está definida para o par $(v_1,v_2)$ (notação
convencional de lógica matemática, computabilidade e funções parciais). A
versão _lifted_ das operações unárias é análoga, com um único argumento.

> **Observe:** como $\mathrm{Val}$ inclui closures, o "caso contrário" do _lift_
> cobre também as operações aritméticas e as comparações aplicadas a funções. Não
> precisamos de nenhuma regra nova para `q + 1` quando `q` for uma função: o
> _lift_ produz `erro`. (Em `church`, o verificador impede que isso aconteça em
> programas aprovados.)

**Ambiente _lifted_.** Usamos uma versão _lifted_ de $\rho$: para toda variável
$x \notin \mathrm{dom}(\rho)$, definimos $\rho(x) = \mathbf{erro}$. Assim, a
regra (Var) cobre também as variáveis não vinculadas, e não precisamos de uma
regra à parte para isso.

**Convenção de propagação de erro.** As regras de avaliação descrevem apenas o
caso em que as premissas produzem valores "de verdade" (elementos de
$ℝ ∪ \mathrm{Clo}$). Para os demais casos, adotamos uma convenção, declarada
uma única vez, válida para todas as regras:

> se alguma premissa da forma $⟨e, ρ⟩ ⇓ v$ produz $v = \mathbf{erro}$, a regra
> não se aplica e a conclusão é $\mathbf{erro}$.

Esta convenção abrevia as regras de propagação que teríamos que escrever uma a
uma, para cada construção da linguagem. Trata-se do equivalente formal ao
tratamento monádico de erros da implementação: o erro interrompe a avaliação
assim que aparece (erros são **estritos**). Em particular, `let x = 1/0 in 5`
vale `erro`, e não `5`.

### 3.3 Regras de avaliação

#### Literais

$$
\frac{}{\langle n, \rho \rangle \Downarrow n} \quad \text{(Num)}
$$

Os dois literais booleanos são a **única adição** às regras de `aljabr` v3.
Como `Bool` não existe na execução, eles valem `1` e `0`:

$$
\frac{}{\langle \texttt{verdadeiro}, \rho \rangle \Downarrow 1} \quad \text{(Verd)}
\qquad
\frac{}{\langle \texttt{falso}, \rho \rangle \Downarrow 0} \quad \text{(Falso)}
$$

#### Variável

$$
\frac{\rho(x) = v}{\langle x, \rho \rangle \Downarrow v} \quad \text{(Var)}
$$

Se o ambiente associa `x` a `v`, então `x` avalia para `v`. Como $\rho$ é
_lifted_, se $x \notin \mathrm{dom}(\rho)$, então $\rho(x) = \mathbf{erro}$.

#### Operações

Para cada operador binário `op ∈ {+, -, *, /, **, ==, <}`:

$$
\frac{
  \langle e_1, \rho \rangle \Downarrow v_1 \qquad
  \langle e_2, \rho \rangle \Downarrow v_2
}{
  \langle e_1 \text{ op } e_2, \rho \rangle \Downarrow f_{\mathrm{op}}^{\uparrow}(v_1, v_2)
} \quad \text{(Op)}
$$

E para cada operador unário `op ∈ {+, -}`:

$$
\frac{
  \langle e, \rho \rangle \Downarrow v
}{
  \langle \text{op } e, \rho \rangle \Downarrow f_{\mathrm{op}}^{\uparrow}(v)
} \quad \text{(OpUn)}
$$

#### Vinculação local (`let`)

$$
\frac{
  \langle e_1, \rho \rangle \Downarrow v_1 \qquad
  \langle e_2, \rho[x \mapsto v_1] \rangle \Downarrow v_2
}{
  \langle \text{let } x = e_1 \text{ in } e_2, \rho \rangle \Downarrow v_2
} \quad \text{(Let)}
$$

Ou seja, para avaliar `let x = e1 in e2`:

1. avaliamos `e1` no ambiente **corrente** `ρ`, obtendo `v1`;
2. avaliamos `e2` no ambiente **estendido** `ρ[x ↦ v1]`, obtendo `v2`;
3. o resultado é `v2`.

Observe que:

- o ambiente `ρ` **não é modificado**: `ρ[x ↦ v1]` é uma nova função;
- `e1` é avaliada **antes** de `x` ser vinculada, portanto `x` **não** está em
  escopo dentro de `e1` (o `let` **não é recursivo**);
- o escopo de `x` é **estritamente** o corpo `e2`.

#### Condicional

Observe que só **um** caminho aparece nas premissas:

$$
\frac{
  \langle c, \rho \rangle \Downarrow n \quad (n \in ℝ,\ n \neq 0) \qquad
  \langle e_1, \rho \rangle \Downarrow v
}{
  \langle \texttt{if}\ c\ \texttt{then}\ e_1\ \texttt{else}\ e_2,\ \rho \rangle \Downarrow v
} \quad \text{(IfVerd)}
$$

$$
\frac{
  \langle c, \rho \rangle \Downarrow 0 \qquad
  \langle e_2, \rho \rangle \Downarrow v
}{
  \langle \texttt{if}\ c\ \texttt{then}\ e_1\ \texttt{else}\ e_2,\ \rho \rangle \Downarrow v
} \quad \text{(IfFalso)}
$$

$$
\frac{
  \langle c, \rho \rangle \Downarrow v_c \qquad v_c \in \mathrm{Clo}
}{
  \langle \texttt{if}\ c\ \texttt{then}\ e_1\ \texttt{else}\ e_2,\ \rho \rangle \Downarrow \mathbf{erro}
} \quad \text{(IfCond)}
$$

Se a condição avalia para `erro`, vale a convenção de propagação. O caminho
**não escolhido nunca é avaliado**, logo seus erros e sua não-terminação nunca
acontecem. (Em `church`, o `if` é a única construção não estrita.)

#### Definição e aplicação de funções

**Criação de closure.** Um lambda avalia para um closure que captura e
"congela" o ambiente corrente. O corpo **não** é avaliado e as anotações são
descartadas:

$$
\frac{}{
  \langle \texttt{fn}\ (p_1 \texttt{:} \tau_1, \ldots, p_n \texttt{:} \tau_n) \Rightarrow e,\ \rho \rangle
  \Downarrow
  \mathsf{clo}((p_1, \ldots, p_n),\ e,\ \rho)
} \quad \text{(Lam)}
$$

**Aplicação.**

$$
\frac{
  \begin{matrix}
  \langle e_f, \rho \rangle \Downarrow \mathsf{clo}((p_1, \ldots, p_n), e_b, \rho_0) \\
  \rule{0pt}{6ex}
  \langle a_i, \rho \rangle \Downarrow v_i \quad (1 \le i \le n) \\
  \rule{0pt}{6ex}
  \langle e_b, \rho_0[p_1 \mapsto v_1, \ldots, p_n \mapsto v_n] \rangle \Downarrow v \\
  \rule{0pt}{3ex}
  \end{matrix}
}{
  \langle e_f(a_1, \ldots, a_n), \rho \rangle \Downarrow v
} \quad \text{(App)}
$$

Note que o corpo é avaliado no ambiente **de criação** $\rho_0$, estendido com
os argumentos (escopo **léxico**), e que os argumentos são avaliados no
ambiente **de chamada** $\rho$.

**Regras de erro da aplicação.** Há duas maneiras de uma aplicação **originar**
um erro, uma por regra. Os erros que apenas se _propagam_ (um argumento que
avalia para `erro`, ou um corpo que resulta em `erro`) não precisam de regra
própria: são cobertos pela convenção de propagação e pela própria regra (App),
cujo valor é o valor do corpo.

**Aplicar algo que não é função:**

$$
\frac{
  \langle e_f, \rho \rangle \Downarrow v_f \qquad v_f \notin \mathrm{Clo}
}{
  \langle e_f(a_1, \ldots, a_m),\ \rho \rangle \Downarrow \mathbf{erro}
} \quad \text{(AppNaoFuncao)}
$$

**Número errado de argumentos:**

$$
\frac{
  \langle e_f, \rho \rangle \Downarrow \mathsf{clo}((p_1, \ldots, p_n),\ e_b,\ \rho_0)
  \qquad m \neq n
}{
  \langle e_f(a_1, \ldots, a_m),\ \rho \rangle \Downarrow \mathbf{erro}
} \quad \text{(AppAridade)}
$$

Observe duas escolhas de projeto:

- a **aridade é verificada antes** de avaliar os argumentos;
- `erro` não pode ser passado como argumento: um argumento que avalia para
  `erro` interrompe a aplicação, pela convenção de propagação. Assim, as três
  regras de aplicação, (App), (AppNaoFuncao) e (AppAridade), são mutuamente
  exclusivas.

#### Recursão (`letrec`)

A regra define um ambiente em termos de si mesmo (a anotação do tipo de
retorno, $\tau_r$, é ignorada):

$$
\frac{
  \rho_1 = \rho[f \mapsto \mathsf{clo}((p_1, \ldots, p_n),\ e_f,\ \rho_1)]
  \qquad
  \langle e_2, \rho_1 \rangle \Downarrow v
}{
  \langle \texttt{letrec}\ f = \texttt{fn}\ (p_1 \texttt{:} \tau_1, \ldots, p_n \texttt{:} \tau_n)\ \texttt{:}\ \tau_r \Rightarrow e_f\ \texttt{in}\ e_2,\ \rho \rangle \Downarrow v
} \quad \text{(LetRec)}
$$

Leitura: a primeira premissa não é uma avaliação, é uma **equação** que descreve
$\rho_1$. Ele é o ambiente em que $f$ já existe e é o closure de $f$ cujo
ambiente de criação é... o próprio $\rho_1$. Logo, quando o corpo de $f$ procura
$f$, encontra. O ciclo é **genuíno**: o ambiente contém o closure, que contém o
ambiente. Nenhuma outra regra muda: (App) continua avaliando o corpo em
$\rho_0[\ldots]$, e é o fato de $\rho_0 = \rho_1$ conter $f$ que faz a recursão
funcionar.

### 3.4 Execução de um programa `church` = execução de `aljabr` v3

> **Em outras palavras:** executar um programa de `church` é executar o programa
> de `aljabr` v3 que resulta de **apagar** as anotações (de parâmetros e de
> retorno do `letrec`) e trocar `verdadeiro` por `1` e `falso` por `0`. Nenhum
> domínio e nenhuma regra de `aljabr` v3 foi alterado; apenas (Verd) e (Falso),
> que são triviais, foram acrescentadas.

Uma consequência que parece estranha à primeira vista:

```text
let x = 5 in x < 10        # tipo: Bool      valor (execução): 1
```

O **tipo** (calculado antes) diz `Bool`; o **valor** (calculado depois) é o
número `1`. Se o interpretador imprimir só o valor, o programador verá `1`. O
programa principal pode usar o tipo que o verificador calculou para imprimir
`verdadeiro : Bool`.

## 4. Semântica estática

A semântica estática é expressa também por regras de inferência, mas sobre um
julgamento diferente: em vez de calcular o **valor** de `e`, ela calcula (ou
rejeita) o **tipo** de `e`, **sem executá-la**. O que "prevê" é uma propriedade
do valor, não o valor.

### 4.1 Domínios

| Domínio                                                         | Descrição                                                                                      |
|-----------------------------------------------------------------|------------------------------------------------------------------------------------------------|
| $\mathrm{Type}$                                                   | Tipos: `Num`, `Bool` e `(τ₁, …, τₙ) -> τ` (a gramática abstrata de tipos, Seção 2.3)           |
| $\Gamma \in \mathrm{Ctx} = \mathrm{Var} \rightharpoonup \mathrm{Type}$ | **Contexto de tipos**: associa nomes a **tipos**                                         |

O contexto $\Gamma$ é para tipos o que o ambiente $\rho$ é para valores. Usamos
a mesma notação para estendê-lo: $\Gamma[x \mapsto \tau]$ é o contexto igual a
$\Gamma$, mas em que $x$ tem o tipo $\tau$ (e, como sempre, **esconde** qualquer
associação anterior de $x$). Para vários nomes de uma vez, vale a mesma extensão
sucessiva:

$$
\Gamma[p_1 \mapsto \tau_1, \ldots, p_n \mapsto \tau_n]
= (\cdots(\Gamma[p_1 \mapsto \tau_1])[p_2 \mapsto \tau_2] \cdots)[p_n \mapsto \tau_n]
$$

O contexto inicial é $\emptyset$.

### 4.2 O julgamento

$$
\Gamma \vdash e : \tau
$$

Lê-se: *"sob o contexto de tipos $\Gamma$, a expressão $e$ tem tipo $\tau$"*.

O julgamento é definido **indutivamente** pelas regras abaixo. **Se não existe
derivação, o programa é rejeitado**: dizemos que ele tem um **erro de tipo**. Um
programa `e` é **bem tipado** se existe $\tau$ tal que $\emptyset \vdash e :
\tau$.

> **Observação.** Em (Var) da semântica dinâmica, o ambiente $\rho$ é _lifted_:
> $\rho(x) = \mathbf{erro}$ para variáveis não vinculadas. Aqui **não** fazemos o
> mesmo com $\Gamma$: o erro não é um **tipo** de nenhuma expressão, e sim a
> **ausência de derivação**. (Se $\Gamma(x)$ valesse "erro", a expressão `x + 1`
> teria algum tipo, e perderíamos justamente o que queremos: rejeitá-la.)

### 4.3 Assinatura dos operadores

Na Seção 3.2 definimos, para cada operador `op`, uma operação semântica
$f_{\text{op}}$ (e a levamos a $\mathrm{Val}$ com o _lift_). Agora definimos o
**tipo** de cada uma delas: sua **assinatura**.

| Operador `op`                       | $\mathrm{sig}(\texttt{op})$                      |
|-------------------------------------|--------------------------------------------------|
| `+` `-` `*` `/` `**` (binários)     | $(\mathtt{Num}, \mathtt{Num}) \to \mathtt{Num}$  |
| `==` `<`                            | $(\mathtt{Num}, \mathtt{Num}) \to \mathtt{Bool}$ |
| `+` `-` (unários)                   | $\mathtt{Num} \to \mathtt{Num}$                  |

> A assinatura de um operador diz, de forma estática, o que
> $f_{\text{op}}^{\uparrow}$ faz dinamicamente: onde o _lift_ devolveria `erro`
> (argumento fora de $ℝ$), a assinatura simplesmente **não permite** a
> combinação. Em particular, `==` e `<` só se aplicam a `Num`: `verdadeiro ==
> verdadeiro` é um erro de tipo (decisão de projeto, Seção 6).

### 4.4 Regras

**Literais.**

$$
\frac{}{\Gamma \vdash n : \mathtt{Num}} \quad \text{(T-Num)}
$$

$$
\frac{}{\Gamma \vdash \texttt{verdadeiro} : \mathtt{Bool}} \quad \text{(T-Verd)}
\qquad
\frac{}{\Gamma \vdash \texttt{falso} : \mathtt{Bool}} \quad \text{(T-Falso)}
$$

**Variável.**

$$
\frac{\Gamma(x) = \tau}{\Gamma \vdash x : \tau} \quad \text{(T-Var)}
$$

Se $x \notin \mathrm{dom}(\Gamma)$, **não há regra aplicável**: variável não
declarada é erro de tipo.

**`let`.**

$$
\frac{
  \Gamma \vdash e_1 : \tau_1 \qquad
  \Gamma[x \mapsto \tau_1] \vdash e_2 : \tau_2
}{
  \Gamma \vdash \texttt{let } x = e_1 \texttt{ in } e_2 : \tau_2
} \quad \text{(T-Let)}
$$

A estrutura é **idêntica** à de (Let): lá, $e_1$ era avaliada em $\rho$ e $e_2$,
em $\rho[x \mapsto v_1]$. Aqui, $e_1$ é verificada em $\Gamma$ e $e_2$, em
$\Gamma[x \mapsto \tau_1]$. Em particular, $e_1$ é verificada **sem** $x$ no
contexto: o `let` continua não sendo recursivo.

**Operadores.**

$$
\frac{
  \Gamma \vdash e_1 : \tau_1 \qquad
  \Gamma \vdash e_2 : \tau_2 \qquad
  \mathrm{sig}(\texttt{op}) = (\tau_1, \tau_2) \to \tau
}{
  \Gamma \vdash e_1 \texttt{ op } e_2 : \tau
} \quad \text{(T-Op)}
$$

$$
\frac{
  \Gamma \vdash e : \tau_1 \qquad
  \mathrm{sig}(\texttt{op}) = \tau_1 \to \tau
}{
  \Gamma \vdash \texttt{op } e : \tau
} \quad \text{(T-OpUn)}
$$

Para saber o tipo de `e₁ op e₂`, descobrimos o tipo de cada operando e
**conferimos** se esses tipos casam com a assinatura do operador. Se casam, o
resultado tem o tipo de retorno da assinatura. Se não casam, a terceira premissa
**falha** e o programa é rejeitado. Um único par de regras cobre os operadores
binários e unários: a diferença entre eles está inteira na tabela de
assinaturas.

**Abstração (lambda).**

$$
\frac{
  \Gamma[p_1 \mapsto \tau_1, \ldots, p_n \mapsto \tau_n] \vdash e : \tau
}{
  \Gamma \vdash \texttt{fn}\ (p_1 \texttt{:} \tau_1, \ldots, p_n \texttt{:} \tau_n) \Rightarrow e \ :\ (\tau_1, \ldots, \tau_n) \to \tau
} \quad \text{(T-Lam)}
$$

O tipo dos parâmetros vem da **anotação**; o tipo do retorno é **calculado** a
partir do corpo, verificado no contexto estendido com os parâmetros. (É o que
torna desnecessária uma anotação de retorno em `fn`.) Compare com (Lam): lá o
corpo **não** era avaliado na criação do closure; aqui o corpo **é**
verificado, uma única vez, na criação do lambda.

**Aplicação.**

$$
\frac{
  \Gamma \vdash e_f : (\tau_1, \ldots, \tau_n) \to \tau \qquad
  \Gamma \vdash a_i : \tau_i \quad (1 \le i \le n)
}{
  \Gamma \vdash e_f(a_1, \ldots, a_n) : \tau
} \quad \text{(T-App)}
$$

A regra exige, ao mesmo tempo, que: (1) $e_f$ tenha tipo de função; (2) o número
de argumentos seja igual ao número de parâmetros do tipo (mesmo $n$); e (3) o
tipo de cada argumento seja **igual** (estruturalmente) ao tipo do parâmetro
correspondente. Se qualquer uma falhar, não há derivação. Estas três falhas são
as contrapartes estáticas de (AppNaoFuncao), (AppAridade) e do `erro`
originado dentro do corpo por um argumento de tipo errado.

**Condicional.**

$$
\frac{
  \Gamma \vdash c : \mathtt{Bool} \qquad
  \Gamma \vdash e_1 : \tau \qquad
  \Gamma \vdash e_2 : \tau
}{
  \Gamma \vdash \texttt{if}\ c\ \texttt{then}\ e_1\ \texttt{else}\ e_2 : \tau
} \quad \text{(T-If)}
$$

A condição deve ter tipo `Bool` e **os dois ramos devem ter o mesmo tipo**
$\tau$ (igualdade estrutural), que é o tipo do `if`. Ao contrário de (IfVerd) e
(IfFalso), que avaliam **um** dos caminhos, (T-If) verifica **os dois**: o
verificador não sabe qual será escolhido. Por isso ele é **conservador**:
`if verdadeiro then 1 else 2 + verdadeiro` é rejeitado, embora nenhuma execução
chegue ao ramo `else`.

**Recursão (`letrec`).**

$$
\frac{
  \begin{matrix}
  \Gamma_1 = \Gamma[f \mapsto (\tau_1, \ldots, \tau_n) \to \tau_r] \\
  \rule{0pt}{6ex}
  \Gamma_1[p_1 \mapsto \tau_1, \ldots, p_n \mapsto \tau_n] \vdash e_f : \tau_r \\
  \rule{0pt}{6ex}
  \Gamma_1 \vdash e_2 : \tau \\
  \rule{0pt}{3ex}
  \end{matrix}
}{
  \Gamma \vdash \texttt{letrec}\ f = \texttt{fn}\ (p_1 \texttt{:} \tau_1, \ldots, p_n \texttt{:} \tau_n)\ \texttt{:}\ \tau_r \Rightarrow e_f\ \texttt{in}\ e_2 \ :\ \tau
} \quad \text{(T-LetRec)}
$$

Leitura: o tipo de $f$ é **declarado** pelas anotações: $(\tau_1, \ldots,
\tau_n) \to \tau_r$. Esse tipo já está em $\Gamma_1$ quando se verifica o corpo
$e_f$, e é por isso que a anotação de retorno é obrigatória: sem ela, o tipo de
$f$ dependeria do tipo do corpo, que é o que estamos calculando (um ciclo). A
regra **confere** que o corpo realmente tem o tipo $\tau_r$ prometido. O corpo
$e_2$ também é verificado em $\Gamma_1$. Os parâmetros são acrescentados depois
de $f$, de modo que um parâmetro de mesmo nome **esconde** $f$, como em (LetRec)
e (App).

### 4.5 Derivações

#### Um programa aceito

`let x = 2 + 3 in x < 10`, com $\Gamma_1 = \emptyset[x \mapsto \mathtt{Num}]$:

```text
∅ ⊢ let x = 2 + 3 in x < 10 : Bool                       (T-Let)
├─ ∅ ⊢ 2 + 3 : Num                                        (T-Op)
│  ├─ ∅ ⊢ 2 : Num                                         (T-Num)
│  ├─ ∅ ⊢ 3 : Num                                         (T-Num)
│  └─ sig(+) = (Num, Num) → Num                           (assinatura)
└─ Γ₁ ⊢ x < 10 : Bool                                     (T-Op)
   ├─ Γ₁ ⊢ x : Num                                        (T-Var)
   │  └─ Γ₁(x) = Num                                      (acesso ao contexto)
   ├─ Γ₁ ⊢ 10 : Num                                       (T-Num)
   └─ sig(<) = (Num, Num) → Bool                          (assinatura)
```

A árvore tem a mesma forma que teria a derivação de $\langle \texttt{let } x =
2 + 3 \texttt{ in } x < 10, \emptyset \rangle \Downarrow 1$. A diferença é o que
há em cada nó: **tipos** em vez de valores.

#### Um programa rejeitado

`2 + verdadeiro`:

```text
∅ ⊢ 2 + verdadeiro : ?                                    (T-Op)
├─ ∅ ⊢ 2 : Num                                            (T-Num)
├─ ∅ ⊢ verdadeiro : Bool                                  (T-Verd)
└─ sig(+) = (Num, Num) → Num, mas os operandos têm tipos (Num, Bool)    ✗
```

Não existe nenhuma outra regra que dê tipo a `2 + verdadeiro`: o programa
**não tem derivação** e é rejeitado, sem nenhum valor calculado.

#### Sombreamento

`let x = 1 in let x = x < 2 in x`. O `x` interno **sombreia** o externo, e tem
outro tipo:

```text
∅ ⊢ let x = 1 in let x = x < 2 in x : Bool                (T-Let)
├─ ∅ ⊢ 1 : Num                                            (T-Num)
└─ Γ₁ ⊢ let x = x < 2 in x : Bool                         (T-Let)
   │     onde Γ₁ = ∅[x ↦ Num]
   ├─ Γ₁ ⊢ x < 2 : Bool                                   (T-Op, com x : Num)
   └─ Γ₂ ⊢ x : Bool                                       (T-Var)
      │     onde Γ₂ = Γ₁[x ↦ Bool]; Γ₂(x) = Bool
```

#### Recursão

`letrec fat = fn (n: Num) : Num => if n == 0 then 1 else n * fat(n - 1) in fat(5)`,
com $\Gamma_1 = \emptyset[\mathit{fat} \mapsto (\mathtt{Num}) \to \mathtt{Num}]$ e
$\Gamma_2 = \Gamma_1[n \mapsto \mathtt{Num}]$:

```text
∅ ⊢ letrec fat = … in fat(5) : Num                                  (T-LetRec)
├─ Γ₂ ⊢ if n == 0 then 1 else n * fat(n - 1) : Num                  (T-If)    (corpo, esperado: Num)
│  ├─ Γ₂ ⊢ n == 0 : Bool                                            (T-Op)
│  ├─ Γ₂ ⊢ 1 : Num                                                  (T-Num)
│  └─ Γ₂ ⊢ n * fat(n - 1) : Num                                     (T-Op)
│     ├─ Γ₂ ⊢ n : Num                                               (T-Var)
│     └─ Γ₂ ⊢ fat(n - 1) : Num                                      (T-App)
│        ├─ Γ₂ ⊢ fat : (Num) → Num                                  (T-Var)
│        └─ Γ₂ ⊢ n - 1 : Num                                        (T-Op)
└─ Γ₁ ⊢ fat(5) : Num                                                (T-App)
   ├─ Γ₁ ⊢ fat : (Num) → Num                                        (T-Var)
   └─ Γ₁ ⊢ 5 : Num                                                  (T-Num)
```

#### Um programa sem tipo

`fn (x: Num) => x(x)`, com $\Gamma_1 = \emptyset[x \mapsto \mathtt{Num}]$:

```text
∅ ⊢ fn (x: Num) => x(x) : ?                (T-Lam)
└─ Γ₁ ⊢ x(x) : ?                           (T-App)
   └─ Γ₁ ⊢ x : Num                         (T-Var)    ✗  (T-App exige tipo de função)
```

Em `church` o combinador $M$ (`fn (x) => x(x)`) **não admite nenhum tipo**,
qualquer que seja a anotação de `x`: `x` teria de ser, ao mesmo tempo, `τ` e uma
função que recebe `τ`, ou seja, um tipo infinito (que a gramática de tipos não
gera).

### 4.6 Propriedades

- **Determinismo (unicidade de tipo).** Para toda expressão `e` e todo contexto
  $\Gamma$, há **no máximo um** $\tau$ tal que $\Gamma \vdash e : \tau$. A forma
  da expressão determina a única regra aplicável (as regras são **dirigidas pela
  sintaxe**), e as premissas determinam o tipo.
- **Composicionalidade.** O tipo de uma expressão depende apenas dos tipos de
  suas subexpressões imediatas (e de $\Gamma$, para as variáveis; e das
  anotações, para `fn` e `letrec`).
- **Terminação da verificação.** Cada regra tem premissas sobre subexpressões
  **estritamente menores**. Logo, o verificador percorre a árvore uma única vez e
  **sempre termina**, ao contrário da avaliação.
- **Segurança de tipos (_type soundness_).** Se $\emptyset \vdash e : \tau$,
  então a avaliação de `e` **não origina** `erro` pelas regras (AppNaoFuncao),
  (AppAridade), (IfCond), pelo _lift_ aplicado a um não-número, nem por variável
  não vinculada; e, se a avaliação terminar com valor $v \neq \mathbf{erro}$,
  então $v \in ℝ$ se $\tau = \mathtt{Num}$, $v \in \\{0, 1\\}$ se $\tau =
  \mathtt{Bool}$, e $v \in \mathrm{Clo}$ se $\tau$ é tipo de função. Esta é uma
  propriedade que relaciona as **duas** semânticas. Aqui apenas a enunciamos
  (sua prova está fora do escopo).

**O que o verificador não promete:**

- que o programa **termina**: `letrec f = fn (n: Num) : Num => f(n) in f(1)` é
  bem tipado;
- que **não haverá `erro`** por operações parciais: `1 / 0` é bem tipado (`Num`)
  e vale `erro`;
- que o programa **faz o que o programador quer**.

**O verificador é conservador.** Ele só raciocina sobre o texto e por isso
rejeita programas que executariam sem erro (por exemplo, `if verdadeiro then 1
else 2 + verdadeiro`, ou `let f = fn (x: Num) => x + y in 10`, que em `aljabr`
v3 valia `10`). Não existe um verificador que aceite exatamente os programas que
não dão erro; o compromisso é rejeitar "um pouco demais" para nunca aceitar "de
menos".

## 5. Como derivar a implementação da especificação

> Nesta seção, apenas o mapa. Use-o para implementar você mesmo.

### 5.1 Léxico → lexer

| Especificação                              | Implementação                                                                 |
|--------------------------------------------|-------------------------------------------------------------------------------|
| seis novas categorias léxicas              | seis novos tipos de token: `COLON`, `TARROW`, `TNUM`, `TBOOL`, `VERDADEIRO`, `FALSO` |
| `->` antes de `-`                          | posição de `TARROW` na lista de regras, antes de `SUB`                        |
| `verdadeiro` e `falso` são reservadas      | duas novas entradas no mapa de palavras reservadas                            |
| `Num` e `Bool`                             | entradas do mesmo tipo de mapa, para palavras iniciadas por maiúscula; maiúscula fora do mapa é erro léxico |

### 5.2 EBNF → parser

| Na EBNF         | Parser descendente recursivo                                  |
|-----------------|---------------------------------------------------------------|
| `{ X }`         | `while` o próximo token pode iniciar `X`                      |
| `[ X ]`         | `if` o próximo token pode iniciar `X`                         |
| terminal `T`    | `expect(T)`                                                   |
| não-terminal    | chamada à função correspondente                               |

| Regra                          | Função do parser                                                          |
|--------------------------------|---------------------------------------------------------------------------|
| `atomo` com `verdadeiro`/`falso` | em `parse_atomo`, devolve `Bool(True)` / `Bool(False)`                  |
| `param`                        | nova: `parse_param` (`NOME`, `expect(COLON)`, `parse_tipo`)               |
| `params`                       | `parse_params` agora lê `param`s em vez de `NOME`s                        |
| `tipo`                         | nova: `parse_tipo` (decide por `TNUM`, `TBOOL` ou `LPAREN`)               |
| `tipos`                        | nova: `parse_tipos`                                                       |
| `letrec`                       | após o `RPAREN`, `expect(COLON)` e `parse_tipo`, só depois o `ARROW`      |

```python
def parse_tipo(stream):
    """tipo ::= Num | Bool | LPAREN [ tipos ] RPAREN -> tipo"""
    if peek(TNUM):
        expect(TNUM)
        return TNum()
    if peek(TBOOL):
        expect(TBOOL)
        return TBool()
    expect(LPAREN)
    params = []
    if not peek(RPAREN):              # [ … ] vira if
        params = parse_tipos(stream)
    expect(RPAREN)
    expect(TARROW)
    ret = parse_tipo(stream)          # associatividade à direita
    return TFun(params, ret)
```

### 5.3 Regras de avaliação → eval

A assinatura de `eval` não muda: `eval(ast, env) -> Val`. Cada regra vira uma
cláusula. O `eval` ignora as anotações: para `Lambda`, o closure guarda apenas os
**nomes** dos parâmetros; para `LetRec`, ignora `τ_ret`. `Bool(True)` avalia para
`1` e `Bool(False)`, para `0`. Para as regras (App), (AppNaoFuncao), (AppAridade),
(IfVerd), (IfFalso), (IfCond) e (LetRec), valem os mapas de `aljabr` v2 e v3:

| Parte da regra                                              | O que o `eval` faz                                              |
|-------------------------------------------------------------|-----------------------------------------------------------------|
| $\langle e_f, \rho \rangle \Downarrow \mathsf{clo}(\ldots)$ | avalia `e_f` em `env` e verifica que o resultado é um closure   |
| $m \neq n$                                                  | compara o número de argumentos com o de parâmetros              |
| $\langle a_i, \rho \rangle \Downarrow v_i$                  | avalia cada argumento em `env`, o ambiente **de chamada**       |
| $\rho_0[p_1 \mapsto v_1, \ldots]$                           | cria um novo dicionário a partir do ambiente **do closure**     |
| $\langle e_b, \ldots \rangle \Downarrow v$                  | avalia o corpo no novo ambiente e devolve o resultado           |

Para (LetRec), o ciclo $\rho_1 \ni f \mapsto \mathsf{clo}(\ldots, \rho_1)$ exige
criar o closure e o ambiente e, em seguida, inserir o closure no próprio
ambiente (mutação controlada) ou outra técnica equivalente.

### 5.4 Regras de tipo → verificador

Cada regra vira uma **cláusula** do verificador, como cada regra de avaliação
vira uma cláusula do `eval`. A assinatura é parecida com a de `eval`:
`verifica(ast, gamma) -> Tipo | Erro`.

```python
def verifica(e, gamma) -> Tipo | Erro:
    match e:
        case Num(_):                       # (T-Num)
            return TNum()
        case Bool(_):                      # (T-Verd), (T-Falso)
            return TBool()
        case Var(x):                       # (T-Var)
            if x in gamma:
                return gamma[x]
            return Erro(f"variável '{x}' não declarada")
        case Let(x, e1, e2):               # (T-Let)
            t1 = verifica(e1, gamma)
            if isinstance(t1, Erro):
                return t1
            return verifica(e2, {**gamma, x: t1})    # Γ[x ↦ τ₁], sem mutar Γ
        case BinOp(op, e1, e2):            # (T-Op)
            t1 = verifica(e1, gamma)
            if isinstance(t1, Erro):
                return t1
            t2 = verifica(e2, gamma)
            if isinstance(t2, Erro):
                return t2
            params, ret = SIG[op]          # assinatura do operador
            if (t1, t2) != params:
                return Erro(f"operador '{op}' espera {params}, mas recebeu {(t1, t2)}")
            return ret
        # (T-OpUn), (T-Lam), (T-App), (T-If) e (T-LetRec): análogas
```

Pontos a observar:

- **o contexto é imutável**: `{**gamma, x: t1}` cria um **novo** contexto, como a
  "cópia estendida" do ambiente $\rho$;
- a igualdade de tipos é a **estrutural** da Seção 2.3: se `TNum`, `TBool` e
  `TFun` forem `dataclass`es, o `==`/`!=` do Python já faz o serviço;
- (T-Lam): estender `gamma` com **todos** os parâmetros, na ordem, e devolver
  `TFun([τ₁, …, τₙ], tipo_do_corpo)`;
- (T-App): verificar `ef`; exigir `TFun`; exigir `len(args) == len(params)`;
  verificar cada argumento e compará-lo ao parâmetro; devolver o retorno;
- (T-If): exigir `TBool` na condição e **igualdade** entre os tipos dos dois
  ramos;
- (T-LetRec): construir `gamma1` com `f ↦ TFun(...)`, verificar o corpo de `f` em
  `gamma1` estendido com os parâmetros e comparar o resultado com `τ_ret`;
  verificar `e2` em `gamma1`;
- o verificador percorre a AST **uma vez** e para no **primeiro** erro (padrão
  monádico);
- o `main` passa a ser: lexer → parser → verificador → (se aprovado)
  interpretador.

Mensagens sugeridas (uma boa mensagem diz **o que**, **onde** e **por quê**):

| Situação                                    | Regra       | Mensagem sugerida                                                        |
|---------------------------------------------|-------------|--------------------------------------------------------------------------|
| variável sem tipo em $\Gamma$               | (T-Var)     | `variável 'y' não declarada`                                             |
| operandos não casam com a assinatura        | (T-Op)      | `operador '+' espera (Num, Num), mas recebeu (Num, Bool)`                |
| operando de operador unário                 | (T-OpUn)    | `operador '-' espera Num, mas recebeu Bool`                              |
| aplicação de algo que não é função          | (T-App)     | `tentativa de aplicar valor de tipo Num, que não é função`               |
| número errado de argumentos                 | (T-App)     | `função espera 2 argumento(s), mas recebeu 1`                            |
| argumento de tipo errado                    | (T-App)     | `argumento 1: esperado Num, mas recebeu Bool`                            |
| condição que não é `Bool`                   | (T-If)      | `condição do 'if' deve ser Bool, mas é Num`                              |
| ramos de tipos diferentes                   | (T-If)      | `ramos do 'if' têm tipos diferentes: Num e Bool`                         |
| corpo do `letrec` com tipo diferente do declarado | (T-LetRec) | `corpo de 'f' tem tipo Bool, mas o retorno declarado é Num`        |

## 6. Decisões de projeto e dívidas técnicas

Registro das decisões que definem `church`:

| Decisão | Escolha                                                                                         |
|---------|-------------------------------------------------------------------------------------------------|
| (A)     | `Bool` distinto de `Num`; comparações devolvem `Bool`; `if` exige condição `Bool`; `==` e `<` só se aplicam a `Num` |
| (B)     | anotações obrigatórias nos parâmetros e no retorno do `letrec`; sem anotação em `let` nem no retorno de `fn`; sem inferência |
| (C)     | verificação estática antes da execução; **apagamento de tipos** (nenhuma regra de avaliação de `aljabr` v3 muda) |
| (D)     | tipos de função `(τ₁, …, τₙ) -> τ`, com a lista sempre entre parênteses (aridade explícita, sem currying) |

Dívidas técnicas (fora desta especificação): polimorfismo; inferência de tipos;
recursão mútua; comparação de `Bool` com `Bool`; anotação opcional de retorno em
`fn`; relato de múltiplos erros por execução do verificador; nomes de parâmetros
repetidos em um mesmo `fn` (não proibidos: pela extensão sucessiva do contexto e
do ambiente, o último esconde os anteriores).

## 7. Conjunto de testes

Use os programas abaixo para testar sua implementação. Em cada tabela, o
verificador é executado com $\Gamma = \emptyset$.

### 7.1 Programas bem tipados

| Programa                                                                                      | Tipo                     | Valor   |
|-----------------------------------------------------------------------------------------------|--------------------------|---------|
| `42`                                                                                          | `Num`                    | `42`    |
| `verdadeiro`                                                                                  | `Bool`                   | `1`     |
| `falso`                                                                                       | `Bool`                   | `0`     |
| `2 + 3 * 4`                                                                                   | `Num`                    | `14`    |
| `-(2 ** 3)`                                                                                   | `Num`                    | `-8`    |
| `1 < 2`                                                                                       | `Bool`                   | `1`     |
| `2 == 2`                                                                                      | `Bool`                   | `1`     |
| `let x = 2 + 3 in x < 10`                                                                     | `Bool`                   | `1`     |
| `let x = 1 in let x = x < 2 in x`                                                             | `Bool`                   | `1`     |
| `let x = verdadeiro in 5`                                                                     | `Num`                    | `5`     |
| `let quad = fn (x: Num) => x * x in quad(3) + quad(5)`                                        | `Num`                    | `34`    |
| `(fn (x: Num, y: Num) => x + y)(2, 3)`                                                        | `Num`                    | `5`     |
| `(fn () => 42)()`                                                                             | `Num`                    | `42`    |
| `(fn (x: Num) => fn (y: Num) => x + y)(2)(3)`                                                 | `Num`                    | `5`     |
| `let n = 7 in let soma_n = fn (x: Num) => x + n in let n = 100 in soma_n(3)`                  | `Num`                    | `10`    |
| `let f = fn (x: Num) => x in -f(2)`                                                           | `Num`                    | `-2`    |
| `let f = fn (x: Num) => x in f(2) ** 2`                                                       | `Num`                    | `4`     |
| `fn (x: Num) => x + 1`                                                                        | `(Num) -> Num`           | closure |
| `fn (x: Num) => fn (y: Num) => x + y`                                                         | `(Num) -> (Num) -> Num`  | closure |
| `let twice = fn (f: (Num) -> Num) => fn (x: Num) => f(f(x)) in twice(fn (n: Num) => n + 1)(0)` | `Num`                  | `2`     |
| `if 1 < 2 then 10 else 20`                                                                    | `Num`                    | `10`    |
| `letrec fat = fn (n: Num) : Num => if n == 0 then 1 else n * fat(n - 1) in fat(5)`            | `Num`                    | `120`   |
| `letrec fib = fn (n: Num) : Num => if n < 2 then n else fib(n - 1) + fib(n - 2) in fib(10)`   | `Num`                    | `55`    |
| `1 / 0`                                                                                       | `Num`                    | `erro`  |
| `let x = 1/0 in 5`                                                                            | `Num`                    | `erro`  |
| `(fn (x: Num) => 5)(1/0)`                                                                     | `Num`                    | `erro`  |

(O verificador **não** detecta a divisão por zero; os três últimos programas são
aprovados e dão `erro` em tempo de execução.)

### 7.2 Programas rejeitados pelo verificador (erro de tipo)

| Programa                                                                 | Por quê                                              |
|--------------------------------------------------------------------------|------------------------------------------------------|
| `2 + verdadeiro`                                                         | `+` espera `(Num, Num)`; recebeu `(Num, Bool)`       |
| `(1 < 2) + 1`                                                            | `Bool + Num`                                         |
| `1 < verdadeiro`                                                         | `<` só compara números                               |
| `verdadeiro == verdadeiro`                                               | `==` só para `Num`                                   |
| `-verdadeiro`                                                            | `-` unário espera `Num`                              |
| `(1 < 2) < 3`                                                            | `Bool < Num`                                         |
| `x + 1`                                                                  | `x` não declarada                                    |
| `(let x = 1 in x) + x`                                                   | o `x` da direita está fora do escopo do `let`        |
| `let x = verdadeiro in x * 2`                                            | `x : Bool`                                           |
| `let f = fn (x: Num, y: Num) => x + y in f(1)`                           | aridade                                              |
| `(fn (x: Num) => x)(verdadeiro)`                                         | argumento de tipo errado                             |
| `5(3)`                                                                   | aplicação de algo que não é função                   |
| `verdadeiro(1)`                                                          | aplicação de algo que não é função                   |
| `let q = fn (x: Num) => x in q + 1`                                      | operando de tipo função                              |
| `let f = fn (x: Num) => x + y in 10`                                     | `y` não declarada (em `aljabr` v3 valia `10`)        |
| `if 1 then 2 else 3`                                                     | condição não é `Bool`                                |
| `if verdadeiro then 1 else falso`                                        | ramos de tipos diferentes                            |
| `if verdadeiro then 1 else 2 + verdadeiro`                               | o ramo `else` é verificado mesmo sem ser executável  |
| `fn (x: Num) => x(x)`                                                    | aplicação de `x : Num`                               |
| `letrec f = fn (n: Num) : Num => verdadeiro in f(1)`                     | corpo `Bool`, retorno declarado `Num`                |
| `letrec f = fn (n: Num) : Num => f in f(1)`                              | corpo de tipo função, retorno declarado `Num`        |

### 7.3 Programas rejeitados pelo parser

`fn (x) => x`, `fn (x:) => x`, `fn x: Num => x`, `fn (x: Num,) => x`,
`fn (x: Num) x`, `fn (x: Num) : Num => x`, `f(1,)`,
`letrec f = fn (n: Num) => n in f(1)`, `letrec x = 5 in x`,
`let x: Num = 1 in x`, `fn (f: Num -> Num) => f(1)`,
`fn (f: (Num) -> (Num)) => f(1)`, `Num`, `1 + fn (x: Num) => x`,
`1 + if verdadeiro then 2 else 3`, `if x then 1`, `1 < 2 < 3`,
`let verdadeiro = 1 in 2`, `let if = 1 in if`, `let fn = 1 in fn`.

### 7.4 Programas rejeitados pelo lexer

`2 @ 3`, `fn (x: Foo) => x`, `fn (x: Numero) => x`.

### 7.5 Programas aceitos pelo parser

(Alguns são rejeitados depois pelo verificador.)

| Programa                                                                    | Observação                                         |
|-----------------------------------------------------------------------------|----------------------------------------------------|
| `fn () => 42`                                                               | sem parâmetros                                     |
| `fn (f: (Num) -> Num, x: Num) => f(f(x))`                                   | parâmetro de tipo função                           |
| `fn (g: () -> Bool) => g()`                                                 | tipo de função sem parâmetros                      |
| `fn (x: Num) => fn (y: Num) => x + y`                                       | função que devolve função                          |
| `letrec f = fn (n: Num) : (Num) -> Num => fn (m: Num) => n + m in f(1)(2)`  | retorno de tipo função                             |
| `1 + (if verdadeiro then 2 else 3)`                                         | `if` entre parênteses como operando                |
| `verdadeiro(1)`                                                             | sintaticamente ok; erro de tipo                    |
| `(1 < 2) < 3`                                                               | sintaticamente ok; erro de tipo                    |

## 8. Resumo

Nesta especificação:

1. definimos `church` nos três níveis herdados de `aljabr` (REGEX com seis novas
   categorias, EBNF com `tipo`, `param` e literais booleanos, regras de
   avaliação — as de `aljabr` v3 mais (Verd) e (Falso));
2. acrescentamos um quarto nível, a **semântica estática**: o contexto
   $\Gamma$, o julgamento $\Gamma \vdash e : \tau$, as assinaturas dos
   operadores e as regras (T-Num), (T-Verd), (T-Falso), (T-Var), (T-Let),
   (T-Op), (T-OpUn), (T-Lam), (T-App), (T-If) e (T-LetRec); a ausência de
   derivação é o erro de tipo;
3. vimos que o **apagamento de tipos** mantém a semântica dinâmica intacta: os
   tipos decidem quais programas **podem ser executados**, não o que eles
   **significam**;
4. vimos que o verificador sempre termina, é determinístico e **conservador**,
   e que não detecta tudo (`1 / 0`, não terminação).
