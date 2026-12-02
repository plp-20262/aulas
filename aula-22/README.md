# Aula 22 — 02/Dez — Unidade 8 (3/3): tipagem estática × dinâmica

- Conclusão da Unidade 8
- Slides da aula: a preparar

> Tema da aula: fechar a Unidade 8. `church` já está especificada e
> implementada; hoje **não há construção nova**. A aula é de discussão:
>
> 1. O que o verificador de `church` compra, o que ele custa e onde estão
>    seus limites?
> 2. O que significam, com precisão, "tipagem estática × dinâmica" e por
>    que "tipagem forte × fraca" é um jargão que deve ser evitado?
> 3. Como as linguagens que conhecemos se posicionam nessas dimensões?
>
> Roteiro (ciclo reduzido, bloco de discussão):
>
> - **Bloco 1** — o verificador em ação (≈ 15 min)
> - **Bloco 2** — pedidos de mudança: o sistema de tipos como artefato de
>   design (≈ 15 min)
> - **Bloco 3** — estática × dinâmica, o problema do jargão "forte ×
>   fraca", linguagens reais (≈ 30 min)
> - **Bloco 4** — o que fica fora de escopo, e por quê (≈ 10 min)
> - **Bloco 5** — força de especificação e tabela de síntese (≈ 10 min)
> - **Bloco 6** — tarefa prática e fecho (≈ 5 min)
>
> Esta é a última aula da Unidade 8. A Aula 23 é a síntese do curso.

> A referência de `church` está em
> [`../aula-20/church-v1/`](../aula-20/church-v1/): especificação
> (`README.md`), manual (`MANUAL.md`) e implementação (`church.py`,
> `verifica.py`, `tests/`).


## Retomando da aula anterior

Na Aula 21 formalizamos `church`. Primeiro o julgamento

$$
\Gamma \vdash e : \tau
$$

e o contexto de tipos $\Gamma$; depois as regras, uma por construção:
`(T-Num)`, `(T-Verd)`, `(T-Falso)`, `(T-Var)`, `(T-Let)`, `(T-Op)`,
`(T-OpUn)`, `(T-Lam)`, `(T-App)`, `(T-If)` e `(T-LetRec)`. Vimos duas
derivações — `fat`, que funciona, e o combinador $M$, que não tem tipo — e
o esboço do verificador, com uma cláusula por regra.

Ficaram registradas quatro propriedades:

- **determinismo**: no máximo um tipo por $(\Gamma, e)$;
- **terminação**: o verificador percorre a árvore uma vez e sempre para;
- **segurança de tipos** (apenas enunciada): se $\emptyset \vdash e : \tau$,
  a execução não dá erro de tipo;
- **conservadorismo**: o verificador rejeita alguns programas que
  executariam sem erro.

Hoje usamos as duas últimas como fio da discussão. A primeira diz o que o
sistema promete; a segunda, o que ele cobra.

Vale lembrar também de onde viemos. Na Aula 19, fechamos a Unidade 7 com
uma lista de erros que só apareciam **quando o programa executava** — a
leitura de um campo ausente, o ramo `Pot` esquecido, a chamada
`alimenta(5, 3)`. A Unidade 8 foi a resposta a essa lista. Hoje avaliamos a
resposta: o que ela cobre, o que não cobre e a que preço.


## Bloco 1: O verificador em ação (≈ 15 min)

Vamos usar o verificador de referência como instrumento. Para cada
programa, **preveja** o resultado antes de abrir a resposta: o verificador
aceita (e com que tipo) ou rejeita (e por quê)?

1. `42`
2. `verdadeiro`
3. `2 + verdadeiro`
4. `(1 < 2) + 1`
5. `if 0 then 1 else 2`
6. `verdadeiro == verdadeiro`
7. `let dobro = fn (x: Num) => x * 2 in dobro(21)`
8. `letrec fat = fn (n: Num) : Num => if n == 0 then 1 else n * fat(n - 1) in fat(5)`
9. `let twice = fn (f: (Num) -> Num) => fn (x: Num) => f(f(x)) in twice(fn (n: Num) => n + 1)(0)`
10. `fn (x: Num) => x(x)`
11. `letrec f = fn (n: Num) : Num => verdadeiro in f(1)`
12. `1 / 0`
13. `letrec f = fn (n: Num) : Num => f(n) in f(1)`
14. `if verdadeiro then 1 else 2 + verdadeiro`

<details>
<summary>Respostas</summary>

