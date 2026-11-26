# Mudanças de `church` v1 em relação a `aljabr` v3

Este documento registra **apenas** o que `church` v1 introduz ou altera em
relação à última versão de `aljabr` (`v3`). Tudo o que não é mencionado aqui
permanece **exatamente como em `aljabr` v3**. A especificação completa de
`church` está em `church-v1-spec.md`.

Resumo em uma frase: `church` = `aljabr` v3 + tipo `Bool` + anotações de tipo +
verificação estática, com **apagamento de tipos** (a semântica dinâmica de v3 é
preservada).

Legenda: `← NOVO` (não existia em v3), `← ALTERADO` (existia e mudou).

## 0. Visão geral

### 0.1 Pipeline

O pipeline ganha uma etapa entre o parser e o interpretador:

```text
  código fonte
       ↓
   [ lexer ]            ← ALTERADO  (Seção 1)
       ↓
    tokens
       ↓
  [ parser ]            ← ALTERADO  (Seção 2)
       ↓
  AST com anotações     ← ALTERADO  (Seção 2.3)
       ↓
[ verificador ]         ← NOVO      (Seção 4)    Γ ⊢ e : τ
       ↓
 AST aprovada + tipo τ
       ↓
[ interpretador ]       ← ALTERADO  (Seção 3)    apenas dois literais novos
       ↓
   resultado
```

Um programa rejeitado pelo lexer, pelo parser ou pelo verificador **nunca
executa**. Passa a haver, portanto, quatro momentos de rejeição (léxico,
sintático, de **tipo**, dinâmico); o erro de **tipo** é novo.

### 0.2 O que não muda

- os domínios semânticos $ℝ$, $\mathrm{Clo}$, $\mathrm{Val}$ e $\mathrm{Env}$;
- as operações semânticas, o _lift_, o ambiente _lifted_ e a convenção de
  propagação de erro;
- todas as regras de avaliação de v3: (Num), (Var), (Op), (OpUn), (Let), (Lam),
  (App), (AppNaoFuncao), (AppAridade), (IfVerd), (IfFalso), (IfCond),
  (LetRec) — lidas **ignorando as anotações**;
- precedência e associatividade de todos os operadores existentes;
- as construções `let`, `if`, aplicação, operadores e parênteses (sintaxe).

## 1. Léxico

### 1.1 Novas categorias léxicas ← NOVO

```text
COLON      ::=  :
TARROW     ::=  ->                 (seta de tipo)
TNUM       ::=  Num
TBOOL      ::=  Bool
VERDADEIRO ::=  verdadeiro         (palavra reservada)
FALSO      ::=  falso              (palavra reservada)
```

As demais categorias (`INTEIRO`, `NOME`, `LET`, `IN`, `FN`, `LETREC`, `IF`,
`THEN`, `ELSE`, `POW`, `ADD`, `SUB`, `MULT`, `DIV`, `EQEQ`, `LT`, `EQUAL`,
`ARROW`, `COMMA`, `LPAREN`, `RPAREN`) são as de v3, sem alteração.

### 1.2 Palavras reservadas ← ALTERADO

Passam de sete para **nove**: as de v3 (`let`, `in`, `fn`, `letrec`, `if`,
`then`, `else`) mais `verdadeiro` e `falso`.

Consequência: `verdadeiro` e `falso` deixam de ser nomes válidos de variável
(`let verdadeiro = 1 in 2` passa a ser rejeitado pelo parser). Os nomes `true` e
`false` **não** são afetados.

### 1.3 Nomes de tipo e erro léxico ← NOVO

`Num` e `Bool` começam com maiúscula e **nunca casam com `NOME`**: são
categorias próprias. Palavras iniciadas por maiúscula que não sejam exatamente
`Num` ou `Bool` (`Foo`, `Numero`, `Num1`) são **erro léxico**. Em v3, qualquer
palavra iniciada por maiúscula já era erro léxico (não casava com nenhuma
categoria); a diferença é que agora duas delas são válidas.

