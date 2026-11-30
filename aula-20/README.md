# Aula 20 — 25/Nov — Unidade 8 (1/3): tipos estáticos e a linguagem `church`

- [Slides da aula](https://plp-20262.github.io/aulas/aula-20/slides/slides.html#/title-slide)

> Tema da aula: início da Unidade 8. Vamos entender por que é desejável
> detectar erros de tipo **antes** de executar um programa; entender as
> decisões de design de um sistema de tipos; e especificar a linguagem Church,
> que é, em essência, Aljabr v3 com anotações de tipo e um verificador
> estático.
>
> - Church = Aljabr v3 + anotações de tipo + verificação estática;
> - hoje: problema, decisões de design, especificação informal, **léxico**,
>   **sintaxe**, **semântica** (dinâmica e estática, esta última só para
>   literais, operadores, variáveis e `let`)
> - na Aula 21: as regras de tipo para funções, aplicação, `if` e `letrec`, e a
>   leitura do verificador de referência
> - na Aula 22: discussão (tipagem estática × dinâmica) e fecho da unidade
>
> Esta aula segue o **ciclo reduzido** do segundo estágio: problema → decisão
> de design → especificação informal → especificação formal → discussão. A
> implementação **não** é construída em aula: o verificador de referência é
> preparado antes e será lido na Aula 21. Você já tem, contudo, tudo o que
> precisa para tentar escrevê-lo por conta própria (ver o mapa de implementação
> ao final deste texto).

> Uma observação sobre o nome. Church homenageia o matemático Alonzo
> Church, que em 1940 formulou o **cálculo lambda simplesmente tipado**:
> o cálculo lambda (Aula 14) com um sistema de tipos. É exatamente o que
> faremos com Aljabr, que é, afinal, uma versão "de curso" do cálculo
> lambda com números e recursão.


## Objetivo geral

Até aqui, todas as linguagens que construímos descobrem erros de tipo
**durante a execução**: somar um número a uma função, aplicar algo que
não é função, usar uma variável que não existe. Em todos esses casos,
a avaliação de um programa acaba em `erro` (ou, pior, em nenhum erro,
como em `2 + (1 < 2)`, que vale `3`).

Hoje investigamos uma pergunta nova:

> **É possível descobrir esses erros antes de executar, apenas olhando
> para o texto do programa?**

A resposta é: sim, para uma certa classe de erros, desde que a
linguagem seja projetada para isso. Um **sistema de tipos estático** é
o conjunto de decisões de design (tipos, anotações, regras) que torna
isso possível. A Unidade 8 inteira é dedicada a ele; hoje ficamos com
a primeira parte:

1. **Decidir** como será o sistema de tipos de `church`.
2. **Especificar** sua sintaxe (léxico e gramática) por completo.
3. **Especificar** as primeiras regras de tipo, com o julgamento
   $\Gamma \vdash e : \tau$.

Um fato importante para o resto da unidade: a **semântica dinâmica**
(as regras de avaliação) de `church` é a mesma de `aljabr` v3. Os tipos
não mudam o que um programa **significa**; eles apenas decidem quais
programas **podem ser executados**.

```text
aljabr v3 ──┬──> aljabr v4   (+ tipos algébricos, `match`)               [Aula 17]
            ├──> algora      (+ estado, comandos, `while`) ──> algora com objetos   [Aulas 15–19]
            └──> church      (anotações + verificador estático)          [Aulas 20–22]
```

> O verificador da Unidade 8 cobre o fragmento **aritmética + variáveis
> + funções** (com `letrec` e `if`), isto é, a linha `aljabr` v3. Ele
> **não** cobre `algora`, objetos nem `match`. Por isso `church` parte
> de v3, e não de v4.


## Retomando da aula anterior

- **Aula 19** fechou a Unidade 7. Vimos que objetos são closures +
  estado mutável + records, e que objetos e tipos algébricos respondem
  de formas opostas ao problema da expressão. Terminamos observando que
  vários erros que apareceram (a leitura de um campo ausente, o ramo
  `Pot` esquecido, a chamada `alimenta(5, 3)`) só são notados **quando o
  programa executa**.
- **Aula 14** plantou a semente desta unidade: ao decidir como `aljabr`
  v3 expressaria condições, escolhemos que `0` é falso e que as
  comparações devolvem `1` ou `0`. Registramos então que `2 + (1 < 2)`
  passaria a valer `3` e que isso seria "um bom motivo para tipos
  estáticos". Hoje cobramos essa dívida: voltamos à **decisão A** da
  Aula 14.
- **Aula 2** (fim da aula) prometeu uma "terceira forma" de dar
  significado a programas, além do código e da tabela de passos: uma
  forma que **não executa o programa, apenas prevê propriedades dele**.
  É isso que um sistema de tipos faz.


## Bloco 1: Problema — erros de tipo só aparecem na execução (≈ 10 min)

### 1.1 Três programas em `aljabr` v3

Antes de avaliar, pense no resultado de cada programa abaixo.

**Programa (a)**

```text
2 + (1 < 2)
```

<details>
<summary>Qual é o resultado?</summary>

`3`. A comparação `1 < 2` vale `1` (condição numérica, decisão A da Aula
14) e a soma `2 + 1` é perfeitamente válida. **Nenhum erro é
reportado**, embora o programa quase certamente contenha um engano do
programador.
</details>

**Programa (b)**

```text
let soma1 = fn (x) => x + 1 in
soma1(fn (y) => y)
```

<details>
<summary>Qual é o resultado?</summary>

`erro`. O closure `fn (y) => y` não pertence a $ℝ$; o _lift_ de $+$
devolve `erro`. Observe **onde** o erro é descoberto: dentro do corpo
de `soma1`, no momento da chamada, e não no ponto do programa em que o
engano foi cometido (o argumento passado).
</details>

**Programa (c)**

```text
letrec f = fn (n) =>
  if n == 0 then 1 else n + (fn (x) => x)
in
f(0)
```

<details>
<summary>Qual é o resultado? E o de <code>f(1)</code>?</summary>

`f(0)` vale `1`; `f(1)` vale `erro`. O defeito está no programa desde o
início, mas só se manifesta se a execução passar pelo ramo `else`. Se os
testes do programador só exercitarem `f(0)`, o erro **nunca** será
visto.
</details>

### 1.2 O que esses programas têm em comum

| Programa | Quando o problema é notado | Onde é notado                    |
|----------|----------------------------|----------------------------------|
| (a)      | nunca                      | —                                |
| (b)      | na execução                | longe do ponto do engano         |
| (c)      | só se o caminho for executado | depende de quais entradas foram testadas |

Em todos os casos, o defeito **está no texto do programa**: não depende
de nenhum valor de entrada. Se a diferença entre `Num` e função (ou
entre número e resultado de comparação) é uma propriedade do texto,
parece razoável que possa ser verificada **sem executar**.

### 1.3 Pergunta central

> Como projetar uma linguagem de modo que a **maior parte** desses
> erros seja detectada antes da execução, apenas examinando o programa?

### 1.4 O que é um tipo?

Informalmente:

> Um **tipo** é uma classificação de valores. Dizer que uma expressão
> `e` tem o tipo `Num` é prometer que, **se** a avaliação de `e`
> terminar, o valor produzido será um número.

Um **sistema de tipos** é um conjunto de tipos e de regras que associam
tipos a expressões. Chamamos de **estático** o sistema cujas regras são
aplicadas **antes** da execução, apenas sobre o texto do programa.

> Um verificador de tipos é, portanto, uma terceira forma de dar
> significado a um programa (Aula 2): em vez de calcular o **valor** de
> `e`, ele calcula (ou rejeita) o **tipo** de `e`. O que "prevê" é uma
> propriedade do valor, não o valor.


## Bloco 2: Decisões de design de `church` (≈ 15 min)

Mesmo formato das Aulas 9 e 14: alternativas, decisão-alvo, registro.
As decisões A e B são as que mais mudam a linguagem; C e D são
decisões menores, mas que precisam estar registradas.

### 2.1 Decisão A — qual é o tipo de uma comparação?

(Volta à decisão A da Aula 14.)

| # | Opção | Tipos | `2 + (1 < 2)` | Consequências |
|---|-------|-------|---------------|---------------|
| 1 | manter a **condição numérica** de v3 (`0` é falso) | `Num` e tipos de função | aceito (vale `3`) | o verificador não detecta o programa (a) da Aula 14 e do Bloco 1; mudança mínima |
| 2 | **`Bool` distinto de `Num`** | `Num`, `Bool` e tipos de função | **rejeitado** | novos literais; `if` passa a exigir `Bool`; comparações devolvem `Bool` |

**Decisão-alvo: opção 2.** Consequências para a linguagem:

- novo tipo `Bool` e dois literais, `verdadeiro` e `falso`;
- as comparações `==` e `<` têm tipo `Bool`;
- `if` exige condição `Bool` (regra na Aula 21);
- `==` e `<` só se aplicam a `Num` (decisão deliberada: comparar
  `Bool` com `Bool` fica fora; ver exercício 5);
- os nomes `true` e `false` da "biblioteca de booleans" da Aula 12 **não**
  são afetados: usamos nomes em português justamente para não colidir
  com eles. (Aquela biblioteca, aliás, não existe em `church`: ver Bloco
  5.4.)

### 2.2 Decisão B — onde o programador escreve os tipos?

| # | Opção | O que se anota | Exemplo | Observação |
|---|-------|----------------|---------|------------|
| 1 | anotar tudo | parâmetros, retornos e variáveis de `let` | `let x: Num = 1 in …` | verboso, muita redundância |
| 2 | anotar só **onde é necessário** | parâmetros; tipo de retorno do `letrec` | `fn (x: Num) => x + 1` | o resto o verificador calcula |
| 3 | **inferir tudo** | nada | `fn (x) => x + 1` | exige um algoritmo de inferência (Hindley–Milner); fora de escopo |

**Decisão-alvo: opção 2.** Por que exatamente nesses dois lugares?

- **Parâmetros.** Ao verificar o corpo de `fn (x) => …`, o verificador
  precisa saber o tipo de `x`, e nada no texto o determina (em `fn (x)
  => x`, `x` poderia ser qualquer coisa). Logo, o programador diz.
- **Retorno do `letrec`.** No corpo de `fat`, a chamada `fat(n - 1)`
  precisa de um tipo, mas o tipo de `fat` depende do tipo do próprio
  corpo, que é o que estamos tentando calcular. Quebramos o ciclo com
  uma anotação. (Aula 21.)
- **`let` e `fn` comum não precisam de anotação de retorno.** O tipo de
  `e₁` em `let x = e₁ in …` é calculado **antes** de verificar o corpo; e
  o tipo do corpo de um `fn` é calculado a partir de seus parâmetros.

> **Pergunta:** a opção 3 dispensa o programador de escrever qualquer
> tipo. Por que não a adotamos?
> <details>
> <summary>Clique para ver a resposta</summary>
>
> <br>Porque inferência é um **algoritmo** à parte (e um assunto de um
> curso dedicado a tipos), e porque anotar parâmetros tem vantagem
> didática: as anotações são uma **especificação** escrita pelo
> programador, e o verificador a confere. Dizer "esta função recebe um
> `Num`" é uma pequena promessa de interface (ligue com o que
> discutimos na Aula 19).
> </details>

