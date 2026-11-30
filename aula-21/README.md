# Aula 21 — 30/Nov — Unidade 8 (2/3): tipos estáticos e a linguagem `church`

(Continuação da Unidade 8)

Na aula passada especificamos `church` **informalmente**: decidimos as regras do
jogo e mostramos programas que passam e programas que são rejeitados. Hoje
formalizamos. Primeiro um inventário rápido do que mudou em relação a `aljabr`
v3; depois o coração da unidade, o **julgamento de tipos** e as **regras de
inferência**; por fim, como essas regras viram um verificador.

> A especificação completa está em `church-v1/README.md`; o resumo do que muda
> em relação a `aljabr` v3 está em `church-v1/CHANGES.md`.

---

## Bloco 4: O que mudou em `aljabr` v3 (rápido)

> Detalhes que não precisam de aula (tabelas de tokens, precedência,
> estratégia do lexer) estão nas Seções 1–3 do `church-v1/README.md`. Aqui
> ficamos só com o que as regras de tipo vão usar.

### Léxico: seis tokens novos

```text
COLON      ::=  :            TARROW     ::=  ->
TNUM       ::=  Num          TBOOL      ::=  Bool
VERDADEIRO ::=  verdadeiro   FALSO      ::=  falso
```

A única sutileza é a ordem: `->` (seta de **tipo**) deve ser tentado **antes**
de `-`, senão `(Num) -> Num` vira um `-` solto seguido de `>`. (E `->` é
diferente de `=>`: um separa tipos, o outro separa o corpo de um lambda.)

### Sintaxe: os tipos aparecem em dois lugares

1. todo parâmetro de `fn` ganha uma **anotação obrigatória** `NOME : tipo`;
2. o `letrec` ganha o **tipo de retorno**, entre o `)` e o `=>`.

```text
param   ::= NOME : tipo
params  ::= param { , param }

tipo    ::= Num | Bool
          | LPAREN [ tipos ] RPAREN -> tipo
tipos   ::= tipo { , tipo }

letrec NOME = fn LPAREN [ params ] RPAREN : tipo => exp in exp     ← ALTERADO
atomo  ::= INTEIRO | NOME | verdadeiro | falso | LPAREN exp RPAREN  ← ALTERADO
```

Consequência: `fn (x) => x` é erro **sintático** (falta a anotação), e
`fn (x: Num) : Num => x` também (o `fn` comum **não** tem tipo de retorno).

### Árvore: anotações viram tipos

Parênteses, vírgulas, `:` e setas não aparecem na AST. As anotações viram
**tipos**, que também são árvores:

```text
Bool(valor)                                -- verdadeiro / falso
Lambda([(x₁, τ₁), …, (xₙ, τₙ)], corpo)     -- parâmetros agora com tipo
LetRec(nome, Lambda(params, corpo), τ_ret, corpo2)  -- com o tipo de retorno

τ ::= Num                      TNum
    | Bool                     TBool
    | (τ₁, …, τₙ) -> τ  (n≥0)  TFun([τ₁, …, τₙ], τ)
```

Dois tipos são iguais quando são a **mesma árvore** (igualdade estrutural).

### Execução: nada muda

Adotamos o **apagamento de tipos** (decisão C): as anotações servem ao
verificador e **não existem na execução**. O interpretador ignora os tipos; as
únicas novidades são os dois literais, que valem `1` e `0`:

$$
\frac{}{\langle \texttt{verdadeiro}, \rho \rangle \Downarrow 1} \text{(Verd)}
\qquad
\frac{}{\langle \texttt{falso}, \rho \rangle \Downarrow 0} \text{(Falso)}
$$

Executar um programa de `church` é executar o programa de `aljabr` v3 que
resulta de apagar as anotações e trocar `verdadeiro`/`falso` por `1`/`0`.

---

## Bloco 5: Um novo julgamento

### O pipeline agora tem uma etapa a mais

```text
fonte → lexer → parser → AST anotada → verificador → AST validada → interpretador → resultado
```

O verificador examina a AST **sem executar nada**. Se aprova, entrega a
**AST validada**; se rejeita, o programa **nunca executa**. A semântica
dinâmica (a de `aljabr` v3) só roda sobre a AST validada. É o "novo tempo" do
processamento de que falamos na Aula 20: o tempo da **verificação de tipos**.

### Contexto de tipos