### 1.4 Estratégia do lexer ← ALTERADO

Em v3: casar um `NOME` e, depois, consultar o mapa de palavras reservadas. Em
`church`: casar uma **palavra** `[A-Za-z_][A-Za-z0-9_]*` e decidir a categoria:

1. casa com `NOME` e está no mapa de reservadas → token da reservada;
2. casa com `NOME` e não está no mapa → `NOME`;
3. é exatamente `Num` ou `Bool` → `TNUM` ou `TBOOL`;
4. caso contrário → erro léxico.

### 1.5 Ordem das regras ← ALTERADO

Acrescenta-se um par de prefixo comum: **`->` antes de `-`**. Sem isso,
`(Num) -> Num` seria tokenizado com um `-` e um `>` solto (erro léxico em um
programa válido). Continuam valendo `**` antes de `*` e `==`, `=>` antes de `=`.

`->` (seta de **tipo**) e `=>` (seta de **função**) são tokens diferentes.

## 2. Sintaxe

### 2.1 Conceitual, idealizada

```python
exp ::= …                                         (como em v3, exceto:)
      | verdadeiro | falso                        (literais booleanos)           ← NOVA SINTAXE
      | letrec NOME = fn (params) : tipo => exp1 in exp2                         ← ALTERADA
      | fn (params) => exp                                                       ← ALTERADA

params ::= NOME : tipo { , NOME : tipo }                                          ← ALTERADA

tipo   ::= Num | Bool                                                            ← NOVA SINTAXE
         | (tipo1, ..., tipon) -> tipo            (funções de n ≥ 0 argumentos)  ← NOVA SINTAXE
```

### 2.2 EBNF efetiva: diferenças

Regras **alteradas ou novas** (todas as outras são idênticas às de v3):

```text
exp     ::= let NOME = exp in exp
          | letrec NOME = fn LPAREN [ params ] RPAREN : tipo => exp in exp     ← ALTERADO
          | fn LPAREN [ params ] RPAREN => exp
          | if exp then exp else exp
          | comp
atomo   ::= INTEIRO | NOME | verdadeiro | falso                                ← ALTERADO
          | LPAREN exp RPAREN
params  ::= param { , param }                                                  ← ALTERADO
param   ::= NOME : tipo                                                        ← NOVO
tipo    ::= Num | Bool                                                         ← NOVO
          | LPAREN [ tipos ] RPAREN -> tipo
tipos   ::= tipo { , tipo }                                                    ← NOVO
```

Resumo das mudanças:

1. `atomo` ganha `verdadeiro` e `falso`;
2. `params` passa a ser lista de `param`; cada `param` é `NOME : tipo`
   (**anotação obrigatória**);
3. o `letrec` exige o tipo de retorno entre o `)` e o `=>`;
4. nascem as categorias `tipo` e `tipos`.

A gramática **continua LL(1)**. Decisões novas: `TNUM`, `TBOOL` ou `LPAREN`
decidem a alternativa de `tipo`; `COLON` ou `ARROW` depois do `RPAREN` decidem se
é `letrec` ou `fn` comum.

### 2.3 Decisões de design codificadas na gramática ← NOVO

- **Anotação obrigatória nos parâmetros:** `fn (x) => x` é erro **sintático**.
- **`fn` comum não tem anotação de retorno:** `fn (x: Num) : Num => x` é erro
  sintático. O `letrec` **exige** a anotação de retorno.
- **Seta de tipo associativa à direita**, com o lado esquerdo **sempre uma lista
  parentesada**: `(Num) -> (Num) -> Num` é `(Num) -> ((Num) -> Num)`;
  `(Num) -> (Num)` e `(f: Num -> Num)` são erros sintáticos.