### 2.3 Decisão C — quando se verifica, e o que fica para a execução?

| # | Opção | Fases | Tipos na execução? |
|---|-------|-------|--------------------|
| 1 | verificar **dinamicamente** (como em v3) | só execução | os valores carregam seu tipo |
| 2 | verificar **antes** da execução e **apagar** os tipos | verificação, depois execução | não existem |
| 3 | verificar antes **e** manter tipos em valores | verificação, depois execução | existem |

**Decisão-alvo: opção 2**, conhecida como **apagamento de tipos**
(*type erasure*). O pipeline ganha uma etapa:

```text
  código fonte
       ↓
   [ lexer ]            ← especificado por REGEX
       ↓
    tokens
       ↓
  [ parser ]            ← especificado por EBNF
       ↓
  AST com anotações
       ↓
[ verificador ]         ← especificado por regras de tipo Γ ⊢ e : τ     ← NOVO
       ↓
 AST aprovada + tipo τ
       ↓
[ interpretador ]       ← especificado por regras de avaliação ⟨e, ρ⟩ ⇓ v
       ↓
   resultado
```

Um programa rejeitado pelo verificador **nunca executa**. Um programa
aprovado executa exatamente como em `aljabr` v3, e o interpretador ignora
as anotações. Esta é uma decisão de **simplicidade**: não precisamos mexer
em nenhuma regra de avaliação.

