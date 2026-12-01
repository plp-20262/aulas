---
title: "Tipos Estáticos"
subtitle: "Aula 21 / Unidade 8 (2/3)<br>Semântica estática: julgamento e regras de tipo"
author: "Dalton Serey"
date: "30 de novembro de 2026"
pagetitle: "Aula 21 — Tipos estáticos: semântica estática"
lang: pt-BR
theme: white
center: false
hash: true
controls: false
progress: false
transition: none
margin: 0.03
---

## Onde paramos

Ajustamos o _pipeline_
```text
(fonte) → 
    lexer → 
    parser → 
(AST anotada) → 
    verificador → 
(AST validada) → 
    interpretador → 
(resultado)
```

. . .

Ajustamos a linguagem…

. . .

$$
\frac{}{\langle \texttt{verdadeiro}, \rho \rangle \Downarrow 1} \text{(Verd)}
\qquad
\frac{}{\langle \texttt{falso}, \rho \rangle \Downarrow 0} \text{(Falso)}
$$

::: notes
Na aula passada paramos na promessa do verificador — hoje vamos construir as regras que fazem essa promessa valer. Antes, um acerto de contas rápido. O pipeline ganhou uma etapa nova: o verificador fica entre o parser e o interpretador, opera sobre a AST anotada e só entrega a AST validada para o interpretador. E lembrem o apagamento: as anotações não existem na execução; a única novidade dinâmica são os dois literais, que valem 1 e 0.
:::

## Um novo julgamento {.concept}

$$
\Huge \Gamma \vdash e : \tau
$$

Lê-se: *"sob o contexto $\Gamma$ (_gama_), a expressão `e` tem tipo $\tau$ (_tau_)"*.

. . .

<br>
<br>
<br>

Cada tipo de [*julgamento*]{.red} dá significados diferentes às expressões:

$$
\langle e, \rho \rangle \Downarrow v \qquad \text{(avaliação: que valor?)}
$$

$$
\Gamma \vdash e : \tau \qquad \text{(tipagem: que tipo?)}
$$

::: notes
Até agora, toda semântica que fizemos tinha um formato só: uma expressão avalia para um valor, sob um ambiente — ⟨e, ρ⟩ ⇓ v. Hoje introduzimos um segundo julgamento, que responde a outra pergunta: não “que valor e produz?”, mas “que tipo e tem?”. É o julgamento de tipagem, Γ ⊢ e : τ — leia em voz alta: “sob o contexto Γ, a expressão e tem tipo τ”. Mesma notação de Gentzen, mesma ideia de derivação — só muda o que está sendo calculado.
:::

## O contexto de tipos

| Domínio | Descrição |
|---|---|
| $\mathrm{Type}$ | Universo de tipos:<br>`Num`, `Bool` e `(τ₁, …, τₙ) -> τ` |
| $\Gamma \in \mathrm{Ctx} = \mathrm{Var} \rightharpoonup \mathrm{Type}$ | contexto de tipos: nomes → tipos |

Notação de extensão do contexto de tipos: 
$$
\Gamma[x \mapsto \tau]
$$

Notação de consulta ao contexto de tipos: 
$$
\Gamma(x) = \tau
$$

::: notes
Para calcular tipos, o verificador precisa de dois ingredientes. O primeiro é o domínio dos tipos, Type: `Num`, `Bool` e os tipos de função. O segundo é o contexto Γ, que faz para os tipos o que o ambiente ρ faz para os valores — associa nomes a elementos de Type. A operação Γ[x ↦ τ] cria um contexto novo, igual a Γ, mas com x apontando para τ, escondendo qualquer associação anterior de x. Começamos sempre do contexto vazio.
:::

## Assinaturas dos operadores

| Operador | $\mathrm{sig}(\texttt{op})$ |
|---|---|
| `+` `-` `*` `/` `**` (binários) | $(\mathtt{Num}, \mathtt{Num}) \to \mathtt{Num}$ |
| `==` `<` | $(\mathtt{Num}, \mathtt{Num}) \to \mathtt{Bool}$ |
| `+` `-` (unários) | $\mathtt{Num} \to \mathtt{Num}$ |