- **Sem anotação em `let`:** `let x: Num = 1 in x` é erro sintático.
- **Um tipo não é uma expressão:** `Num` sozinho é erro sintático.
- **`comp` continua não associativa:** `1 < 2 < 3` é rejeitado pelo parser;
  `(1 < 2) < 3` é sintaticamente válido (e rejeitado pelo verificador).

### 2.4 Sintaxe abstrata ← ALTERADO

Nós **novos ou alterados** (os demais são os de v3):

```text
Bool(valor)                                            -- verdadeiro / falso          ← NOVO
Lambda([(x₁, τ₁), …, (xₙ, τₙ)], corpo)                 -- parâmetros com tipo          ← ALTERADO
LetRec(nome, Lambda(params, corpo_fn), τ_ret, corpo)   -- com o tipo de retorno        ← ALTERADO
```

E uma **segunda sintaxe abstrata**, a dos tipos ← NOVO:

```text
τ ::= Num                              TNum
    | Bool                             TBool
    | (τ₁, …, τₙ) -> τ    (n ≥ 0)      TFun([τ₁, …, τₙ], τ)
```

Dois tipos são **iguais** quando são a mesma árvore (**igualdade estrutural**).

## 3. Semântica dinâmica

### 3.1 O que muda: apenas dois literais

Pelo **apagamento de tipos**, `Bool` não existe na execução; `Val` **não** ganha
valores booleanos. Os literais passam a valer `1` e `0`:

$$
\frac{}{\langle \texttt{verdadeiro}, \rho \rangle \Downarrow 1} \quad \text{(Verd)}
\qquad
\frac{}{\langle \texttt{falso}, \rho \rangle \Downarrow 0} \quad \text{(Falso)}
$$

### 3.2 Leitura das regras existentes com anotações

As regras (Lam) e (LetRec) são lidas **ignorando as anotações**. O closure de
`fn (x: Num) => e` é $\mathsf{clo}((x), e, \rho)$, igual ao de `fn (x) => e` em
v3; o tipo de retorno do `letrec` não participa de (LetRec).

> **Em outras palavras:** executar um programa de `church` é executar o programa
> de `aljabr` v3 que resulta de **apagar** as anotações e trocar `verdadeiro` por
> `1` e `falso` por `0`.

### 3.3 Consequência a registrar

Tipo e valor deixam de coincidir em forma: `let x = 5 in x < 10` tem **tipo**
`Bool` e **valor** `1`. O programa principal pode usar o tipo calculado pelo
verificador para imprimir `verdadeiro : Bool`.

## 4. Semântica estática ← NOVO (seção inteira)

### 4.1 Domínios

| Domínio                                                               | Descrição                                          |
|-----------------------------------------------------------------------|----------------------------------------------------|
| $\mathrm{Ty}$                                                         | Tipos: `Num`, `Bool` e `(τ₁, …, τₙ) -> τ`          |
| $\Gamma \in \mathrm{Ctx} = \mathrm{Var} \rightharpoonup \mathrm{Ty}$ | **Contexto de tipos**: nomes → tipos               |

$\Gamma[x \mapsto \tau]$ estende $\Gamma$ (escondendo associações anteriores de
$x$); o contexto inicial é $\emptyset$. **Diferente de $\rho$, $\Gamma$ não é
_lifted_**: o erro não é um tipo, e sim a **ausência de derivação**.

### 4.2 Julgamento

$$
\Gamma \vdash e : \tau
$$

"Sob $\Gamma$, `e` tem tipo $\tau$." Se não há derivação, há **erro de tipo** e o
programa é rejeitado antes de executar.

### 4.3 Assinatura dos operadores

| Operador `op`                       | $\mathrm{sig}(\texttt{op})$                      |
|-------------------------------------|--------------------------------------------------|
| `+` `-` `*` `/` `**` (binários)     | $(\mathtt{Num}, \mathtt{Num}) \to \mathtt{Num}$  |
| `==` `<`                            | $(\mathtt{Num}, \mathtt{Num}) \to \mathtt{Bool}$ |
| `+` `-` (unários)                   | $\mathtt{Num} \to \mathtt{Num}$                  |