### 2.4 Decisão D — como se escrevem os tipos de função?

Em `aljabr` as funções têm vários parâmetros e **não** são curricadas
(`fn (x, y) => …`). O tipo precisa dizer quantos argumentos recebe.

| # | Opção | Exemplo (função de dois números para número) |
|---|-------|----------------------------------------------|
| 1 | seta entre tipos, como em ML/Haskell | `Num -> Num -> Num` (sugere currying) |
| 2 | **lista de tipos dos parâmetros** e seta | `(Num, Num) -> Num` |

**Decisão-alvo: opção 2**, que espelha `fn (x, y) => …` e deixa a
aridade explícita. A lista de parâmetros é **sempre** parentesada
(mesmo com um parâmetro ou nenhum): `(Num) -> Num`, `() -> Bool`.

### 2.5 Registro

```text
Decisão (A): Bool distinto de Num; comparações devolvem Bool; `if` exige Bool; `==` e `<` só se aplicam a `Num`
Decisão (B): anotações obrigatórias nos parâmetros; tipo de retorno obrigatório no letrec; sem anotação em `let` nem no retorno de `fn`; sem inferência
Decisão (C): verificação estática antes da execução; tipos apagados na execução
Decisão (D): tipos de função (τ₁, …, τₙ) -> τ, com a lista sempre entre parênteses
Dívidas técnicas: polimorfismo; inferência; recursão mútua; comparação de Bool com Bool; anotação opcional de retorno em `fn`; múltiplos erros por execução do verificador; nomes de parâmetros repetidos em um mesmo `fn`
```