| Domínio | Descrição |
|---|---|
| $\mathrm{Type}$ | os tipos: `Num`, `Bool` e `(τ₁, …, τₙ) -> τ` |
| $\Gamma \in \mathrm{Ctx} = \mathrm{Var} \rightharpoonup \mathrm{Type}$ | **contexto de tipos**: nomes → tipos |

$\Gamma$ é para tipos o que o ambiente $\rho$ é para valores. $\Gamma[x \mapsto \tau]$
é um contexto novo em que `x` vale $\tau$ (escondendo qualquer associação
anterior). Começamos com $\Gamma = \emptyset$.

### O julgamento

$$
\Gamma \vdash e : \tau
$$

Lê-se: *"sob o contexto $`\Gamma`$, a expressão `e` tem tipo $`\tau`$"*.

É a versão estática de $\langle e, \rho \rangle \Downarrow v$: em vez de
perguntar **que valor** `e` produz, perguntamos **que tipo de valor**. As
hipóteses em $\Gamma$ são do tipo "`x` tem tipo $\tau$". **Se não existe
derivação, o programa é rejeitado** — dizemos que há um **erro de tipo**.

### Assinatura dos operadores

Antes das regras, um ingrediente: o **tipo** de cada operador.

| Operador | $\mathrm{sig}(\texttt{op})$ |
|---|---|
| `+` `-` `*` `/` `**` (binários) | $(\mathtt{Num}, \mathtt{Num}) \to \mathtt{Num}$ |
| `==` `<` | $(\mathtt{Num}, \mathtt{Num}) \to \mathtt{Bool}$ |
| `+` `-` (unários) | $\mathtt{Num} \to \mathtt{Num}$ |

A assinatura diz, estaticamente, o que o _lift_ faz dinamicamente: onde o
_lift_ devolveria `erro`, a assinatura simplesmente **não permite** a
combinação. Note: `==` e `<` só se aplicam a `Num`.

---

## Bloco 6: As regras de tipo

### As regras "fáceis" (o fragmento da Aula 20)

Literais:

$$
\frac{}{\Gamma \vdash n : \mathtt{Num}} \text{(T-Num)}
\qquad
\frac{}{\Gamma \vdash \texttt{verdadeiro} : \mathtt{Bool}} \text{(T-Verd)}
\qquad
\frac{}{\Gamma \vdash \texttt{falso} : \mathtt{Bool}} \text{(T-Falso)}
$$

Variável — se `x` não está em $\Gamma$, **não há regra** (variável não
declarada é erro):

$$
\frac{\Gamma(x) = \tau}{\Gamma \vdash x : \tau} \text{(T-Var)}
$$

`let` — mesma forma que a regra de avaliação (Let):

$$
\frac{
  \Gamma \vdash e_1 : \tau_1 \qquad
  \Gamma[x \mapsto \tau_1] \vdash e_2 : \tau_2
}{
  \Gamma \vdash \texttt{let } x = e_1 \texttt{ in } e_2 : \tau_2
} \text{(T-Let)}
$$

Operadores — um único par de regras cobre todos, graças às assinaturas:

$$
\frac{
  \Gamma \vdash e_1 : \tau_1 \qquad
  \Gamma \vdash e_2 : \tau_2 \qquad
  \mathrm{sig}(\texttt{op}) = (\tau_1, \tau_2) \to \tau
}{
  \Gamma \vdash e_1 \texttt{ op } e_2 : \tau
} \text{(T-Op)}
\qquad
\frac{
  \Gamma \vdash e : \tau_1 \qquad
  \mathrm{sig}(\texttt{op}) = \tau_1 \to \tau
}{
  \Gamma \vdash \texttt{op } e : \tau
} \text{(T-OpUn)}
$$

Se os operandos não casam com a assinatura, a terceira premissa **falha** e o
programa é rejeitado: é o caso de `2 + verdadeiro` (operandos `Num`, `Bool`,
mas `sig(+)` pede `(Num, Num)`).

### As regras que criam e usam tipos de função (o núcleo)

**Abstração.** O tipo dos parâmetros vem da **anotação**; o do retorno é
**calculado** a partir do corpo. É por isso que o `fn` comum não precisa de
anotação de retorno.

$$
\frac{
  \Gamma[p_1 \mapsto \tau_1, \ldots, p_n \mapsto \tau_n] \vdash e : \tau
}{
  \Gamma \vdash \texttt{fn}\ (p_1 \texttt{:} \tau_1, \ldots, p_n \texttt{:} \tau_n) \Rightarrow e \ :\ (\tau_1, \ldots, \tau_n) \to \tau
} \text{(T-Lam)}
$$