| # | Resultado | Por quê |
|---|-----------|---------|
| 1 | `Num` | literal inteiro, `(T-Num)` |
| 2 | `Bool` | literal booleano, `(T-Verd)` |
| 3 | **erro de tipo** | `+` espera `(Num, Num)` e recebe `(Num, Bool)` |
| 4 | **erro de tipo** | `+` recebe `(Bool, Num)`; é o mesmo defeito do programa (a) da Aula 20 (`2 + (1 < 2)`) |
| 5 | **erro de tipo** | `if` exige condição `Bool`; `0` é `Num` |
| 6 | **erro de tipo** | decisão A: `==` só se aplica a `Num` |
| 7 | `Num`; executa `42` | `dobro : (Num) -> Num` |
| 8 | `Num`; executa `120` | o tipo de `fat` é declarado pela anotação de retorno |
| 9 | `Num`; executa `2` | `twice : ((Num) -> Num) -> (Num) -> Num` |
| 10 | **erro de tipo** | `(T-App)` exige tipo de função; `x : Num` |
| 11 | **erro de tipo** | o corpo tem tipo `Bool`, mas o retorno declarado é `Num` |
| 12 | `Num`; executa `erro` | divisão por zero é uma operação parcial |
| 13 | `Num`; não termina | o tipo não promete terminação |
| 14 | **erro de tipo** | o ramo `else` não tem tipo; o verificador olha **os dois** ramos |

</details>

Repare nas três últimas linhas. **Aceito** não significa "correto" nem
"termina": significa apenas que o programa passou pelo verificador.
`1 / 0` é bem tipado e falha na execução; `letrec f = ... => f(n)` é bem
tipado e não termina; e `if verdadeiro then 1 else 2 + verdadeiro` é
rejeitado, embora a execução nunca chegasse ao `else`. São os dois lados do
mesmo compromisso: o verificador **não promete tudo** e, para não aceitar
de menos, **rejeita um pouco demais**.

> **Pergunta:** qual é a diferença entre um **erro de tipo** e um **erro
> dinâmico**? Dê um exemplo de cada no quadro acima.
> <details>
> <summary>Clique para ver a resposta</summary>
>
> <br>Um **erro de tipo** é a ausência de derivação: o programa é
> rejeitado **antes** de executar e nunca chega ao interpretador
> (`2 + verdadeiro`, item 3). Um **erro dinâmico** é uma falha durante a
> execução de um programa **bem tipado** (`1 / 0`, item 12): o verificador
> aprovou, mas a operação não tem resultado. O primeiro é uma propriedade
> do texto; o segundo, um evento da execução.
> </details>

No interpretador, a saída tem a forma `valor : tipo`:

```text
let dobro = fn (x: Num) => x * 2 in dobro(21)

-->  42 : Num
```

Como os tipos são apagados, `verdadeiro` imprime `1`; o que preserva a
informação é o tipo impresso ao lado. Uma execução de `verdadeiro` mostra
`1 : Bool` — valor `1`, tipo `Bool`.


## Bloco 2: Pedidos de mudança — o sistema de tipos como artefato de design (≈ 15 min)

A melhor forma de entender um sistema de tipos é tentar mudá-lo. Para cada
pedido abaixo, responda antes de seguir:

1. Qual **regra de tipo** muda?
2. Que **outras partes** do pipeline mudam (léxico, parser, avaliador,
   testes)?
3. O que passa a ser **aceito** ou **rejeitado**?
4. A mudança é **local** (uma extensão) ou **global** (muda uma decisão de
   design)?

### 2.1 "Quero `if` com condição numérica"

```text
if 0 then 1 else 2
```

Hoje o verificador rejeita: `(T-If)` exige condição `Bool`. O pedido é
voltar, para o `if`, à condição numérica de `aljabr` v3 (`0` é falso).
A mudança mínima em `verifica.py` é relaxar a premissa:

```python
# (T-If), versão relaxada: condição Bool OU Num
if tc not in (TBool(), TNum()):
    return Erro(f"condição de 'if' deve ser Bool ou Num, mas é {tc}")
```

O que muda:

- **regra de tipo**: uma linha; ou uma regra `(T-IfNum)` separada, se
  preferirmos manter as duas condições explícitas;
- **avaliador**: **nada**. O `eval` de `church` herdou de v3 a semântica do
  `if`, que já aceita número (`cond != 0`); e, por apagamento, `verdadeiro`
  chega ao avaliador como `1`;
- **parser e léxico**: nada;
- **aceitação**: `if 0 then 1 else 2` passa a ser aceito; `if 1 < 2 then ...`
  continua aceito;
- **rejeição**: `2 + (1 < 2)` **continua rejeitado** — a decisão A
  (`Bool` distinto de `Num`) não foi tocada.

### 2.2 "Quero comparar booleanos"

```text
verdadeiro == verdadeiro
```

Hoje é rejeitado: `==` só se aplica a `Num`. A regra nova é simples —
`(Bool, Bool) -> Bool` —, mas a implementação não é tão simples: a tabela
`SIG` guarda **uma** assinatura por operador:

```python
SIG = {
    ...
    "==": ((TNum(), TNum()), TBool()),
}
```

Para aceitar as duas, `SIG` precisa representar **sobrecarga**: uma lista
de assinaturas por operador, ou um caso especial para `==`. O avaliador não
muda: na execução, `verdadeiro == falso` é `1 == 0`, que já funciona.

