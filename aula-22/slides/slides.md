---
title: "Tipos Estáticos"
subtitle: "Aula 22 / Unidade 8 (3/3)<br>Discussão: estática × dinâmica e o jargão 'forte × fraca'"
author: "Dalton Serey"
date: "02 de dezembro de 2026"
pagetitle: "Aula 22 — Tipos estáticos: discussão"
lang: pt-BR
theme: white
center: false
hash: true
controls: false
progress: false
transition: none
margin: 0.03
---

## Onde paramos?

Projetamos nossa nova LP [**Church**]{.red}

- Church = Aljabr v3 com anotações de tipo 
- a LP inclui seu próprio [**sistema estático de tipos**]{.green}
- e a implementação inclui um [**verificador estático de tipos**]{.blue}

. . .

<br>
Introduzimos um [**novo tipo de julgamento**]{.purple}: [$\Gamma \vdash e : \tau$]{.red}

- demos um significado estático aos programas: [**tipos**]{.green}
- definimos regras para derivar o _tipo_ de toda as expressões da LP:
  - literais, variáveis, `let`, operadores
  - funções, aplicações, para o `if` e para `letrec`

. . .

## Church tem semântica: dinâmica e estática

| Semântica | significado das expressões | julgamento |
|---|---|---|
| dinâmica | valores | $\langle e, \rho \rangle \Downarrow v$ |
| estática | tipos | $\Gamma \vdash e : \tau$ |

. . .

Nosso interpretador de Church mostra ambos para cada programa.

```aljabr
$ python3 church.py
1 + 2
-->  3 : Num                       # Observe a saída: valor + tipo
```
. . .

:::{.destaque}
Demo
:::

## Quais os tipos? (tipo 1)

```aljabr
fn () => 1
```

. . .

```aljabr
fn (n: Num) => n + 1
```

. . .

```aljabr
fn (n: Num) => n > 0
```

. . .

```aljabr
fn (n: Num) => n == falso
```

## Quais os tipos? (parte 2)

```aljabr
letrec fat = fn (n: Num) : Num =>
  if n == 0 then 1 else n * fat(n - 1)
in fat(5)
```

. . .

```aljabr
letrec fat = fn (n: Num) : Num =>
  if n == 0 then 1 else n * fat(n - 1)
in fat
```

. . .

```aljabr
fn (x: Num) => x(x)
```

::: notes
A Unidade 8 se resume a um julgamento novo: Γ ⊢ e : τ — sob o contexto Γ, a expressão e tem tipo τ. A partir dele construímos church, que é aljabr v3 com anotações e um verificador, e apagamento de tipos na execução. A Aula 21 fechou as regras, uma por construção. E vimos um exemplo que funciona — o fatorial — e um que não tem tipo, o combinador M. Hoje não há construção nova: a pergunta é o que isso tudo significa, e onde o verificador acerta e onde ele erra.
:::

## Hora do quiz! {.section style="background-color: green;"}


## O verificador em ação (1/2) {.example}

[FORMULÁRIO QUIZ ou mover pro slide 8 ou fazer demo]{.destaque}

<br>
Para cada programa, **preveja**: aceito (com que tipo) ou rejeitado?

```aljabr
42
verdadeiro
2 + verdadeiro
(1 < 2) + 1
if 0 then 1 else 2
verdadeiro == verdadeiro
let dobro = fn (x: Num) => x * 2 in dobro(21)
```

::: notes
Vamos usar o verificador de referência como instrumento. Para cada programa, antes de eu rodar, quero a previsão de vocês: ele passa e com que tipo, ou é rejeitado? Os primeiros sete.
:::

## O verificador em ação (2/2) {.example}

[FORMULÁRIO QUIZ ou mover pro slide 8 ou fazer demo]{.destaque}

```aljabr
letrec fat = fn (n: Num) : Num => if n == 0 then 1 else n * fat(n - 1) in fat(5)
let twice = fn (f: (Num) -> Num) => fn (x: Num) => f(f(x)) in twice(fn (n: Num) => n + 1)(0)
fn (x: Num) => x(x)
letrec f = fn (n: Num) : Num => verdadeiro in f(1)
1 / 0
letrec f = fn (n: Num) : Num => f(n) in f(1)
if verdadeiro then 1 else 2 + verdadeiro
```

::: notes
E os sete seguintes — alguns são sutis. Prestem atenção especial aos três últimos, que são o coração da discussão de hoje.
:::

