# Lista de Exercícios — Paradigmas de Linguagens de Programação (Unidades 5–9)

Lista com 20 exercícios cobrindo as Unidades 5 a 9, agrupados por unidade.
Exercícios que tratam do mesmo conceito aparecem em sequência, para facilitar o
estudo. Em breve, divulgo outra lista para estudos… mas sugiro começar por esta!

> IMPORTANTE: você deve enviar estes exercícios até o sábado às 23h59! No
> domingo divulgarei o gabarito de respostas da lista, pra que você possa
> estudar por elas.

**Instruções:**

- **Seleção única:** marque uma única alternativa.
- **Múltipla escolha:** marque **todas** as corretas.
- **Associação:** associe cada item numerado (1, 2, 3, …) a uma única letra.
- **Resposta curta:** escreva apenas o valor pedido.
- **Justificativa obrigatória:** em **todos** os exercícios, além de indicar a
  resposta, escreva uma **breve justificativa/explicação** do seu raciocínio
  (poucas frases). Nos exercícios que pedem, explique também por que cada
  alternativa não escolhida está errada. Este é um exercício de estudo: a
  justificativa é tão importante quanto a resposta em si.

> Como enviar respostas? Em seu repositório, crie o diretório `lista-prova-02`.
> Dentro dela, você pode copiar este arquivo, para facilitar pra seu trabalho.
> Para entregar respostas, copie também o arquivo
> [`respostas.md`](respostas.md) e preencha-o com suas respostas (em markdown).
> Não altere o markup dos _headings_, pra facilitar a avaliação
> semi-automatizada.


## Unidade 5 — Estado e mutação

### Exercício 1 — seleção única

O que muda ao executar `x := 30`, sendo `ρ(x) = ℓ₁`?

a. Uma nova localização é criada para guardar o valor 30<br>
b. O ambiente é atualizado para `x ↦ ℓ₂`, apontando para uma nova localização<br>
c. Apenas o store muda para `σ[ℓ₁ ↦ 30]`<br>
d. O ambiente passa a mapear `x` para 30, sem mudar `σ`

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**

### Exercício 2 — resposta curta

Sejam `ρ = {a ↦ ℓ₁, b ↦ ℓ₁}` e `σ = {ℓ₁ ↦ 10}`. Após executar `a := 50`, qual o valor de `b`?

**Justifique sua resposta.**

### Exercício 3 — seleção única

Qual das seguintes operações **cria uma nova vinculação no ambiente** (ρ)?

a. `var x := 5`<br>
b. `n := n + 1`<br>
c. `x := 5`<br>
d. `obj.campo := 5`

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**

### Exercício 4 — resposta curta

Sejam `ρ = {a ↦ ℓ₁, b ↦ ℓ₂}` e `σ = {ℓ₁ ↦ 5, ℓ₂ ↦ 5}`. Após executar `a := 9`, qual o valor de `b`?

**Justifique sua resposta.**


## Unidade 6 — Controle de fluxo

### Exercício 5 — associação

Associe cada construção de `algora` à sua categoria (comando ou expressão).

1. `while i < 5 { … }`<br
2. `if c { a } else { b }`
3. `var x := 10;`
4. `f(3)`

a. Comando<br>
b. Expressão

**Justifique sua resposta.**

### Exercício 6 — seleção única

O que faz o comando `while` só fazer sentido numa linguagem com estado mutável
(imperativa ou orientada a comandos), e não numa linguagem puramente funcional?

a. Ausência de mecanismos de repetição nas LPs puras<br> 
b. Exigência de um contador mutável em todo laço<br>
c. Necessidade de mudar o estado entre as iterações<br>
d. Impossibilidade de reavaliar uma expressão pura

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**


## Unidade 7 — Dados e objetos

### Exercício 7 — múltipla escolha

Segundo a Unidade 7, quais elementos **combinados** originam os objetos em `algora` v3? Marque **todas** as corretas.

a. Closures com escopo léxico<br>
b. Estado mutável<br>
c. Registros (records)<br>
d. Herança<br>
e. Tipos estáticos

**Justifique sua resposta e também por que não marcou as demais alternativas.**

### Exercício 8 — seleção única

Em `Contador()`, de onde vem a **privacidade** da variável `n`?

a. De uma regra semântica dedicada a campos privados, definida em `algora`<br>
b. Do nome começar com `_`, como na convenção do Python<br>
c. Do compilador, como o modificador `private` do Java<br
d. Do escopo léxico: só as closures internas capturaram a variável

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**

### Exercício 9 — associação

Associe cada cenário de **evolução** ao que ele exige (problema da expressão).

1. Nova variante, estilo objetos
2. Nova variante, tipos algébricos
3. Nova operação, estilo objetos
4. Nova operação, tipos algébricos

a. Fácil: um construtor novo<br>
b. Difícil: editar o `type` e todos os `match`<br>
c. Difícil: editar todos os construtores<br>
d. Fácil: uma função nova