O ponto conceitual: a mudança é pequena na regra, mas **revê a decisão A**.
Comparar booleanos deixa de ser proibido. Uma decisão de design não se
altera só na regra; ela se altera no conjunto de programas que a linguagem
aceita.

### 2.3 "Quero `&&` e `||`"

Aqui há mais trabalho, e ele mostra bem a divisão de responsabilidades:

| Parte | O que muda |
|-------|------------|
| léxico | dois novos tokens (`&&`, `\|\|`) |
| parser | precedência e associatividade; ambos ligam mais fraco que `==` (e `&&` mais forte que `\|\|`), e mais fraco que a aplicação |
| regra de tipo | assinatura `(Bool, Bool) -> Bool` |
| avaliador | implementar a operação sobre `0`/`1` |
| testes | programas aceitos e rejeitados |

Mas há uma decisão que a **regra de tipo não resolve**: `&&` é **estrito**
ou **curto-circuita**? Se for um operador binário comum, o avaliador avalia
os dois operandos — e `falso && (1 / 0 == 1)` vale `erro` (porque `1 / 0`
é `erro`) em vez de `falso`. Se quisermos curto-circuito, precisamos de uma
**regra de avaliação** nova, como a do `if`, que avalia o lado direito
somente quando necessário.

> **Moral:** a regra de tipo diz **o que é bem tipado**; ela não diz **o
> que é avaliado**. As duas coisas são especificadas separadamente.

### 2.4 "Quero anotar o `let`"

```text
let x: Num = 2 + 3 in x * 2
```

A anotação é uma **promessa** do programador, como o tipo de retorno do
`letrec`: o verificador confere se `e` tem o tipo declarado e usa esse tipo
para `x`. A execução ignora a anotação (apagamento). Mudam o parser (a
gramática do `let` ganha `: tipo`) e o verificador (uma premissa a mais);
o avaliador, não.

É o mesmo padrão do `letrec`: **anotar é declarar uma interface; verificar
é conferir se o corpo a cumpre**. A diferença é que, no `let`, a anotação é
dispensável do ponto de vista do sistema (o tipo de `e` já é calculável);
ela serve para documentar e para **fixar** a intenção do programador.

### 2.5 "Quero remover o `Bool`"

Este é o pedido oposto aos anteriores: voltar à **decisão A, opção 1**.
Sem `Bool`, as comparações devolvem `Num` (`0`/`1`), `if` aceita número e
`2 + (1 < 2)` volta a valer `3`. O que muda:

- **léxico**: somem as categorias `VERDADEIRO`, `FALSO` e `TBOOL`;
  `TNUM` continua;
- **parser**: somem os literais booleanos e as anotações `Bool`; `Num`
  continua;
- **tipos**: some `TBool`;
- **verificador**: somem `(T-Verd)` e `(T-Falso)`; `(T-Op)` muda as
  assinaturas de `==` e `<`; `(T-If)` volta a exigir número;
- **avaliador**: somem os nós de booleano;
- **testes, exemplos e documentação**: tudo o que usa `verdadeiro`/`falso`
  deixa de compilar.

Este é o contraste que interessa: **remover uma decisão de design é uma
mudança global**. Os pedidos 2.1–2.4 são **extensões locais**; 2.5 é um
**redesenho**.

### 2.6 O que os pedidos revelam

| Pedido | Regra de tipo | Outras partes | Alcance |
|--------|---------------|---------------|---------|
| `if` numérico | relaxar `(T-If)` | nada (o `eval` já aceita) | local |
| `==` em `Bool` | duas assinaturas | tabela `SIG` + verificador | local, mas revê a decisão A |
| `&&` e `\|\|` | nova assinatura | léxico, parser, avaliador | extensão |
| `let` anotado | nova premissa | parser | extensão |
| remover `Bool` | várias | léxico, parser, tipos, avaliador, testes | **global** |

Um sistema de tipos é um **artefato de design**. A regra é a parte visível;
o custo está nas outras partes do pipeline e, principalmente, nas decisões
que ela **fixa**. É o mesmo raciocínio das Aulas 9 e 14: a decisão vem
primeiro; a regra é a sua consequência formal.


## Bloco 3: Estática × dinâmica e o problema de "forte × fraca" (≈ 30 min)

### 3.1 Uma distinção precisa

"Tipagem estática × dinâmica" é uma distinção bem definida: responde
**quando** se verifica. Já "tipagem forte × fraca" não é uma segunda
dimensão comparável — é um rótulo informal que mistura várias propriedades
independentes. Vamos primeiro fixar a distinção precisa e, em 3.2,
desmontar o jargão. Por isso, nesta aula, "forte × fraca" aparece sempre
entre aspas: é o jargão que vamos **criticar**, não uma categoria que vamos
usar.

| | Tipagem estática | Tipagem dinâmica |
|---|---|---|
| Quando se verifica | antes de executar | durante a execução |
| O que se examina | o texto (a AST) | os valores |
| Unidade do erro | o programa inteiro | a operação |
| Exemplo no curso | `church` | `aljabr` v3/v4, `algora` |