### 4.4 Regras

Cada regra é a contraparte estática de uma regra de avaliação de v3.

| Regra estática | Contraparte dinâmica | Diferença essencial                                   |
|----------------|----------------------|-------------------------------------------------------|
| (T-Num), (T-Verd), (T-Falso) | (Num), (Verd), (Falso) | tipo em vez de valor                    |
| (T-Var)        | (Var)                | variável ausente de $\Gamma$ = sem derivação          |
| (T-Let)        | (Let)                | mesma estrutura; $\Gamma[x \mapsto \tau_1]$           |
| (T-Op), (T-OpUn) | (Op), (OpUn)       | confere operandos contra $\mathrm{sig}(\texttt{op})$  |
| (T-Lam)        | (Lam)                | **verifica** o corpo (a avaliação não o avaliava)     |
| (T-App)        | (App), (AppNaoFuncao), (AppAridade) | uma regra cobre as três falhas |
| (T-If)         | (IfVerd), (IfFalso), (IfCond) | verifica **os dois** ramos; condição `Bool` |
| (T-LetRec)     | (LetRec)             | tipo de $f$ **declarado** pelas anotações             |

$$
\frac{}{\Gamma \vdash n : \mathtt{Num}} \quad \text{(T-Num)}
\qquad
\frac{}{\Gamma \vdash \texttt{verdadeiro} : \mathtt{Bool}} \quad \text{(T-Verd)}
\qquad
\frac{}{\Gamma \vdash \texttt{falso} : \mathtt{Bool}} \quad \text{(T-Falso)}
$$

$$
\frac{\Gamma(x) = \tau}{\Gamma \vdash x : \tau} \quad \text{(T-Var)}
$$

$$
\frac{
  \Gamma \vdash e_1 : \tau_1 \qquad
  \Gamma[x \mapsto \tau_1] \vdash e_2 : \tau_2
}{
  \Gamma \vdash \texttt{let } x = e_1 \texttt{ in } e_2 : \tau_2
} \quad \text{(T-Let)}
$$

$$
\frac{
  \Gamma \vdash e_1 : \tau_1 \qquad
  \Gamma \vdash e_2 : \tau_2 \qquad
  \mathrm{sig}(\texttt{op}) = (\tau_1, \tau_2) \to \tau
}{
  \Gamma \vdash e_1 \texttt{ op } e_2 : \tau
} \quad \text{(T-Op)}
\qquad
\frac{
  \Gamma \vdash e : \tau_1 \qquad
  \mathrm{sig}(\texttt{op}) = \tau_1 \to \tau
}{
  \Gamma \vdash \texttt{op } e : \tau
} \quad \text{(T-OpUn)}
$$

$$
\frac{
  \Gamma[p_1 \mapsto \tau_1, \ldots, p_n \mapsto \tau_n] \vdash e : \tau
}{
  \Gamma \vdash \texttt{fn}\ (p_1 \texttt{:} \tau_1, \ldots, p_n \texttt{:} \tau_n) \Rightarrow e \ :\ (\tau_1, \ldots, \tau_n) \to \tau
} \quad \text{(T-Lam)}
$$

$$
\frac{
  \Gamma \vdash e_f : (\tau_1, \ldots, \tau_n) \to \tau \qquad
  \Gamma \vdash a_i : \tau_i \quad (1 \le i \le n)
}{
  \Gamma \vdash e_f(a_1, \ldots, a_n) : \tau
} \quad \text{(T-App)}
$$

$$
\frac{
  \Gamma \vdash c : \mathtt{Bool} \qquad
  \Gamma \vdash e_1 : \tau \qquad
  \Gamma \vdash e_2 : \tau
}{
  \Gamma \vdash \texttt{if}\ c\ \texttt{then}\ e_1\ \texttt{else}\ e_2 : \tau
} \quad \text{(T-If)}
$$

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