**Justifique sua resposta e indique por que as alternativas não escolhidas estão erradas.**

### Exercício 10 — seleção única

Uma closure já agrupa código + dados capturados. O que um **objeto** acrescenta a isso?

a. Identidade própria, vários métodos e estado mutável<br>
b. Privacidade imposta pelo compilador, como em Java<br>
c. Separação entre métodos e dados do objeto<br>
d. Herança de métodos entre objetos diferentes

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**

### Exercício 11 — seleção única

Qual a diferença entre a convenção `_atributo` do Python e o `private` do Java, discutida na Unidade 7?

a. Python impede o acesso de fora da classe; Java apenas o desencoraja<br>
b. Python só sinaliza por convenção; Java impõe em compilação<br>
c. Ambos são só convenções; Java apenas tem uma palavra-chave para escrevê-la<br>
d. Não há diferença: os dois impõem a ocultação

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**

### Exercício 12 — seleção única

Segundo o problema da expressão, por que o estilo orientado a objetos é "fechado" para **novas operações**?

a. Porque OO não permite criar novas variantes de dados<br>
b. Porque uma nova operação exige alterar o `type` e todos os `match`<br>
c. Porque um novo método exige editar todas as classes<br>
d. Porque o encapsulamento impede acrescentar métodos a objetos já existentes

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**


## Unidade 8 — Tipos estáticos

### Exercício 13 — associação

Associe cada construção à **regra de tipo** que a descreve.

1. `fn (x: Num) => x + 1`
2. `f(3)`
3. `if c then a else b`
4. `letrec fat = … in fat(5)`

a. (T-Lam)<br>
b. (T-App)<br>
c. (T-If)<br>
d. (T-LetRec)

**Justifique sua resposta e indique por que as alternativas não escolhidas estão erradas.**

### Exercício 14 — seleção única

Qual afirmação distingue corretamente **tipagem estática** de **tipagem dinâmica**?

a. A estática produz programas mais rápidos, e a dinâmica, mais lentos<br>
b. A estática verifica os tipos antes da execução; a dinâmica, só ao executar<br>
c. A estática é forte, enquanto a dinâmica é fraca<br>
d. A estática exige que o programa seja compilado, e a dinâmica, que seja interpretado

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**

### Exercício 15 — múltipla escolha

Segundo a Unidade 8, o verificador de tipos de `church` **cobre** quais
construções? Marque **todas** as corretas.

a. Expressões aritméticas e operadores.<br>
b. Variáveis, declarações `let` e condicionais.<br>
c. Funções, aplicação e recursão `letrec`.<br>
d. Registros, campos e atualização de campos.<br>
e. Casamento de padrões e tipos algébricos.

**Justifique sua resposta e também por que não marcou as demais alternativas.**

### Exercício 16 — associação

Associe cada construção à **regra de tipo** que a descreve.

1. `42`
2. `x`
3. `x + 1`
4. `-x`

a. (T-Num)<br>
b. (T-Var)<br>
c. (T-Op)<br>
d. (T-OpUn)

**Justifique sua resposta e indique por que as alternativas não escolhidas estão erradas.**

### Exercício 17 — seleção única

Qual é uma desvantagem frequentemente apontada da **tipagem estática** em relação à dinâmica?

a. Exige mais anotações e pode rejeitar programas válidos<br>
b. Torna os programas mais lentos por manter os tipos em tempo de execução<br>
c. Impedir definir funções genéricas, porque exige tipos concretos<br>
d. Só pode ser usada em linguagens compiladas

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**

### Exercício 18 — seleção única

Por que o verificador de `church` **não** cobre os objetos de `algora`?

a. Porque despacho dinâmico de métodos é incompatível com tipos estáticos.<br>
b. Porque `algora` não tem anotações de tipo, e o verificador exige anotações<br>
c. Porque estado mutável torna a verificação de tipos indecidível.<br>
d. Porque foi deliberadamente restrito a aritmética + variáveis + funções

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**


## Unidade 9 — Síntese de paradigmas

### Exercício 19 — seleção única

Segundo o fechamento da Unidade 9, o que significa "programar em estilo funcional" numa linguagem multiparadigma como Python?

a. Escrever em uma linguagem em que o interpretador/compilador proíba a atribuição<br>
b. Usar um subconjunto de features, evitando atribuição e efeitos colaterais<br>
c. Usar apenas funções `lambda`, evitando `def` e variáveis globais<br>
d. Restringir-se a usar `map`, `filter` e `reduce` em vez de laços

**Justifique sua resposta e indique por que as demais alternativas estão erradas.**

### Exercício 20 — verdadeiro ou falso

Uma linguagem como Python é considerada **multiparadigma** porque permite combinar elementos de diferentes estilos (funcional, imperativo, orientado a objetos), em vez de estar presa a um único rótulo.

**Justifique sua resposta e indique por que as alternativas não escolhidas estão erradas.**