Todas as linguagens que construímos até aqui — `rpn`, `mlisp`, `calc`,
`aljabr` v1–v4 e `algora` — eram dinâmicas (ou não tipadas). `church` é a
primeira exceção.

Uma precisão de vocabulário: "dinamicamente tipada" não significa "sem
tipos". `aljabr` v3 tem um **único domínio de valores** (números e
closures) e verifica as operações em tempo de execução; em termos técnicos,
é essencialmente **não tipada** (*untyped*). O que `church` acrescenta é um
**sistema de tipos** no sentido próprio: um conjunto de tipos e de regras
que julgam o texto **antes** de executar.

A fronteira não é absoluta: a **tipagem gradual** (TypeScript; `mypy` em
Python) mistura as duas abordagens — verifica estaticamente uma parte do
programa e deixa outra para a execução.

### 3.2 O problema do jargão "forte × fraca"

> **Evite, sempre que possível, os termos "fortemente tipada" e
> "fracamente tipada"** — e evite-os ainda mais quando quiser ser preciso.
> Eles são jargão informal da computação, não termos técnicos.

Os motivos são três:

1. **Misturam dimensões independentes.** "Forte" costuma ser usado, na
   mesma frase, para falar de verificação estática, de conversões
   implícitas, de segurança de memória e de *soundness* — propriedades que
   não andam juntas.
2. **Sugerem uma escala linear que não existe.** Não há um único eixo de
   "fraco" a "forte": sistemas de tipos diferem em vários eixos ortogonais,
   e uma linguagem pode ser "forte" em um eixo e "fraca" em outro.
3. **Não são termos formais.** Não há definição aceita de "tipagem forte".
   Já "estática × dinâmica", *sound/unsound*, *safe/unsafe*, "anotações
   explícitas × inferidas" e "valores *tagged* × *untagged*" são noções
   bem definidas (cada uma à sua maneira).

O que fazer no lugar? **Diga qual propriedade você quer dizer.** A tabela
abaixo separa as perguntas:

| Dimensão | Pergunta | Vocabulário preciso | Exemplos |
|---|---|---|---|
| Quando se verifica | antes ou durante a execução? | **estática** × **dinâmica** | Haskell × Python |
| Anotações | o programador escreve os tipos? | **explícitas** × **inferidas** (implícitas) | Java × ML |
| Conversões | há coerções silenciosas? | **com conversões implícitas** × **sem conversões implícitas** | C × Rust |
| Soundness | o sistema garante ausência de erros de tipo? | **sound** × **unsound** | Haskell × TypeScript |
| Memória | o acesso é seguro? | **safe** × **unsafe** | Python × C |
| Representação | os valores carregam tags de tipo? | **tagged** × **untagged** | Python × C |

> *Sound* é sempre relativo a uma semântica e a uma definição de "erro".
> Haskell é *sound* no fragmento puro, mas `unsafePerformIO` é uma
> escotilha; TypeScript é estático, mas `any` o torna *unsound*. Nenhuma
> dessas qualificações é um selo global.

Agora o exemplo do curso, sem o jargão. Em `aljabr` v3:

```text
2 + (1 < 2)              # -> 3
2 + (fn (x) => x)        # -> erro
```

`2 + (1 < 2)` vale `3` porque as comparações devolvem números e a
linguagem tem **um único domínio de valores** (números e closures): não há
`Bool` distinto de `Num` para ser violado. `2 + (fn (x) => x)` devolve
`erro` porque o *lift* exige números. Chamar v3 de "fraca" não descreve
nada disso; o que descreve é: **verificação dinâmica**, **sem anotações**,
**valores tagged** (número ou closure) e uma **decisão de design** sobre
comparações. Em `church`, a verificação é **estática**, as anotações são
**explícitas**, os tipos são **apagados** na execução e `Bool` é distinto
de `Num`.

> **Regra prática:** se alguém disser "linguagem forte", pergunte: *forte
> em relação a quê?* A resposta quase sempre revela qual dimensão está em
> jogo — e qual está sendo confundida com as outras.

Guardar isso evita uma confusão comum em tutoriais e entrevistas:
"Python é fortemente tipada?" não é uma pergunta bem formada até que se
diga **qual** propriedade está em jogo — verificação, conversões,
*soundness*, memória, anotações ou representação.

### 3.3 O que se ganha e o que se perde

|  | Tipagem estática | Tipagem dinâmica |
|---|---|---|
| Erros | uma classe é detectada **antes** de executar | detectada só se o caminho for executado |
| Documentação | anotações são um contrato verificável | nomes, testes e documentação externa |
| Evolução | refatoração mais segura; IDE ajuda | prototipagem rápida; menos cerimônia |
| Custo | anotações, verbosidade, "lutar com o verificador" | erros tardios; mais testes |
| Flexibilidade | rejeita programas que executariam (conservador) | aceita programas que falham |
| Garantia | não promete terminação nem ausência de erros | idem, e mais |