Notas:

- (T-App) exige, simultaneamente, tipo de função em $e_f$, mesma aridade e
  igualdade estrutural entre o tipo de cada argumento e o do parâmetro;
- (T-If) exige a **mesma** $\tau$ nos dois ramos;
- em (T-LetRec), a anotação de retorno quebra o ciclo "o tipo de $f$ depende do
  tipo do corpo, que depende do tipo de $f$"; os parâmetros entram **depois** de
  $f$, de modo que um parâmetro de mesmo nome o esconde.

### 4.5 Propriedades ← NOVO

- **Determinismo:** no máximo um $\tau$ por par $(\Gamma, e)$ (regras dirigidas
  pela sintaxe);
- **Composicionalidade** e **terminação da verificação** (uma única passada,
  sempre termina, ao contrário da avaliação);
- **Segurança de tipos** (apenas enunciada): se $\emptyset \vdash e : \tau$, a
  avaliação não origina `erro` por (AppNaoFuncao), (AppAridade), (IfCond), pelo
  _lift_ sobre não-número, nem por variável não vinculada; se terminar com valor,
  ele é compatível com $\tau$.
- **O verificador não promete:** terminação (`letrec f = fn (n: Num) : Num =>
  f(n) in f(1)` é bem tipado), ausência de `erro` por operações parciais (`1 / 0`
  é `Num` e vale `erro`) nem correção do programa.
- **O verificador é conservador:** rejeita programas que executariam sem erro.

## 5. Efeitos sobre programas de `aljabr` v3

Programas de v3 que **deixam de ser programas de `church`** (ou mudam de
estatuto):

| Programa (v3)                                       | Em `church`                                               |
|-----------------------------------------------------|-----------------------------------------------------------|
| `fn (x) => x`                                       | erro **sintático** (parâmetro sem anotação)               |
| `letrec f = fn (n) => … in …`                       | erro **sintático** (faltam anotações)                     |
| `2 + (1 < 2)` (valia `3`)                           | erro de **tipo**: `Bool` não é `Num`                      |
| `if 1 then 2 else 3` (condição numérica)            | erro de **tipo**: condição deve ser `Bool`                |
| `let f = fn (x) => x + y in 10` (valia `10`)        | erro de **tipo**: `y` não declarada (com anotações)       |
| `fn (x) => x(x)` (combinador $M$)                   | sem tipo, qualquer que seja a anotação                    |
| biblioteca de booleanos (`true = fn (a, b) => a`)   | não expressável uma só vez (sem polimorfismo)             |
| `let verdadeiro = 1 in …`                           | erro **sintático** (palavra reservada)                    |

Mudança de **expressividade**: o sistema de tipos aumenta a segurança e reduz a
expressividade.

## 6. Como derivar a implementação: diferenças

### 6.1 Lexer

| Mudança                                      | Implementação                                                      |
|----------------------------------------------|--------------------------------------------------------------------|
| seis novos lexemas                           | `COLON`, `TARROW`, `TNUM`, `TBOOL`, `VERDADEIRO`, `FALSO`          |
| `->` antes de `-`                            | `TARROW` antes de `SUB` na lista de regras                         |
| `verdadeiro`, `falso`                        | duas entradas novas no mapa de reservadas                          |
| `Num`, `Bool`; outras maiúsculas             | mapa de palavras iniciadas por maiúscula; fora dele, erro léxico   |

### 6.2 Parser