**Aplicação.** Exige três coisas **de uma vez**: (1) `e_f` tem tipo de função;
(2) o número de argumentos casa com o de parâmetros; (3) cada argumento tem o
tipo do parâmetro correspondente. Se qualquer uma falha, não há derivação.

$$
\frac{
  \Gamma \vdash e_f : (\tau_1, \ldots, \tau_n) \to \tau \qquad
  \Gamma \vdash a_i : \tau_i \quad (1 \le i \le n)
}{
  \Gamma \vdash e_f(a_1, \ldots, a_n) : \tau
} \text{(T-App)}
$$

**Condicional.** Condição `Bool`; os **dois ramos** com o mesmo tipo $\tau$,
que é o tipo do `if`. O verificador olha os dois ramos, mesmo que só um
execute — é por isso que `if verdadeiro then 1 else 2 + verdadeiro` é
rejeitado.

$$
\frac{
  \Gamma \vdash c : \mathtt{Bool} \qquad
  \Gamma \vdash e_1 : \tau \qquad
  \Gamma \vdash e_2 : \tau
}{
  \Gamma \vdash \texttt{if}\ c\ \texttt{then}\ e_1\ \texttt{else}\ e_2 : \tau
} \text{(T-If)}
$$

**Recursão.** O tipo de `f` é **declarado** pelas anotações e já está em
$\Gamma_1$ quando verificamos o corpo. É a anotação de retorno que quebra o
ciclo: sem ela, o tipo de `f` dependeria do próprio corpo.

$$
\frac{
  \begin{matrix}
  \Gamma_1 = \Gamma[f \mapsto (\tau_1, \ldots, \tau_n) \to \tau_r] \\
  \Gamma_1[p_1 \mapsto \tau_1, \ldots, p_n \mapsto \tau_n] \vdash e_f : \tau_r \\
  \Gamma_1 \vdash e_2 : \tau
  \end{matrix}
}{
  \Gamma \vdash \texttt{letrec}\ f = \texttt{fn}\ (p_1 \texttt{:} \tau_1, \ldots, p_n \texttt{:} \tau_n)\ \texttt{:}\ \tau_r \Rightarrow e_f\ \texttt{in}\ e_2 \ :\ \tau
} \text{(T-LetRec)}
$$

### Duas derivações que valem a pena

**Uma que funciona** — `letrec fat = fn (n: Num) : Num => if n == 0 then 1 else n * fat(n - 1) in fat(5)`,
com $\Gamma_1 = \emptyset[\mathit{fat} \mapsto (\mathtt{Num}) \to \mathtt{Num}]$ e $\Gamma_2 = \Gamma_1[n \mapsto \mathtt{Num}]$:

```text
∅ ⊢ letrec fat = … in fat(5) : Num                                  (T-LetRec)
├─ Γ₂ ⊢ if n == 0 then 1 else n * fat(n - 1) : Num                  (T-If)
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

Repare que `fat` já tinha tipo em $\Gamma_2$ **antes** de verificarmos o corpo:
a anotação `: Num` fez o serviço de declarar o tipo de `fat`.

**Uma que não funciona** — o combinador $M$: `fn (x: Num) => x(x)`:

```text
∅ ⊢ fn (x: Num) => x(x) : ?                (T-Lam)
└─ Γ₁ ⊢ x(x) : ?                           (T-App)
   └─ Γ₁ ⊢ x : Num                         (T-Var)    ✗  (T-App exige tipo de função)