Nenhum dos dois lados é "o certo". A escolha depende do domínio: um
compilador ou um sistema financeiro tolera pouca falha em troca de
verificação; um *script* de automação ou um protótipo prefere o ciclo
curto. O importante é saber **o que se está abrindo mão**.

### 3.4 Linguagens reais

| Linguagem | Verificação | Anotações | Observação |
|---|---|---|---|
| ML / Haskell | estática | inferidas (poucas) | polimorfismo paramétrico; `id :: a -> a` |
| Java | estática | obrigatórias | nominal, verbosa; `null` é um buraco |
| Python | dinâmica | opcionais (desde 3.5) | `mypy` verifica antes; a execução ignora |
| TypeScript | estática (apagada) | opcionais | estrutural; `any` abre um buraco de *soundness* |
| JavaScript | dinâmica | — | coerções surpreendentes (`1 + "1"` vale `"11"`) |
| C / C++ | estática | obrigatórias | *casts* e `union`: conversões não verificadas e memória insegura |
| `church` | estática | obrigatórias nos parâmetros e no retorno do `letrec` | monomórfica; sem inferência |

Repare que "estática" não implica "anotações obrigatórias": ML e Haskell
**infere**; Java **exige**; Python e TypeScript **permitem anotar**. Nem
implica *soundness*: TypeScript é estático, mas `any` permite escapar da
verificação; C é estático, mas *casts* e `union` permitem reinterpretar
valores. A decisão B de `church` (anotar parâmetros e o retorno do
`letrec`) é uma escolha de projeto e de didática, não uma consequência da
tipagem estática.

### 3.5 Polimorfismo paramétrico e variáveis de tipo

Nossa gramática de tipos não tem **variáveis de tipo**:

```text
tipo ::= Num | Bool | (tipo, ..., tipo) -> tipo
```

Cada tipo é uma árvore **fechada**: `Num`, `Bool` ou uma função. Por isso o
tipo de `fn (x: Num) => x` é `(Num) -> Num`, e não há como escrever a
**identidade** para todo tipo. Em Haskell, uma variável de tipo (`a`)
representa *qualquer* tipo:

```haskell
id :: a -> a
id x = x
```

`a -> a` é um **esquema de tipo** (*type scheme*): lê-se "para todo tipo
`a`, `a -> a`". Formalmente, um quantificador universal:

$$
\forall a.\ a \to a
$$

A identidade pode receber um número e devolver um número, receber um
booleano e devolver um booleano — porque ela **não faz nada** com o
argumento. É exatamente por o parâmetro ser usado de forma "genérica" que
o tipo pode ser quantificado.

**Instanciação e reuso.**

Um valor polimórfico é usado em vários tipos pela **instanciação**: o
esquema `∀a. a -> a` é instanciado com qualquer tipo concreto, conforme o
contexto:

```haskell
id 42    -- instancia a com o tipo de 42
id True  -- instancia a com Bool
```

Em `church`, cada tipo exige uma função **própria**:

```text
let idNum  = fn (x: Num)  => x in idNum(21)
let idBool = fn (x: Bool) => x in idBool(verdadeiro)
```

O mesmo vale para `twice`. Em Haskell, ele é polimórfico:

```haskell
twice :: (a -> a) -> a -> a
twice f x = f (f x)
```

Em `church`, `twice` só existe na forma monomórfica
`((Num) -> Num) -> (Num) -> Num` (Aula 20, Bloco 3.2). Para usá-lo com
`Bool`, seria preciso reescrevê-lo com anotações `Bool`. O polimorfismo
paramétrico é o que permite **um** código para **muitos** tipos.

**Três polimorfismos (não confundir).**

| Tipo | O que é | Onde aparece no curso |
|---|---|---|
| **Paramétrico** | o mesmo código serve para **todos** os tipos, de modo uniforme | `id : ∀a. a -> a` (não existe em `church`) |
| **Ad-hoc** (sobrecarga) | códigos **diferentes** sob o mesmo nome, escolhidos pelo tipo | sobrecarregar `==` para `Bool` (Bloco 2.2) |
| **Por subtipos** | um valor de um tipo entra onde se espera um supertipo | ligação tardia, Aulas 18–19 |

A palavra "polimorfismo" mistura os três. O Bloco 2.2 (sobrecarregar `==`)
era polimorfismo **ad-hoc**, não paramétrico: o comportamento de `==`
mudaria conforme o tipo. Já a identidade faz **a mesma coisa** para
qualquer tipo.

**Onde a generalização acontece: `let`-polimorfismo.**

Há uma sutileza importante. No Hindley–Milner, a **generalização** — o
passo que transforma um tipo em um esquema `∀a. ...` — acontece apenas em
**vinculações `let`**, não nos parâmetros de um `fn`. Por isso isto é bem
tipado:

```text
let id = fn (x) => x in id(id)
```

Aqui a mesma `id` é usada em dois tipos: como argumento, `id` tem tipo
`a -> a`; como função, `id` tem tipo `(a -> a) -> (a -> a)`. A
generalização no `let` permite isso.