## Aceitos e rejeitados {.small}

| # | Resultado | Por quê |
|---|---|---|
| 1–2 | `Num`, `Bool` | literais |
| 3 | erro | `+` espera `(Num, Num)` |
| 4 | erro | `+` recebe `(Bool, Num)` |
| 5 | erro | `if` exige `Bool`; `0` é `Num` |
| 6 | erro | decisão A: `==` só para `Num` |
| 7 | `Num` (42) | `dobro : (Num) -> Num` |
| 8 | `Num` (120) | tipo de `fat` declarado na anotação |
| 9 | `Num` (2) | `twice` monomórfica |
| 10 | erro | `x : Num`, não é função |
| 11 | erro | corpo `Bool`, retorno declarado `Num` |
| 12 | `Num`; executa `erro` | divisão por zero |
| 13 | `Num`; não termina | tipos não prometem terminação |
| 14 | erro | verificador olha os dois ramos |

::: notes
As respostas. Os quatro primeiros e o seis são a decisão A em ação: Bool distinto de Num. O cinco é o if exigindo Bool. De 7 a 9, funções monomórficas funcionando. Dez e onze são erros de tipo. E as três últimas são o coração da discussão: o verificador aceita 1/0, aceita um programa que não termina, e rejeita um programa que executaria sem erro. Aceito não significa correto.
:::

## O sistema de tipos [não promete tudo]{.bred} {.small style="--code-scale: 0.95" }

```aljabr
1 / 0                          # tipo: Num (executa, mas dá erro)
```

. . .

```aljabr
letrec f = fn (n: Num) : Num =>
  f(n)
in

f(1)                           # tipo: Num (executa, mas não termina!)
```

. . .


```aljabr
if verdadeiro
  then 1
  else 2 + verdadeiro            # tipo: ↑ (rejeitado; conservador)
```

. . .

<br>
[Aceito ≠ correto. Rejeitado ≠ defeituoso.]{.destaque}

::: notes
O verificador promete: programa aprovado não dá erro de tipo. Ele não promete: que o programa termina; que não há erro em operações parciais como a divisão por zero; nem que o programa faz o que o programador queria. E ele é conservador: rejeita programas que rodariam sem erro. É o preço de decidir antes de executar.
:::

## Erro de tipo × erro dinâmico {.concept}

| | É o quê? | É sobre o quê? | Quando é detectado? |
|---|---|---|---|
| Erro dinâmico | falha na execução | os valores | em tempo de execução |
| Erro de tipo | ausência de derivação | o texto | em tempo de análise (antes de executar) |

::: notes
Uma distinção que vamos precisar sempre. Erro de tipo é a ausência de derivação: o programa é rejeitado e nunca executa. Erro dinâmico é uma falha na execução de um programa bem tipado. O primeiro é propriedade do texto; o segundo, um evento da execução. O verificador elimina os do primeiro tipo — e só os do primeiro tipo.
:::

. . .

<br>


```aljabr
1 / 0             # erro DINÂMICO: bem tipado; falha na execução
2 + verdadeiro    # erro de TIPO: rejeitado em tempo de análise
2(3)              # erro de TIPO: (idem)
```


## Apagamento (com _tags_ de tipo mantidas) {.exemplo}

Optamos pelo [**apagamento**]{.red} dos tipos

- o parser "_apaga_" os tipos da AST validada
- na prática, mantemos os tipos, mas o interpretador os ignora
- nossa implementação mantém as _tags_ de tipos e imprime a final

Já vimos isso nos exemplos anteriores… 

```aljabr
$ python3 church.py
let negativo = fn (n: Num) => n < 0 in
negativo(21)
-->  0 : Bool
```

::: notes
O interpretador imprime o valor e o tipo calculado pelo verificador. Isso importa por causa do apagamento: falso vale 0, mas o tipo impresso é Bool. Sem imprimir o tipo, o Bool se perderia. O valor é o de aljabr v3; o tipo é o que o verificador calculou antes.
:::

## E se mudarmos as decisões?  {.section}

:::notes
Uma boa forma 
de entendermos um sistema de tipos é pensarmos o que seria necessário para mudá-lo. Considere algumas ideias de mudanças e vejamos como isso afetaria
o design e também como poderíamos efetivar a mudança (tanto em nível da
especificação formal, como da implementação).
:::

## Pedido 1: `if` com condição numérica