## Bloco 3: Especificação informal (≈ 15 min)

### 3.1 Os tipos de `church`

| Tipo | O que classifica | Exemplo de expressão |
|------|------------------|----------------------|
| `Num` | números | `2 + 3` |
| `Bool` | `verdadeiro`, `falso` e resultados de comparações | `1 < 2` |
| `(τ₁, …, τₙ) -> τ` | funções de `n` argumentos | `fn (x: Num) => x + 1` |

Exemplos de tipos de função:

| Tipo | Lê-se |
|------|-------|
| `(Num) -> Num` | recebe um número e devolve um número |
| `(Num, Num) -> Bool` | recebe dois números e devolve um `Bool` |
| `() -> Num` | não recebe argumentos e devolve um número |
| `((Num) -> Num, Num) -> Num` | recebe uma função de `Num` em `Num` e um número, e devolve um número |
| `(Num) -> (Num) -> Num` | recebe um número e devolve **uma função** de `Num` em `Num` |

### 3.2 Como é um programa de `church`

```text
let dobro = fn (x: Num) => x * 2 in
dobro(21)
```

```text
letrec fat = fn (n: Num) : Num =>
  if n == 0 then 1 else n * fat(n - 1)
in
fat(5)
```

```text
let twice = fn (f: (Num) -> Num) => fn (x: Num) => f(f(x)) in
twice(fn (n: Num) => n + 1)(0)
```

Compare com `aljabr` v3: o programa é o mesmo, com duas diferenças:
os **parâmetros** vêm com tipo (`x: Num`) e o `letrec` ganha o tipo do
**retorno** (`: Num`, depois dos parênteses). `let`, `if`, aplicações e
operadores não mudam.

### 3.3 O que o verificador examina

Em linguagem natural, o verificador:

1. atribui `Num` a todo literal inteiro e `Bool` a `verdadeiro` e `falso`;
2. atribui a uma variável o tipo com que foi **declarada** (como
   parâmetro) ou **calculada** (em um `let`); variável não declarada é
   erro;
3. em `let x = e₁ in e₂`, calcula o tipo de `e₁`, usa-o para `x` ao
   verificar `e₂` e devolve o tipo de `e₂`;