Já dentro de um `fn`, o parâmetro é **monomórfico**: tem um único tipo
fixo. Um corpo que usasse `f` em dois tipos diferentes — como `f(1)` e
`f(verdadeiro)` — não teria tipo em HM. Em Haskell, o exemplo clássico é
rejeitado:

```haskell
\f -> (f 1, f True)   -- rejeitado: f precisaria de dois tipos ao mesmo tempo
```

(`\f -> ...` é o lambda do Haskell; equivale ao nosso `fn (f) => ...`.)

Aceitar isso exigiria polimorfismo de **rank superior** (*higher-rank*),
que HM não tem. É um bom lembrete de que "polimorfismo" também tem regras
próprias — e de que inferência e polimorfismo andam juntos, mas não são a
mesma coisa.

**Por que `church` não tem isso.**

- a gramática de tipos não tem variáveis: todo tipo é `Num`, `Bool` ou uma
  função de tipos fechados;
- a igualdade de tipos é **estrutural**, e não há como **instanciar** uma
  variável de tipo;
- a decisão B exige anotações — mas note: anotações **não** impedem
  polimorfismo. Poderíamos escrever `fn (x: a) => x` com variáveis
  explícitas; o que falta é a própria noção de variável de tipo e de
  quantificador `∀`.

É uma **dívida técnica** registrada na Aula 20, e o motivo é o mesmo pelo
qual a inferência fica fora de escopo: variáveis de tipo, unificação e
generalização são o assunto de um curso de tipos (ver Bloco 4.2).

**Parametricidade: uma garantia "de graça".**

Uma última observação, sem prova. Um termo do tipo `∀a. a -> a` **só pode
ser** a identidade (ou não terminar): não há como fabricar um valor de tipo
`a` "do nada", então a única saída é devolver o argumento. Isso é a
**parametricidade** (*theorems for free*, Wadler): quanto mais genérico o
tipo, mais **restrito** o comportamento. O tipo polimórfico não promete o
que o código faz — ele **restringe** as opções, exatamente como faz a
segurança de tipos da Unidade 8.


## Bloco 4: O que fica fora de escopo (≈ 10 min)

### 4.1 Prova de segurança de tipos (*soundness*)

Enunciamos, na Aula 21: se $\emptyset \vdash e : \tau$, a execução não dá
erro de tipo. Provar isso é estabelecer duas propriedades:

- **progresso**: uma expressão fechada e bem tipada é um valor ou pode dar
  um passo;
- **preservação**: se $e : \tau$ e $e \longrightarrow e'$, então
  $e' : \tau$.

A prova é uma indução sobre a derivação de tipos — e exige uma definição
precisa de "erro". No nosso caso, `1 / 0` é bem tipado e devolve `erro`;
logo, o enunciado precisa excluir operações parciais (ou tratar `erro` como
um valor definido). Isso mostra que "programas bem tipados não dão erro" é
um **teorema com hipóteses**, não um slogan. Fica para um curso de
fundamentos ou de tipos.

### 4.2 Inferência de tipos (Hindley–Milner)

Se não exigíssemos anotações, o verificador poderia **inferir** os tipos?
Para um fragmento como o nosso, sim: é o que faz o algoritmo de
Hindley–Milner, com unificação e tipos principais.

```text
fn (x) => x          : ∀a. a -> a
fn (x) => x + 1      : (Num) -> Num
```

Por que não adotamos? (É a decisão B da Aula 20.)

- o algoritmo é um assunto à parte: unificação, generalização,
  *let*-polimorfismo;
- as anotações são uma **especificação** escrita pelo programador, e o
  verificador a confere;
- para o curso, o objetivo é entender as **regras**, não o algoritmo.

A consequência já apareceu no Bloco 3.5: `church` é **monomórfica**. Uma
linguagem com inferência e polimorfismo (ML, Haskell) aceita `fn (x) => x`
com o tipo `∀a. a -> a`; a nossa exige uma anotação e fixa um tipo.

### 4.3 Outros buracos

- **exaustividade de `match`** (Aulas 17 e 19) exigiria carregar o nome do
  tipo nos valores ou uma AST tipada; `aljabr` v4 não tem isso;
- **objetos e subtipagem** (Aulas 18 e 19) exigiriam tipos de record,
  subtipagem e regras para estado mutável;
- **efeitos, concorrência e contratos** ficam para outras unidades ou
  outros cursos.

"Fora de escopo" não é "sem importância": é o recorte que cabe em três
aulas. A Unidade 8 manteve o núcleo — julgamento, regras e verificador — e
cortou a periferia. Saber **onde** o recorte foi feito também é parte de
entender o sistema.


## Bloco 5: Força de especificação e tabela de síntese (≈ 10 min)

### 5.1 Uma linha nova: força de especificação

Vamos começar uma linha nova na tabela de síntese. Ela não compara
linguagens; compara **formas de estabelecer o que um programa faz**:

| Etapa | Como se estabelece o que o programa faz | O que se ganha |
|---|---|---|
| Unidades 1–6 | execução, exemplos, testes | confiança empírica, caso a caso |
| Unidade 8 | verificação estática de tipos | garantia sobre uma classe de erros, **antes** de executar |
| ? | contrato explícito sobre comportamento | a definir na Aula 28 |

A progressão não é "linguagens melhores", é **especificações mais fortes**:
de "eu vi funcionar" para "o texto garante uma propriedade" e, depois, para
"o comportamento é especificado". A Unidade 7 já ensaiou uma garantia
manual — os **invariantes** da `Conta` (Aula 19) —, mas sem verificação
automática; era uma promessa do programador, não uma propriedade checada.

A terceira coluna fica em aberto de propósito. A pergunta plantada na Aula
19 — *nomear uma interface basta, ou ela deveria vir acompanhada de uma
promessa verificável?* — é o fio que retoma na Aula 28. Por ora, guarde a
pergunta.

### 5.2 Fechando a coluna "tipos"

| Linguagem | Coluna "tipos" |
|---|---|
| `aljabr` v3 | dinâmicos (um único domínio: números + closures; `2 + (1 < 2)` vale `3`) |
| `aljabr` v4 | dinâmicos (o nome do tipo é só documentação) |
| `algora` v2/v3 | dinâmicos |
| `church` | **estáticos** (`Num`, `Bool`, funções); anotações; verificação antes da execução |

`church` fecha a coluna com o primeiro sistema de tipos do curso. Mas note
o que ele **não** cobre: objetos, `match`, estado. Um sistema de tipos para
`algora` ou para `aljabr` v4 seria **outra extensão** — é o que Java,
Haskell e Rust fazem, cada um a seu modo. As dimensões são independentes:
na Aula 23 veremos que "funcional", "imperativo" e "orientado a objetos"
não são categorias fixas, mas combinações de escolhas.


## Bloco 6: Tarefa prática e fecho (≈ 5 min)

### 6.1 Tarefa: estender o verificador

A tarefa substitui a sessão de exercícios supervisionados. Escolha **uma**
extensão, implemente no seu fork de `church` e escreva os testes. As
opções, em ordem aproximada de dificuldade:

| Opção | O que fazer | Dificuldade | O que exercita |
|---|---|---|---|
| **A. `&&` e `\|\|`** | novos tokens, precedência, assinatura `(Bool, Bool) -> Bool`, avaliação | média | extensão local; estrito × curto-circuito |
| **B. Retorno opcional em `fn`** | `fn (x: Num) : Num => e`; verificar o corpo | média | anotação como promessa; paralelo com `letrec` |
| **C. `let` anotado** | `let x: Num = e in ...`; verificar `e` | média | anotação como promessa; parser |
| **D. `if` numérico** | relaxar `(T-If)`; `0` é falso | fácil | mudança de decisão de design |
| **E. `==` em `Bool`** | duas assinaturas para `==` | fácil/média | sobrecarga; representação de assinaturas |
| **F. Remover `Bool`** | voltar à decisão A, opção 1 | difícil | mudança global; o custo de uma decisão |

Se você escolher **F**, o objetivo não é "terminar rápido": é **medir** o
alcance de uma decisão de design. Anote quantos arquivos, funções e testes
precisaram mudar.

**Entregável:** código + testes (programas aceitos e rejeitados) +
relatório de uma página com:

- quais regras de tipo mudaram (cite os nomes, por exemplo `(T-If)`);
- o que passou a ser aceito ou rejeitado;
- o que continua conservador;
- o que você **não** mudou e por quê.

Dúvidas: Aula 24 (folga) ou revisão. O prazo e a forma de entrega serão
combinados no Classroom.

### 6.2 Decisão de calendário

Confirmar nesta aula se a Aula 24 será usada como **folga** — para absorver
atrasos e dúvidas da tarefa — ou como **segunda aula da Unidade 9**. A
decisão afeta o ritmo da síntese e da revisão.


## Resumo (para guardar)

1. `church` é a primeira linguagem do curso com um **sistema de tipos**:
   os tipos são verificados **antes** da execução e **apagados** na
   execução.
2. O verificador cobre uma **classe** de erros. Ele aceita `1 / 0` e
   programas que não terminam, e rejeita programas que executariam sem
   erro. É **conservador**.
3. Um sistema de tipos é um **artefato de design**. Mudar uma regra pode
   ser local ou global; a regra é a parte visível, e o custo está nas
   outras partes do pipeline e nas decisões que ela fixa.
4. **Estática × dinâmica** é sobre **quando** se verifica. "Forte ×
   fraca" não é uma escala: é jargão que mistura dimensões independentes —
   conversões implícitas, *soundness*, segurança de memória, anotações.
   Prefira: estático/dinâmico, *sound/unsound*, *safe/unsafe*, anotações
   explícitas/inferidas, valores *tagged/untagged*.
5. A tipagem estática compra erros cedo, documentação e refatoração mais
   segura; custa anotações, cerimônia e conservadorismo.