```aljabr
…
let erros = 0 in
if erros then f() else g()        # hoje: rejeitado
```

::: notes
A melhor forma de entender um sistema de tipos é tentar mudá-lo. Primeiro pedido: deixar o if aceitar condição numérica, como em aljabr v3. A mudança é uma linha na regra. E o avaliador não muda nada — o eval herdado de v3 já aceita número, e por apagamento verdadeiro chega como 1. Reparem: relaxar o if não toca a decisão A; 2 + (1 < 2) continua rejeitado. A regra e a decisão que ela codifica são coisas diferentes.
:::

. . .

Mudança mínima em `verifica.py`:

```python
# (T-If), relaxada: condição Bool OU Num
if tc not in (TBool(), TNum()):
    return Erro(...)
```

. . .

- regra de tipo: uma linha
- avaliador: **nada** (o `eval` herdado de v3 já aceita número)
- mas… `2 + (1 < 2)` continua [rejeitado]{.bred}: a decisão A não foi tocada

## Pedido 2: permitir `==` para comparar booleans

::: notes
Segundo pedido: comparar booleans. A regra nova é simples — (Bool, Bool) -> Bool — mas a implementação não: a tabela SIG guarda uma assinatura por operador. Para aceitar duas, ela precisa representar sobrecarga. O avaliador continua funcionando, porque verdadeiro e falso valem 1 e 0. O ponto conceitual: a mudança é pequena na regra, mas revê a decisão A — comparar booleans deixa de ser proibido.
:::

. . .

```aljabr
falso == falso      # hoje: rejeitado
```

. . .

```python
SIG = {
    ...
    "==": ((TNum(), TNum()), TBool()),   # hoje: UMA assinatura
}
```

. . .

Para aceitar as duas, `SIG` precisa representar **sobrecarga**.

Mas… o avaliador não muda: `falso == falso` é `0 == 0`.

. . .

::: {.destaque}
Opção: seguir o caminho de Python, com Bool sendo subtipo de Num
:::

## Pedido 3: adicionar `&&` e `||`

::: notes
Terceiro pedido: os operadores lógicos. Aqui há mais trabalho — léxico, parser, regra de tipo e avaliador. E há uma decisão que a regra de tipo não resolve: o && é estrito ou curto-circuita? Se for um operador binário comum, avalia os dois lados — e falso && (1/0 == 1) dá erro. Se quisermos curto-circuito, precisamos de uma regra de avaliação nova, como a do if. Moral: a regra de tipo dirá o que será bem tipado, não o que será avaliado.
:::


. . .

| Parte | O que precisa mudar? |
|--|----|
| léxico | adiciona tokens: `&&`, `||` |
| parser | adiciona regras com a devida precedência |
| verificador de tipos | adiciona uma regra para: `(Bool, Bool) -> Bool` |
| avaliador | adiciona operação, sobre `0`/`1` (_erasure_)|

. . .

```aljabr
falso && (1 / 0 == 1)     # estrito → erro; curto-circuito → falso
```

. . .

A regra de tipo diz **o que é bem tipado**; não diz **o que é avaliado**.

## Pedido 4: anotar o `let`

```aljabr
let x: Num = 2 + 3 in x * 2
```

::: notes
Quarto pedido: anotar o let. É o mesmo padrão do letrec — a anotação é uma promessa, o verificador confere, e a execução ignora. A diferença é que no let a anotação é dispensável do ponto de vista do sistema: o tipo de e já é calculável. Ela serve para documentar e para fixar a intenção do programador.
:::

. . .

- anotação = **promessa** do programador (como o retorno do `letrec`)
- verificador confere `e` e usa o tipo declarado para `x`
- avaliador ignora (apagamento)

. . .

:::{.destaque}
**Anotar** é declarar uma interface. 

**Verificar** é conferir se o corpo a cumpre.
:::

## Pedido 5: remover o `Bool`

Reverter a decisão A: queremos que comparações produzam `Num` e, portanto, 
que `2 + (1 < 2)` volte a valer `3`.

::: notes
Quinto pedido, na direção oposta: remover o Bool e voltar à decisão A, opção 1.
Adevolvamí tudo que usa verdadeiro e falso deixa de compilar — léxico, parser,
tipos, verificador, avaliador, testes. O contraste que interessa: os pedidos de
1 a 4 eram extensões ou mudanças locais; este é um redesenho. Remover uma
decisão de design é uma mudança global.
:::