| Mudança                         | Função do parser                                                       |
|---------------------------------|------------------------------------------------------------------------|
| literais booleanos              | `parse_atomo` devolve `Bool(True)` / `Bool(False)`                     |
| `param`                         | nova `parse_param`: `NOME`, `expect(COLON)`, `parse_tipo`              |
| `params`                        | `parse_params` lê `param`s em vez de `NOME`s                           |
| `tipo`, `tipos`                 | novas `parse_tipo` (decide por `TNUM`, `TBOOL`, `LPAREN`) e `parse_tipos` |
| `letrec`                        | após `RPAREN`: `expect(COLON)`, `parse_tipo`, só então `ARROW`         |

### 6.3 Interpretador

- `Bool(True)` → `1`; `Bool(False)` → `0`;
- `Lambda` guarda apenas os **nomes** dos parâmetros no closure;
- `LetRec` ignora `τ_ret`;
- nenhuma outra cláusula de `eval` muda.

### 6.4 Verificador ← NOVO

`verifica(ast, gamma) -> Tipo | Erro`, uma cláusula por regra da Seção 4.4:

- o contexto é **imutável** (`{**gamma, x: t}`);
- a igualdade de tipos é estrutural (`dataclass`es);
- para no **primeiro** erro (padrão monádico), percorrendo a AST uma só vez;
- o `main` passa a ser: lexer → parser → verificador → (se aprovado)
  interpretador.

## 7. Testes: o que é novo

Os testes de `aljabr` v3 devem ser **reescritos com anotações** (parâmetros com
tipo; `letrec` com retorno) para serem executados em `church`. São novos:

**Verificador, programas bem tipados** (tipo / valor):

| Programa                                                              | Tipo           | Valor   |
|-----------------------------------------------------------------------|----------------|---------|
| `verdadeiro`                                                          | `Bool`         | `1`     |
| `falso`                                                               | `Bool`         | `0`     |
| `1 < 2`                                                               | `Bool`         | `1`     |
| `let x = 1 in let x = x < 2 in x`                                     | `Bool`         | `1`     |
| `fn (x: Num) => x + 1`                                                | `(Num) -> Num` | closure |
| `let twice = fn (f: (Num) -> Num) => fn (x: Num) => f(f(x)) in twice(fn (n: Num) => n + 1)(0)` | `Num` | `2` |
| `letrec fat = fn (n: Num) : Num => if n == 0 then 1 else n * fat(n - 1) in fat(5)` | `Num` | `120` |
| `1 / 0`                                                               | `Num`          | `erro`  |

**Verificador, programas rejeitados (erro de tipo):** `2 + verdadeiro`,
`(1 < 2) + 1`, `1 < verdadeiro`, `verdadeiro == verdadeiro`, `-verdadeiro`,
`(1 < 2) < 3`, `x + 1`, `(let x = 1 in x) + x`, `let x = verdadeiro in x * 2`,
`let f = fn (x: Num, y: Num) => x + y in f(1)`, `(fn (x: Num) => x)(verdadeiro)`,
`5(3)`, `if 1 then 2 else 3`, `if verdadeiro then 1 else falso`,
`if verdadeiro then 1 else 2 + verdadeiro`, `fn (x: Num) => x(x)`,
`letrec f = fn (n: Num) : Num => verdadeiro in f(1)`.

**Parser, programas rejeitados:** `fn (x) => x`, `fn (x:) => x`,
`fn x: Num => x`, `fn (x: Num) : Num => x`,
`letrec f = fn (n: Num) => n in f(1)`, `let x: Num = 1 in x`,
`fn (f: Num -> Num) => f(1)`, `fn (f: (Num) -> (Num)) => f(1)`, `Num`,
`let verdadeiro = 1 in 2`.

**Lexer, programas rejeitados:** `fn (x: Foo) => x`, `fn (x: Numero) => x`.

**Parser, programas aceitos:** `fn () => 42`, `fn (g: () -> Bool) => g()`,
`fn (f: (Num) -> Num, x: Num) => f(f(x))`,
`letrec f = fn (n: Num) : (Num) -> Num => fn (m: Num) => n + m in f(1)(2)`,
`verdadeiro(1)` (rejeitado depois pelo verificador).