6. As linguagens reais ocupam pontos diferentes: ML/Haskell inferem;
   Java exige; Python é dinâmica com `mypy` opcional; TypeScript é
   gradual, com `any`. `church` é **monomórfica**: sem variáveis de tipo,
   a identidade e `twice` só existem em versões por-tipo; o polimorfismo
   paramétrico fica para um curso de tipos.
7. Provas de *soundness* e inferência (Hindley–Milner) ficam fora de
   escopo — e saber **por que** ficam também é parte do recorte.
8. A linha de **força de especificação** vai do comportamento observado
   em execução à verificação estática de tipos e, depois, a contratos
   explícitos (Aula 28).


## Para a próxima aula

A **Aula 23** é a **Unidade 9: síntese**. Não há linguagem nova: vamos
retomar a tabela construída desde a Aula 14 e discuti-la por inteiro.

- Traga a tabela (ou as anotações) com as colunas preenchidas até aqui.
- Escolha **uma linguagem real** (por exemplo, Python, Java, Scheme,
  Haskell ou Rust) e pense onde ela se posiciona em cada dimensão.
- A tese da aula: uma linguagem não é funcional porque alguém deu a ela
  esse rótulo; ela é funcional por causa das escolhas específicas que faz.
- A pergunta provocadora: *o que você abre mão para programar em estilo
  funcional em Python?*

A **Aula 24** é a folga (ou a segunda aula da Unidade 9), e a **Aula 25**
é a revisão para a Prova 2.


## Exercícios de fixação (sem entrega)

1. **Classificação.** Para cada programa, diga se é aceito (e com que
   tipo) ou rejeitado (e qual premissa falha):
   - `let f = fn (x: Num) => x + 1 in f(verdadeiro)`
   - `if 1 < 2 then verdadeiro else falso`
   - `let g = fn (x: Bool) => if x then 1 else 2 in g(1 < 2)`
   - `fn (x: Bool) => x + 1`
   - `letrec soma = fn (n: Num) : Num => if n == 0 then 0 else n + soma(n - 1) in soma(3)`

2. **`if` numérico.** Mostre a mudança mínima em `verifica.py` para aceitar
   `if 0 then 1 else 2`. Por que o avaliador **não** precisa mudar? O que
   continua rejeitado depois da mudança?

3. **`&&` estrito × curto-circuito.** Escreva a regra de tipo de `&&` e
   explique a diferença entre as duas semânticas de avaliação. Dê um
   programa em que a escolha muda o resultado.

4. **Jargão.** Explique por que `2 + (1 < 2)` é aceito em `aljabr` v3 e
   rejeitado em `church`. Depois, descreva as duas linguagens **sem usar**
   "forte" nem "fraca", cobrindo: quando verificam, se têm anotações, se há
   conversões implícitas, se são *sound* e se os valores carregam tags. Por
   fim, classifique Python, Java, C, Haskell e TypeScript nas dimensões do
   Bloco 3.2, também sem usar aqueles rótulos.

5. **Conservadorismo.** Dê um programa rejeitado por `church` que
   executaria sem erro, diferente do exemplo `if verdadeiro then 1 else
   2 + verdadeiro`. Explique por que o verificador o rejeita.

6. **Inferência e polimorfismo.** Que tipo o Hindley–Milner daria a
   `fn (x) => x`, a `fn (x) => x + 1` e a `twice`? Por que `church` não
   expressa nenhum dos três? E por que `let id = fn (x) => x in id(id)` é
   bem tipado em HM, enquanto um `fn (f)` cujo corpo usa `f` em dois tipos
   diferentes não é? Por fim, que comportamentos pode ter uma função de
   tipo `∀a. a -> a`?

7. **Soundness.** `1 / 0` é bem tipado e devolve `erro`. Isso contradiz a
   afirmação "programas bem tipados não dão erro"? Explique o que o
   enunciado precisa excluir.

8. **Design.** Acrescente `let x: Num = e in ...` a `church`. Liste todos
   os arquivos e funções que você mudaria. A mudança é local ou global?

9. **Reflexão.** "Tipagem estática garante que o programa faz o que eu
   quero?" Dê um exemplo de programa bem tipado que não faz o que o
   programador pretendia.


## Leituras (opcionais)

- PIERCE, Benjamin C. *Types and Programming Languages*. MIT Press, 2002.
  Caps. 8–9 (tipos simples), 22 (reconstrução de tipos / Hindley–Milner) e
  23 (polimorfismo paramétrico, System F).
- REYNOLDS, John C. *Types, Abstraction and Parametric Polymorphism*.
  IFIP Congress, 1983.
- WADLER, Philip. *Theorems for Free!* FPCA, 1989 (a parametricidade do
  Bloco 3.5).
- CARDELLI, Luca. *Type Systems*. ACM Computing Surveys, 28(1), 1996.
- Documentação de `mypy` e o *TypeScript Handbook* — para as menções a
  tipagem gradual.