. . .

| Parte | O que muda? |
|--|----|
| léxico | remover `VERDADEIRO`, `FALSO`, `TBOOL` |
| parser | remover literais e anotações `Bool` |
| tipos | remover `TBool` |
| verificador | ajustar `(T-Op)`, `(T-If)`; remover `(T-Verd)`/`(T-Falso)` |
| avaliador | não verá os nós de booleano |

. . .

Os pedidos 1 a 4 são **extensões locais**; este é um **_redesign_**.

Logo, [afetaria quase tudo]{.bred}.

## O que os pedidos revelam

::: notes
A tabela condensa os cinco pedidos. A regra é a apenas parte visível do sistema
de tipos; o custo está nas outras partes do pipeline e, principalmente, nas
decisões que a regra fixa. É o mesmo raciocínio das Aulas 9 e 14: a decisão vem
primeiro, a regra é a consequência formal.
:::


| Pedido | Regra | Outras partes | Alcance |
|---|---|---|---|
| `if` numérico | relaxar `(T-If)` | nada | local |
| `==` em `Bool` | duas assinaturas | `SIG` | local (revê A) |
| `&&` e `||` | nova assinatura | léxico, parser, eval | extensão |
| `let` anotado | nova premissa | parser | extensão |
| remover `Bool` | várias | tudo | global |

. . .

:::{.destaque}

Conclusão. Um [sistema]{.bred} de tipos é um **artefato de design**: a regra é
a parte visível. O custo de mudanças inclui o quanto afetará as demais partes
da linguagem e nas decisões que ela **fixa**.

:::

## Uma distinção precisa {.concept}

| | Sistema estático | Sistema dinâmico |
|---|---|---|
| Quando verifica? | antes de executar | durante a execução |
| O que examina? | a AST | os valores |
| Onde é o erro? | no programa inteiro | na operação |
| No curso | `church` | `aljabr`, `algora`, `minitalk` |

. . .

Todas as nossas linguagens anteriores eram dinâmicas (ou sequer eram tipadas).
[Church]{.bred} é a primeira (e única) exceção.

::: notes
Vamos ao vocabulário. Estática versus dinâmica é uma distinção bem definida: responde quando se verifica. Antes de executar, sobre o texto — estática; durante a execução, sobre os valores — dinâmica. Todas as nossas linguagens até aqui eram dinâmicas; church é a primeira com um sistema de tipos no sentido próprio.
:::

## O jargão "forte × fraca" {.warning}

::: {.destaque}
**Evite** as expressões "_fortemente tipada_" e "_fracamente tipada_". Em
particular, se o contexto exigir qualquer nível de precisão. É jargão informal,
não termos técnicos.
:::

. . .

### Por quê?

1. **Sugerem uma escala linear que não existe**: sistemas de tipos diferem em eixos ortogonais.
2. **Misturam dimensões independentes** (verificação, conversões, uso de memória, *soundness*, etc).
3. **Não têm definições formais**: diferente de *estático/dinâmico*, *sound/unsound*, *safe/unsafe*, etc.

::: notes
Agora o aviso que importa. "Fortemente tipada" e "fracamente tipada" devem ser evitados. Três motivos. Primeiro: misturam dimensões independentes — num texto, "forte" ora quer dizer verificação estática, ora ausência de conversões, ora segurança de memória. Segundo: sugerem uma escala linear de fraco a forte, que não existe — sistemas de tipos diferem em vários eixos ortogonais. Terceiro: não são termos formais, com definição aceita; já estático/dinâmico, sound/unsound, safe/unsafe são bem definidos.
:::

## O que dizer no lugar? {.concept}

::: notes
No lugar de forte e fraca, diga a propriedade. A tabela separa as perguntas: quando se verifica, se as anotações são explícitas ou inferidas, se há conversões implícitas, se o sistema é sound, se a memória é segura, se os valores carregam tags de tipo. Cada coluna tem exemplos. E note: sound é relativo a uma semântica — Haskell é sound no fragmento puro, TypeScript é estático mas any o torna unsound. Nenhum desses é um selo global.
:::

[Mencione a exata propriedade você quer dizer.]{.bred}