::: notes
Antes das regras, um ingrediente que já apareceu na Aula 7, agora em versão estática: o tipo de cada operador, a assinatura. Ela diz, sem executar, o que o lift fazia durante a execução: onde o lift devolveria erro, a assinatura simplesmente não deixa a combinação acontecer. Reparem que == e < só aceitam Num e devolvem Bool — é a decisão A da aula passada, agora em forma de tabela.
:::

## Literais

$$
\frac{}{ {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}n} : {\color{#D81B60}\mathtt{Num}}} \text{(T-Num)}
$$

$$
\frac{}{ {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}\texttt{verdadeiro}} : {\color{#D81B60}\mathtt{Bool}}} \text{(T-Verd)}
$$

$$
\frac{}{ {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}\texttt{falso}} : {\color{#D81B60}\mathtt{Bool}}} \text{(T-Falso)}
$$

```aljabr
42           # Num
verdadeiro   # Bool
falso        # Bool
```

::: notes
Começamos pelos casos base: os literais. Um número tem tipo Num, ponto. Os dois booleanos têm tipo Bool. Reparem que são axiomas — não têm premissa. O tipo é dado de graça, porque o próprio literal já diz qual é o tipo do valor.
:::

## Variável e `let`

$$
\frac{ {\color{#43A047}\Gamma}(x) = {\color{#D81B60}\tau}}{ {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}x} : {\color{#D81B60}\tau}} \text{(T-Var)}
$$

$$
\frac{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}e_1} : {\color{#D81B60}\tau_1} \qquad
  {\color{#43A047}\Gamma[x \mapsto \tau_1]} \vdash {\color{#1E88E5}e_2} : {\color{#D81B60}\tau_2}
}{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}\texttt{let } x = e_1 \texttt{ in } e_2} : {\color{#D81B60}\tau_2}
} \text{(T-Let)}
$$

```aljabr
let x = 2 + 3 in x < 10      # Bool
x + 1                        # erro: x não declarada
```

::: notes
Agora, como um nome ganha tipo. A regra T-Var diz: o tipo de x é o que está no contexto. Se x não está no contexto, não há regra aplicável — e essa ausência é o erro de tipo. O let é o espelho exato do let da avaliação: verificamos e₁, descobrimos τ₁, e verificamos o corpo com o contexto estendido com x ↦ τ₁. Reparem que o let continua não sendo recursivo: e₁ é verificada sem x no contexto.
:::

## Operadores

$$
\frac{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}e_1} : {\color{#D81B60}\tau_1} \qquad
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}e_2} : {\color{#D81B60}\tau_2} \qquad
  \mathrm{sig}(\texttt{op}) = {\color{#D81B60}(\tau_1, \tau_2) \to \tau}
}{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}e_1 \texttt{ op } e_2} : {\color{#D81B60}\tau}
} \text{(T-Op)}
$$

$$
\frac{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}e} : {\color{#D81B60}\tau_1} \qquad
  \mathrm{sig}(\texttt{op}) = {\color{#D81B60}\tau_1 \to \tau}
}{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}\texttt{op } e} : {\color{#D81B60}\tau}
} \text{(T-OpUn)}
$$

```aljabr
1 < 2            # Bool
2 + verdadeiro   # erro de tipo
-verdadeiro      # erro de tipo
```

::: notes
Para operadores, a regra consulta a assinatura: verifica os dois operandos, confere se os tipos casam com o que a assinatura espera, e devolve o retorno da assinatura. Se não casam — como em 2 + verdadeiro — a terceira premissa falha e o programa é rejeitado. Uma única regra cobre todos os operadores binários; a diferença está toda na tabela de assinaturas.
:::

## Que tipo tem `fn (x: Num) => x + 1`?

```aljabr
fn (x: Num) => x + 1
```

::: notes
Até aqui, só o fragmento. Agora a pergunta que motiva as próximas regras: qual é o tipo de uma função? Peguem esse exemplo. A anotação diz que x é Num; o corpo, x + 1, também é Num. Então essa função recebe um Num e devolve um Num. Como escrevemos isso como um tipo — e como derivamos com uma regra?
:::


## (T-Lam)

$$
\frac{
  {\color{#43A047}\Gamma[p_1 \mapsto \tau_1, \ldots, p_n \mapsto \tau_n]} \vdash {\color{#1E88E5}e} : {\color{#D81B60}\tau}
}{
  {\color{#43A047}\Gamma} \vdash 
  {\color{#1E88E5}\texttt{fn}\ (p_1 : \tau_1, \ldots, p_n : \tau_n) \Rightarrow e}
  : 
  {\color{#D81B60}(\tau_1, \ldots, \tau_n) \to \tau}
} \quad \text{(T-Lam)}
$$

```aljabr
fn (x: Num, y: Num) => x + y + 1          # (Num, Num) -> Num
```

::: notes
A regra da abstração responde: para verificar um fn, estendemos o contexto com os parâmetros e seus tipos anotados, e verificamos o corpo. O tipo dos parâmetros vem da anotação; o do retorno é calculado a partir do corpo. Por isso o fn comum não precisa de anotação de retorno — ele é sintetizado. Comparem com a avaliação: lá o corpo não era avaliado na criação do closure; aqui ele é verificado, uma única vez, no momento da criação do lambda.
:::

## (T-App)

$$
\frac{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}e_f} : {\color{#D81B60}(\tau_1, \ldots, \tau_n) \to \tau} \qquad
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}a_i} : {\color{#D81B60}\tau_i} \quad (1 \le i \le n)
}{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}e_f(a_1, \ldots, a_n)} : {\color{#D81B60}\tau}
} \text{(T-App)}
$$

```aljabr
f(1)          # ok
5(3)          # 5 não é função
f(1, 2)       # aridade errada
```

::: notes
A aplicação exige três coisas de uma vez. Primeiro, que e_f tenha tipo de função. Segundo, que o número de argumentos bata com o número de parâmetros. Terceiro, que cada argumento tenha exatamente o tipo do parâmetro correspondente. Se qualquer uma falha, não há derivação. Essas três falhas são as contrapartes estáticas dos três erros dinâmicos que já conhecíamos: aplicar não-função, aridade errada e argumento de tipo errado.
:::

## (T-If)

$$
\frac{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}c} : {\color{#D81B60}\mathtt{Bool}} \qquad
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}e_1} : {\color{#D81B60}\tau} \qquad
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}e_2} : {\color{#D81B60}\tau}
}{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}\texttt{if}\ c\ \texttt{then}\ e_1\ \texttt{else}\ e_2} : {\color{#D81B60}\tau}
} \text{(T-If)}
$$

```aljabr
if verdadeiro then 1 else 2 + verdadeiro       # rejeitado
```

::: notes
O if tem uma regra curiosa: a condição tem que ser Bool, e os dois ramos têm que ter o mesmo tipo, que é o tipo do if. Diferente da avaliação, que só olha um dos caminhos, o verificador olha os dois — porque não sabe qual será escolhido. É por isso que “if verdadeiro then 1 else 2 + verdadeiro” é rejeitado, mesmo que o else nunca execute.
:::

## (T-LetRec)

$$
\frac{
  \begin{matrix}
  {\color{#43A047}\Gamma_1} = {\color{#43A047}\Gamma[f \mapsto (\tau_1, \ldots, \tau_n) \to \tau_r]} \\
  {\color{#43A047}\Gamma_1[p_1 \mapsto \tau_1, \ldots, p_n \mapsto \tau_n]} \vdash {\color{#1E88E5}e_f} : {\color{#D81B60}\tau_r} \\
  {\color{#43A047}\Gamma_1} \vdash {\color{#1E88E5}e_2} : {\color{#D81B60}\tau}
  \end{matrix}
}{
  {\color{#43A047}\Gamma} \vdash {\color{#1E88E5}\texttt{letrec}\ f = \texttt{fn}\ (p_1 \texttt{:} \tau_1, \ldots, p_n \texttt{:} \tau_n)\ \texttt{:}\ \tau_r \Rightarrow e_f\ \texttt{in}\ e_2} \ :\ {\color{#D81B60}\tau}
} \text{(T-LetRec)}
$$

```aljabr
letrec fat = fn (n: Num) : Num =>
  if n == 0 then 1 else n * fat(n - 1)
in
fat(5)
```

::: notes
A recursão é o caso mais delicado. Para verificar o corpo de fat, precisamos do tipo de fat — mas o tipo de fat depende do corpo. A anotação de retorno quebra esse ciclo: declaramos o tipo de fat, colocamos em Γ₁, e só então verificamos o corpo, conferindo se ele realmente tem o retorno prometido. É por isso que o letrec exige a anotação de retorno, e o fn comum não.
:::


## Exemplo de derivação

Considere o programa abaixo.

```aljabr
letrec fat = fn (n: Num) : Num =>
  if n == 0 then 1 else n * fat(n - 1)
in
fat(5)
```

Como as regras vistas nos permitem analisar o programa?

. . .

```text
∅ ⊢ letrec fat = … in fat(5) : Num
```

Por simplicidade, a primeira linha resumirá
o programa inteiro como mostrado acima. Vejamos a derivação passo a passo.

::: notes
Vamos ver as regras funcionando juntas num exemplo concreto, o fatorial. Mostro o programa e pergunto: como as regras vistas nos permitem analisá-lo? A resposta começa assim: o programa inteiro tem tipo Num. A partir da próxima linha, por clareza, a árvore resume o programa com reticências — e a regra que justifica cada linha aparece ao lado dela.
:::

## Derivação: `fat` (1/6)

```text
∅ ⊢ letrec fat = … in fat(5) : Num                      (T-LetRec)
```

::: notes
Começamos pelo topo: o programa inteiro tem tipo Num, pela regra T-LetRec. Fixem os dois contextos acima — Γ₁ é o contexto vazio estendido com fat ↦ (Num) → Num, a anotação de retorno declarando o tipo de fat; e Γ₂ é Γ₁ estendido com o parâmetro n ↦ Num.
:::

. . .

```text
Γ₁ = ∅[fat ↦ (Num) → Num]    Γ₂ = Γ₁[n ↦ Num]
```

## Derivação: `fat` (2/6)

```text
∅ ⊢ letrec fat = … in fat(5) : Num                      (T-LetRec)
├─ Γ₂ ⊢ if n == 0 then 1 else n * fat(n - 1) : Num      (T-If)
└─ Γ₁ ⊢ fat(5) : Num                                    (T-App)
```

```text
Γ₁ = ∅[fat ↦ (Num) → Num]    Γ₂ = Γ₁[n ↦ Num]
```

::: notes
Agora as duas premissas de T-LetRec: a primeira verifica o corpo de fat — um if — em Γ₂; a segunda verifica fat(5) em Γ₁. Reparem que fat já tem tipo em Γ₁, graças à anotação.
:::

## Derivação: `fat` (3/6)

```text
∅ ⊢ letrec fat = … in fat(5) : Num                      (T-LetRec)
├─ Γ₂ ⊢ if n == 0 then 1 else n * fat(n - 1) : Num      (T-If)
│  ├─ Γ₂ ⊢ n == 0 : Bool                                (T-Op)
│  ├─ Γ₂ ⊢ 1 : Num                                      (T-Num)
│  └─ Γ₂ ⊢ n * fat(n - 1) : Num                         (T-Op)
└─ Γ₁ ⊢ fat(5) : Num                                    (T-App)
```

```text
Γ₁ = ∅[fat ↦ (Num) → Num]    Γ₂ = Γ₁[n ↦ Num]
```

::: notes
Abrimos o if, com a regra T-If. A condição n == 0 tem tipo Bool; o ramo then, 1, tem tipo Num; e o ramo else, n * fat(n - 1), também tem tipo Num — condição Bool e os dois ramos com o mesmo tipo.
:::

## Derivação: `fat` (4/6)

```text
∅ ⊢ letrec fat = … in fat(5) : Num                      (T-LetRec)
├─ Γ₂ ⊢ if n == 0 then 1 else n * fat(n - 1) : Num      (T-If)
│  ├─ Γ₂ ⊢ n == 0 : Bool                                (T-Op)
│  ├─ Γ₂ ⊢ 1 : Num                                      (T-Num)
│  └─ Γ₂ ⊢ n * fat(n - 1) : Num                         (T-Op)
│     ├─ Γ₂ ⊢ n : Num                                   (T-Var)
│     └─ Γ₂ ⊢ fat(n - 1) : Num                          (T-App)
└─ Γ₁ ⊢ fat(5) : Num                                    (T-App)
```

```text
Γ₁ = ∅[fat ↦ (Num) → Num]    Γ₂ = Γ₁[n ↦ Num]
```

::: notes
Descemos no ramo else: a multiplicação n * fat(n - 1) tem tipo Num pela regra T-Op. O primeiro operando, n, tem tipo Num; o segundo, fat(n - 1), também.
:::

## Derivação: `fat` (5/6)

```text
∅ ⊢ letrec fat = … in fat(5) : Num                      (T-LetRec)
├─ Γ₂ ⊢ if n == 0 then 1 else n * fat(n - 1) : Num      (T-If)
│  ├─ Γ₂ ⊢ n == 0 : Bool                                (T-Op)
│  ├─ Γ₂ ⊢ 1 : Num                                      (T-Num)
│  └─ Γ₂ ⊢ n * fat(n - 1) : Num                         (T-Op)
│     ├─ Γ₂ ⊢ n : Num                                   (T-Var)
│     └─ Γ₂ ⊢ fat(n - 1) : Num                          (T-App)
│        ├─ Γ₂ ⊢ fat : (Num) → Num                      (T-Var)
│        └─ Γ₂ ⊢ n - 1 : Num                            (T-Op)
└─ Γ₁ ⊢ fat(5) : Num                                    (T-App)
```

```text
Γ₁ = ∅[fat ↦ (Num) → Num]    Γ₂ = Γ₁[n ↦ Num]
```

::: notes
Falta o mais interno: fat(n - 1) tem tipo Num pela regra T-App. fat tem tipo (Num) → Num, e o argumento n - 1 tem tipo Num.
:::

## Derivação: `fat` (6/6)

```text
∅ ⊢ letrec fat = … in fat(5) : Num                      (T-LetRec)
├─ Γ₂ ⊢ if n == 0 then 1 else n * fat(n - 1) : Num      (T-If)
│  ├─ Γ₂ ⊢ n == 0 : Bool                                (T-Op)
│  ├─ Γ₂ ⊢ 1 : Num                                      (T-Num)
│  └─ Γ₂ ⊢ n * fat(n - 1) : Num                         (T-Op)
│     ├─ Γ₂ ⊢ n : Num                                   (T-Var)
│     └─ Γ₂ ⊢ fat(n - 1) : Num                          (T-App)
│        ├─ Γ₂ ⊢ fat : (Num) → Num                      (T-Var)
│        └─ Γ₂ ⊢ n - 1 : Num                            (T-Op)
└─ Γ₁ ⊢ fat(5) : Num                                    (T-App)
   ├─ Γ₁ ⊢ fat : (Num) → Num                            (T-Var)
   └─ Γ₁ ⊢ 5 : Num                                      (T-Num)
```

```text
Γ₁ = ∅[fat ↦ (Num) → Num]    Γ₂ = Γ₁[n ↦ Num]
```

::: notes
Por fim, fat(5) tem tipo Num pela regra T-App: fat tem tipo (Num) → Num e o argumento 5 tem tipo Num. A árvore fecha — e reparem que ela tem exatamente a forma de uma árvore de avaliação, só que cada nó é um tipo, não um valor. É a mesma disciplina, em outro domínio.
:::

## Sem tipo: o combinador `M` (1/3)

```aljabr
fn (x: Num) => x(x)
```

```text
∅ ⊢ fn (x: Num) => x(x) : ?   (T-Lam)
```

```text
Γ₁ = ∅[x ↦ Num]
```

::: notes
O combinador M aplica x a si mesmo — vamos tentar tipá-lo. Pela regra T-Lam, para tipar o fn, verificamos o corpo x(x) num contexto novo. Como o parâmetro x tem a anotação Num, esse contexto é Γ₁ = ∅[x ↦ Num].
:::

## Sem tipo: o combinador `M` (2/3)

```text
∅ ⊢ fn (x: Num) => x(x) : ?   (T-Lam)
└─ Γ₁ ⊢ x(x) : ?              (T-App)
```

```text
Γ₁ = ∅[x ↦ Num]
```

::: notes
O corpo é uma aplicação, x(x). A regra T-App exige que a posição de função — aqui o próprio x — tenha um tipo de função. Vamos verificar x.
:::

## Sem tipo: o combinador `M` (3/3)

```text
∅ ⊢ fn (x: Num) => x(x) : ?  (T-Lam)
└─ Γ₁ ⊢ x(x) : ?             (T-App)
   └─ Γ₁ ⊢ x : Num           (T-Var) ✗ (T-App exige função)
```

```text
Γ₁ = ∅[x ↦ Num]
```

::: notes
É aqui que trava. Pela regra T-Var, Γ₁ dá a x o tipo Num — a anotação. Mas T-App exige tipo de função, e Num não é. A premissa falha, não há derivação. E o ponto é mais forte: qualquer que seja a anotação, x teria que ser, ao mesmo tempo, τ e uma função que recebe τ — um tipo infinito, que a nossa gramática não gera. Nenhuma anotação salva o M.
:::

## O que as regras garantem

- **Determinismo**: no máximo um $\tau$ por $(\Gamma, e)$.
- **Terminação**: uma passada, sempre termina.
- **Segurança de tipos** (*soundness*): programa aprovado não dá erro de tipo.
- **Conservador**: rejeita alguns programas que executariam sem erro.

::: notes
Para fechar a semântica estática, quatro propriedades, sem prova, mas que valem registrar. O sistema é determinístico: no máximo um tipo por expressão e contexto. Ele sempre termina: cada regra fala de subexpressões menores. Ele é seguro: programa aprovado não dá erro de tipo na execução. E é conservador: rejeita alguns programas que rodariam sem erro — o preço de decidir antes de executar.
:::

## Das regras ao verificador {.small style="--code-scale: 0.90"}

```python
def verifica(e, gamma) -> Tipo | Erro:
    match e:
        case Num(_):              # (T-Num)
            return TNum()
        case Bool(_):             # (T-Verd), (T-Falso)
            return TBool()
        case Var(x):              # (T-Var)
            return gamma[x] if x in gamma else Erro(...)
        case Let(x, e1, e2):      # (T-Let)
            t1 = verifica(e1, gamma)
            if isinstance(t1, Erro):
                return t1
            else:
                return verifica(e2, {**gamma, x: t1})
        case BinOp(op, e1, e2):                     # (T-Op)
            ...
        # (T-OpUn), (T-Lam), (T-App), (T-If) e (T-LetRec): análogas
```

::: notes
Da especificação à implementação é um passo curto: cada regra vira uma cláusula do verificador, como cada regra de avaliação virava uma cláusula do eval. O contexto é imutável — estendemos criando um dicionário novo. A igualdade de tipos é estrutural. E o verificador para no primeiro erro. O main passa a ser lexer, parser, verificador e, só se aprovado, interpretador.
:::

## Tabela: coluna "Tipos"

| Linguagem | Tipos |
|---|---|
| `aljabr` v3 | dinâmicos |
| `church` | **estáticos**; anotações nos parâmetros; `Bool` distinto de `Num`; apagados |

::: notes
Para encerrar, atualizamos a tabela de síntese. A coluna “tipos” do aljabr v3 era “dinâmicos”; a de church agora é “estáticos”, com anotações obrigatórias, Bool distinto de Num e apagamento. Na próxima aula, discutimos o que isso significa no mundo das linguagens reais — estática versus dinâmica, forte versus fraca.
:::