4. exige operandos `Num` nos operadores aritméticos, que devolvem `Num`;
5. exige operandos `Num` em `==` e `<`, que devolvem `Bool`;
6. *(Aula 21)* confere funções, aplicações (aridade e tipos dos
   argumentos), `if` (condição `Bool`; ramos de mesmo tipo) e `letrec`.

### 3.4 O que o verificador promete e o que não promete

**Promete** (informalmente): se o programa for aprovado, **não ocorrerão
na execução** os erros abaixo.

| Erro dinâmico de `aljabr` v3 | Onde aparecia | Em `church` |
|------------------------------|---------------|-------------|
| variável não vinculada (`ρ(x) = erro`) | (Var) com $\rho$ _lifted_ | evitado: aqui, não há tipo para `x` |
| operação aritmética ou comparação com valor que não é número | _lift_ de $f_{\text{op}}$ | evitado por (T-Op) |
| aplicar algo que não é função | (AppNaoFuncao) | evitado *(Aula 21)* |
| número errado de argumentos | (AppAridade) | evitado *(Aula 21)* |
| `if` com condição que não é número | (IfCond) | evitado *(Aula 21)* |

**Não promete:**

- que o programa **termina** (`letrec f = fn (n: Num) : Num => f(n) in f(1)`
  é bem tipado);
- que **não haverá `erro`** por operações parciais: `1 / 0` é bem tipado
  (`Num`) e vale `erro`;
- que o programa **faz o que o programador quer**: `fn (x: Num) => x + 2`
  em vez de `x * 2` também é aceito.

> Em linguagem técnica, o que a primeira lista descreve é a **segurança
> de tipos** (*type soundness*): "programas bem tipados não dão erro de
> tipo". Provar essa propriedade está **fora do escopo** do curso. Aqui,
> apenas a enunciamos e a usamos como critério de projeto.

**Efeito colateral inevitável: o verificador é conservador.** Ele só
raciocina sobre o texto, e por isso **rejeita programas que executariam
sem erro**. Por exemplo (com a regra de `if` da Aula 21):

```text
if verdadeiro then 1 else 2 + verdadeiro
```

Nenhuma execução chegaria ao `else`, mas o verificador examina os dois
ramos e rejeita o programa. Isso é o preço de decidir **antes** de
executar: não existe um verificador que aceite exatamente os programas
que não dão erro (é uma consequência de resultados clássicos de
computabilidade que você verá em outras disciplinas). O que projetamos é
um compromisso: rejeitar "um pouco demais" para nunca aceitar "de
menos".

### 3.5 Programas aceitos e rejeitados (parte desta aula)

| Programa | Resultado da verificação | Por quê |
|----------|--------------------------|---------|
| `42` | `Num` | literal |
| `verdadeiro` | `Bool` | literal |
| `2 + 3 * 4` | `Num` | operações aritméticas sobre `Num` |
| `1 < 2` | `Bool` | comparação |
| `let x = 2 + 3 in x < 10` | `Bool` | `x : Num`, depois a comparação |
| `let x = 1 in let x = x < 2 in x` | `Bool` | o segundo `x` **sombreia** o primeiro, e tem tipo diferente |
| `2 + verdadeiro` | **erro de tipo** | `+` espera `(Num, Num)` e recebeu `(Num, Bool)` |
| `(1 < 2) + 1` | **erro de tipo** | é o programa (a) do Bloco 1: agora rejeitado |
| `1 < verdadeiro` | **erro de tipo** | `<` só compara números |
| `verdadeiro == verdadeiro` | **erro de tipo** | decisão A: `==` só para `Num` |
| `-verdadeiro` | **erro de tipo** | `-` unário espera `Num` |
| `(1 < 2) < 3` | **erro de tipo** | `Bool < Num` (a sintaxe aceita; veja `1 < 2 < 3` no Bloco 4.2) |
| `x + 1` | **erro de tipo** | `x` não declarada |
| `(let x = 1 in x) + x` | **erro de tipo** | o `x` do lado direito está fora do escopo do `let` |
| `let x = verdadeiro in x * 2` | **erro de tipo** | `x : Bool` |