| Dimensão | Vocabulário preciso | Exemplos |
|---|---|---|
| Quando verifica? | estática × dinâmica | Haskell × Python |
| Como são as anotações? | explícitas × inferidas | Java × ML |
| Tem conversões? | com × sem implícitas | C × Rust |
| Soundness | _sound_ × _unsound_ | Haskell × TypeScript |
| É _safe_ p/ memória? | _safe_ × _unsafe_ | Python × C |
| Representação em valores? | _tagged_ × _untagged_ | Python × C |

. . .

:::destaque
Percebe como usar _fracamente_ e _fortemente_ é [reducionismo]{.red}?
:::

## Exemplo no contexto do curso… {.exemplo}

```aljabr
2 + (1 < 2)            # -> Em Aljabr -> 3
                       # -> Em Church -> erro de tipo
```

. . .

O programa acima, em Aljabr, vale `3` porque a comparação devolve
**número**: não há `Bool` distinto de `Num`. 

Não é que uma LP seja "_fracamente tipada_" e a outra "_fortemente tipada_": é
que Aljabr faz **verificação dinâmica**, **não tem o tipo Bool**, e, portanto, **não tem _tagging_**. Ainda inclui uma **decisão de design** sobre comparações.

Compare com este outro exemplo. Mesma natureza de "texto", mas 
produz um [erro]{.bred} em execução (tem
verificação dinâmica).

```aljabr
2 + (fn (x) => x)      # -> erro em tempo de execução
```

::: notes
Voltemos ao exemplo que plantou a unidade, lá na Aula 14. 2 + (1 < 2) vale 3 porque, em aljabr v3, a comparação devolve um número — não existe Bool distinto de Num. Chamar isso de "fraca" não descreve nada; o que descreve é verificação dinâmica, sem anotações, e uma decisão de design sobre comparações. Church é a mesma coisa, com verificação estática, anotações explícitas e Bool distinto de Num.
:::

## O que se ganha e o que se perde

| | Estática | Dinâmica |
|---|---|---|
| Erros | antes de executar | só se o caminho rodar |
| Documentação | anotações = contrato | nomes, testes |
| Custo | anotações, cerimônia | erros tardios |
| Flexibilidade | rejeita alguns que rodariam | aceita alguns que falham |

. . .

Não há lado "_certo_": depende do domínio e das preferências do _designer_.

::: notes
Nenhum dos dois lados é o certo. Estática compra erros cedo e documentação, custa anotações e conservadorismo. Dinâmica compra prototipagem rápida, custa erros tardios. A escolha depende do domínio: um compilador ou um sistema financeiro tolera pouca falha em troca de verificação; um script prefere o ciclo curto. O importante é saber o que se está abrindo mão.
:::

## Linguagens reais

| Linguagem | Verificação | Anotações |
|---|---|---|
| ML / Haskell | estática | inferidas |
| Java | estática | obrigatórias |
| Python | dinâmica | opcionais (`mypy`, `pyright`) |
| JavaScript | dinâmica | — |
| TypeScript | estática (apagada) | opcionais (`any`) |
| C / C++ | estática | obrigatórias (casts/union) |
| `church` | estática | obrigatórias (parâmetros + `letrec`) |

. . .

Ser estática não implica anotações obrigatórias, nem garante *soundness*.

::: notes
O quadro das linguagens reais. Reparem em duas coisas. Primeiro: estática não implica anotações obrigatórias — ML e Haskell inferem, Java exige, Python e TypeScript permitem anotar. Segundo: estática não implica soundness — TypeScript é estático mas any abre um buraco; C é estático mas casts e union permitem reinterpretar valores. A decisão B de church é uma escolha de projeto, não uma consequência da tipagem estática.
:::

## Variáveis de tipo

Nossa gramática não tem variáveis:

```text
tipo ::= Num | Bool | (tipo, ..., tipo) -> tipo
```

. . .

```haskell
id :: a -> a
id x = x
```

$$\forall a.\ a \to a$$

. . .

A identidade não faz nada com o argumento — por isso serve para todo tipo.

::: notes
Uma consequência da nossa gramática: não há variáveis de tipo. Em church, fn (x: Num) => x tem tipo (Num) -> Num, e não há como escrever a identidade para todo tipo. Em Haskell, a é uma variável de tipo que representa qualquer tipo, e id :: a -> a lê-se "para todo a, a vai em a". A identidade serve para todo tipo justamente porque não faz nada com o argumento.
:::

## Instanciação e reuso

```haskell
id 42      -- a = tipo de 42
id True    -- a = Bool
```

. . .