```

`x` teria de ser, ao mesmo tempo, `Num` e uma função que recebe `Num` — um tipo
infinito, que nossa gramática de tipos não gera. **Nenhuma anotação salva** o
combinador $M$.

### Propriedades (sem prova, mas vale registrar)

- **Determinismo:** no máximo **um** $\tau$ por $(\Gamma, e)$ — as regras são
  dirigidas pela sintaxe.
- **Terminação:** cada regra fala de subexpressões **menores**; o verificador
  percorre a árvore uma vez e **sempre termina**.
- **Segurança de tipos** (apenas enunciada): se $\emptyset \vdash e : \tau$, a
  execução não dá erro de tipo (variável não vinculada, aplicação de não-função,
  aridade errada, operando de tipo errado, condição de `if` não-`Bool`).
- **Não promete** tudo: `1 / 0` é bem tipado (e vale `erro`), e
  `letrec f = fn (n: Num) : Num => f(n) in f(1)` também é bem tipado (e não
  termina). O verificador é **conservador**: rejeita alguns programas que
  executariam sem erro.

---

## Bloco 7: Da especificação à implementação (rápido)

Cada regra vira uma **cláusula** do verificador, como cada regra de avaliação
virava uma cláusula do `eval`:

```python
def verifica(e, gamma) -> Tipo | Erro:
    match e:
        case Num(_):            return TNum()        # (T-Num)
        case Bool(_):           return TBool()       # (T-Verd), (T-Falso)
        case Var(x):                                # (T-Var)
            return gamma[x] if x in gamma else Erro(f"variável '{x}' não declarada")
        case Let(x, e1, e2):                        # (T-Let)
            t1 = verifica(e1, gamma)
            return t1 if isinstance(t1, Erro) else verifica(e2, {**gamma, x: t1})
        case BinOp(op, e1, e2):                     # (T-Op)
            t1, t2 = verifica(e1, gamma), verifica(e2, gamma)
            return SIG[op][1] if (t1, t2) == SIG[op][0] \
                else Erro(f"operador '{op}' espera {SIG[op][0]}, recebeu {(t1, t2)}")
        # (T-OpUn), (T-Lam), (T-App), (T-If) e (T-LetRec): uma cláusula cada,
        # seguindo a regra correspondente do Bloco 6.
```

Quatro pontos a guardar:

- o **contexto é imutável**: `{**gamma, x: t}` cria um contexto novo;
- a **igualdade de tipos é estrutural** (se `TNum`/`TBool`/`TFun` forem
  `dataclass`es, o `==` do Python já resolve);
- o verificador **para no primeiro erro** (padrão monádico);
- o `main` passa a ser: lexer → parser → **verificador** → (se aprovado)
  interpretador.

O código completo está na Seção 5.4 do `church-v1/README.md`.

---

## Bloco 8: Tabela de síntese

Preenchemos a coluna "Tipos" na `tabela-design.md`:

| Linguagem | Tipos |
|---|---|
| `aljabr` v3 | dinâmicos |
| `church` | **estáticos**; anotações obrigatórias nos parâmetros; `Bool` distinto de `Num`; apagados na execução |

---

## Resumo

1. `church` = `aljabr` v3 + anotações de tipo + um **verificador estático**,
   com **apagamento de tipos** (a execução é a de v3).
2. O julgamento $\Gamma \vdash e : \tau$ é a versão estática de
   $\langle e, \rho \rangle \Downarrow v$: calcula **tipos**, não valores, e
   **nunca executa** o programa.
3. As regras de tipo espelham a sintaxe: uma por construção. A ausência de
   derivação é o **erro de tipo**.
4. As regras novas — `(T-Lam)`, `(T-App)`, `(T-If)`, `(T-LetRec)` — lidam com
   a criação e o uso de tipos de função e de `Bool`.
5. O verificador é determinístico, sempre termina e é **conservador** (rejeita
   alguns programas corretos, mas nunca deixa passar um erro de tipo).

---

## Para a próxima aula

Na **Aula 22**, discutimos o que significa tudo isso no mundo real:

- tipagem **estática × dinâmica** (e **forte × fraca**);
- como linguagens reais se posicionam (ML, Haskell, Java, Python, TypeScript);
- por que provas de *soundness* e a **inferência** de tipos (Hindley–Milner)
  ficam fora de escopo.

---

## Exercícios

1. Derive o tipo de `twice` (Aula 20, Bloco 3.2) e de
   `(fn (x: Num, y: Num) => x + y)(2, 3)`.
2. Aponte, em cada rejeição abaixo, **qual premissa de qual regra** falha:
   - `let f = fn (x: Num) => x in f + 1`
   - `if verdadeiro then 1 else falso`
   - `letrec f = fn (n: Num) : Num => verdadeiro in f(1)`
3. Escreva o tipo de `fn (g: () -> Bool) => g()`. E o de
   `fn (x: Num) => fn (y: Num) => x + y`?
4. Por que `fn (x: Num) => x(x)` não tem tipo **qualquer que seja** a anotação
   de `x`?
5. O que o verificador faz com `letrec f = fn (n: Num) : Num => f(n) in f(1)`?
   E o interpretador?