```aljabr
let idNum  = fn (x: Num)  => x in idNum(21)
let idBool = fn (x: Bool) => x in idBool(verdadeiro)
```

. . .

```haskell
twice :: (a -> a) -> a -> a
```

::: notes
Um valor polimórfico é usado em vários tipos pela instanciação: o esquema ∀a. a -> a vira o tipo de 42, vira Bool, conforme o contexto. Em church, cada tipo exige uma função própria — idNum e idBool, escritas duas vezes. O mesmo vale para twice: em Haskell ele é polimórfico, em church só existe na forma monomórfica sobre Num. Polimorfismo paramétrico é o que permite um código para muitos tipos.
:::

## Três polimorfismos

| Tipo | O que é | Onde aparece |
|---|---|---|
| Paramétrico | mesmo código para todo tipo | `id : ∀a. a -> a` (não em `church`) |
| Ad-hoc | códigos diferentes sob o mesmo nome | `==` em `Bool` (Pedido 2) |
| Por subtipos | valor entra onde se espera um supertipo | ligação tardia (Aulas 18–19) |

. . .

A palavra "polimorfismo" mistura os três.

::: notes
Não confundir os três polimorfismos. O paramétrico é o mesmo código servindo para todo tipo, uniformemente. O ad-hoc é sobrecarga — códigos diferentes sob o mesmo nome, escolhidos pelo tipo; o nosso pedido de sobrecarregar == era isso. E o por subtipos é o das Aulas 18 e 19, da ligação tardia. A palavra polimorfismo mistura os três.
:::

## `let`-polimorfismo

A generalização acontece **só no `let`**:

```text
let id = fn (x) => x in id(id)          # bem tipado
```

. . .

Dentro de um `fn`, o parâmetro é **monomórfico**:

```haskell
\f -> (f 1, f True)                     # rejeitado (f com dois tipos)
```

. . .

Aceitar o segundo exige polimorfismo de **rank superior** — que HM não tem.

::: notes
Uma sutileza do Hindley–Milner. A generalização — transformar um tipo em um esquema com ∀ — acontece só em vinculações let, não nos parâmetros de uma função. Por isso let id = fn (x) => x in id(id) é bem tipado: a mesma id é usada em dois tipos. Já um parâmetro f é monomórfico: um corpo que usasse f em dois tipos diferentes — como f 1 e f True — não teria tipo em HM. Aceitar isso exigiria polimorfismo de rank superior. Inferência e polimorfismo andam juntos, mas não são a mesma coisa.
:::

## Por que `church` não tem

- a gramática não tem variáveis de tipo;
- a igualdade é estrutural — não há como **instanciar** uma variável;
- anotações não impedem polimorfismo — o que falta é a noção de `∀`.

. . .

```aljabr
fn (x: a) => x          # não existe: `a` não é um tipo de `church`
```

::: notes
Por que church não tem polimorfismo. A gramática não tem variáveis de tipo; a igualdade de tipos é estrutural e não há como instanciar uma variável; e, importante, as anotações não são o obstáculo — poderíamos escrever fn (x: a) => x com variáveis explícitas. O que falta é a própria noção de variável de tipo e de quantificador ∀. É a dívida técnica da Aula 20, e o assunto de um curso de tipos.
:::

## Parametricidade

$$\forall a.\ a \to a$$

Um termo desse tipo **só pode ser** a identidade (ou não terminar).

. . .

Quanto mais genérico o tipo, mais **restrito** o comportamento —
o tipo não promete o que o código faz, ele **restringe** as opções.

::: notes
Para encerrar o polimorfismo, uma observação sem prova. Um termo do tipo ∀a. a -> a só pode ser a identidade: não há como fabricar um valor de tipo a do nada, então a única saída é devolver o argumento. Isso é a parametricidade — os teoremas de graça do Wadler. Quanto mais genérico o tipo, mais restrito o comportamento. É o mesmo espírito da segurança de tipos: o verificador não promete o que o programa faz, ele restringe as opções.
:::

## Fora de escopo: *soundness*

- **progresso**: uma expressão fechada e bem tipada é um valor ou dá um passo;
- **preservação**: se $e : \tau$ e $e \longrightarrow e'$, então $e' : \tau$.

. . .

```aljabr
1 / 0     # bem tipado e devolve erro → o enunciado precisa excluir
          # operações parciais
```

. . .

"Programas bem tipados não dão erro" é um **teorema com hipóteses**.

::: notes
O que fica de fora, e por quê. Primeiro, a prova de soundness. Enunciamos na Aula 21: se o programa é aprovado, não dá erro de tipo. Provar isso é estabelecer progresso e preservação, por indução sobre a derivação. E exige uma definição precisa de erro — no nosso caso, 1/0 é bem tipado e devolve erro, então o enunciado precisa excluir operações parciais. Ou seja: a frase é um teorema com hipóteses, não um slogan. Fica para um curso de fundamentos ou de tipos.
:::

## Fora de escopo: Hindley–Milner

```text
fn (x) => x        : ∀a. a -> a
fn (x) => x + 1    : (Num) -> Num
```

. . .

- unificação, generalização, *let*-polimorfismo: um assunto à parte;
- as anotações são uma **especificação** que o verificador confere;
- para o curso, o objetivo são as **regras**, não o algoritmo.

::: notes
Segundo: a inferência de tipos. Se não exigíssemos anotações, o verificador poderia inferir — é o Hindley–Milner, com unificação, generalização e let-polimorfismo. Não adotamos por três motivos: o algoritmo é um assunto à parte; as anotações são uma especificação escrita pelo programador, que o verificador confere; e o objetivo do curso são as regras, não o algoritmo. A consequência é que church é monomórfica.
:::

## Força de especificação

| Etapa | Como se estabelece o que faz |
|---|---|
| Unidades 1–6 | execução, testes |
| Unidade 8 | verificação estática de tipos |
| ? | contrato explícito (Aula 28) |

. . .

De "eu vi funcionar" para "o texto garante" — e a terceira coluna fica em aberto.

::: notes
Vamos começar uma linha nova na tabela de síntese. Ela não compara linguagens; compara formas de estabelecer o que um programa faz. Unidades 1 a 6: execução e testes — confiança empírica. Unidade 8: verificação estática — garantia sobre uma classe de erros, antes de executar. E a terceira coluna fica em aberto de propósito: contrato explícito sobre comportamento, na Aula 28. A pergunta da Aula 19 — nomear uma interface basta? — continua em aberto.
:::

## Fechando a coluna "tipos"

| Linguagem | Tipos |
|---|---|
| `aljabr` v3 / v4 | dinâmicos |
| `algora` | dinâmicos |
| `church` | **estáticos**; anotações; verificação antes da execução |

. . .

`church` fecha a coluna — mas não cobre objetos, `match` nem estado:
as dimensões são independentes.

::: notes
Fechamos a coluna tipos da tabela de síntese. Aljabr e algora: dinâmicos. Church: estáticos, com anotações e verificação antes da execução. Mas note o que church não cobre: objetos, match, estado. Um sistema de tipos para algora ou para aljabr v4 seria outra extensão. As dimensões são independentes — essa é a tese da Aula 23.
:::

## Tarefa: estender o verificador

| Opção | Dificuldade |
|---|---|
| A. `&&` e `\|\|` | média |
| B. retorno opcional em `fn` | média |
| C. `let` anotado | média |
| D. `if` numérico | fácil |
| E. `==` em `Bool` | fácil/média |
| F. remover `Bool` | difícil |

. . .

Entregável: código + testes + relatório de uma página
(regras, aceitos/rejeitados, o que continua conservador).

::: notes
A tarefa substitui a sessão de exercícios. Escolham uma extensão, implementem no fork de church e escrevam os testes. As opções vão de fácil a difícil. O entregável: código, testes de programas aceitos e rejeitados, e um relatório de uma página dizendo quais regras mudaram, o que passou a ser aceito ou rejeitado, e o que continua conservador. Dúvidas na Aula 24 ou na revisão.
:::

## Próxima aula

- **Aula 23** — Unidade 9: síntese (retomar a tabela inteira)
- **Aula 24** — folga / 2ª aula da Unidade 9
- **Aula 25** — revisão para a Prova 2

. . .

Tragam a tabela preenchida — e uma linguagem real para posicionar.

::: notes
Na próxima aula, a síntese: retomamos a tabela construída desde a Aula 14 e a discutimos por inteiro. A tese: uma linguagem não é funcional porque alguém deu a ela esse rótulo — ela é funcional por causa das escolhas que faz. Tragam a tabela e escolham uma linguagem real para posicionar. A Aula 24 é a folga ou a segunda aula da Unidade 9, e a 25 é a revisão.
:::
