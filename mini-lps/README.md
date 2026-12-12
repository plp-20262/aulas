# Mini-LPs — grafo de derivação das mini-linguagens

Aplicação de página única que apresenta, de forma visual e navegável, as
mini-linguagens construídas na disciplina de **Paradigmas de Linguagens de
Programação** (Computação@UFCG, período 2026.2) e as relações de derivação entre
elas.

> Disponível em: https://plp-20262.github.io/aulas/mini-lps/

O app é estático: não usa framework, build ou dependências externas. Toda a
visualização roda no navegador a partir de `index.html`, `style.css` e `app.js`.

## O que o app mostra

O grafo é dirigido e acíclico. Cada nó representa uma mini-linguagem (ou um
marco curricular dela, como `aljabr v3` e `aljabr v4`) e cada seta aponta da
linguagem precursora para a linguagem derivada.

A posição horizontal representa a profundidade na linhagem: linguagens derivadas
ficam sempre à direita de suas precursoras, e cada nível ocupa uma coluna
própria. A distribuição vertical apenas separa os nós de um mesmo nível.

```text
rpn ──▶ mlisp ──▶ calc ──▶ aljabr v3 ──┬──▶ aljabr v4
                                       ├──▶ algora ──▶ minitalk
                                       └──▶ church
```

A linguagem `aljabr v3` é o ponto de ramificação do curso: dela saem o ramo de
dados (`aljabr v4`), o ramo imperativo (`algora`, que origina `minitalk`) e o
ramo de tipos estáticos (`church`).

## Como executar

Abra o arquivo `index.html` diretamente no navegador. Não há instalação nem
etapa de compilação.

Se preferir servir por HTTP:

```sh
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.

A visualização do grafo funciona sem rede. Os links das aulas apontam para o
repositório do curso no GitHub e só dependem de conexão quando são abertos.

## Como navegar

| Ação | Resultado |
|---|---|
| Clique em um nó | Seleciona a linguagem, destaca sua linhagem de precursoras e abre o painel de detalhes. |
| Clique em uma área vazia do grafo | Limpa a seleção e volta ao estado inicial. |
| Clique em `×` no painel | Limpa a seleção e volta ao estado inicial. |
| Arraste um nó | Reposiciona o nó temporariamente; ao soltar, o grafo se reacomoda preservando as colunas por profundidade. |
| Redimensione a janela | O layout se adapta; em telas estreitas, o painel passa para baixo do grafo. |

Ao selecionar uma linguagem:

- apenas ela e seus ancestrais transitivos permanecem em destaque;
- descendentes e ramos laterais ficam esmaecidos, mas continuam visíveis;
- as arestas da linhagem ficam destacadas;
- a aresta que entra diretamente no nó selecionado recebe o maior destaque.

O painel exibe nome, família, unidade(s), quantidade de aulas, descrição, aulas
cobertas com links, conceitos com os links das aulas em que aparecem e a cadeia
de derivação até a linguagem selecionada. No estado vazio, o painel traz
instruções, a legenda das famílias e a explicação do sentido das setas.

## Mini-linguagens cobertas

| Linguagem | Família | Unidade | Aulas | Papel na linhagem |
|---|---|---|---|---|
| `rpn` | rpn — notação pós-fixada | Unidade 1 | 01, 02 | Primeiro interpretador do curso: notação polonesa reversa, pipeline léxico → sintático → semântico e semântica operacional de pequeno passo. |
| `mlisp` | mlisp — expressões-S | Unidade 2 | 03, 04, 05 | Expressões-S em que a sintaxe concreta é a própria AST; formalização do léxico e da sintaxe com REGEX, BNF e EBNF. |
| `calc` | calc — notação infixa | Unidades 2–3 | 05, 06, 07, 08 | Notação infixa com precedência e associatividade; transformações de gramática e semântica operacional big-step. |
| `aljabr v3` | aljabr — funcional | Unidades 3–4 | 08, 09, 11, 12, 14, 15 | Variáveis e ambientes, closures, recursão, funções de primeira classe e núcleo funcional puro. |
| `aljabr v4` | aljabr — funcional | Unidade 7 | 17, 19 | Extensão funcional com tipos algébricos de dados — produto, soma e recursão — e casamento de padrões com `match`. |
| `algora` | algora — imperativa | Unidades 5–6 | 15, 16, 17 | Ramo imperativo de `aljabr`: ambiente e store separados, mutação com `var` e `:=`, blocos, `def` e `while`. |
| `minitalk` | minitalk — orientada a objetos | Unidade 7 | 18, 19 | Objetos como records + closures + estado mutável, sem `class`, `new` ou `this`; encapsulamento, herança e despacho dinâmico. |
| `church` | church — tipos estáticos | Unidade 8 | 20, 21, 22 | Verificação estática de tipos com julgamento `Γ ⊢ e : τ`, anotações obrigatórias e apagamento de tipos antes da execução. |

As cores identificam as famílias no grafo e na legenda:

| Família | Cor |
|---|---|
| rpn | `#f25c54` |
| mlisp | `#a06cd5` |
| calc | `#4dabf7` |
| aljabr | `#2dd4bf` |
| algora | `#ff9f1c` |
| minitalk | `#22c55e` |
| church | `#f472b6` |

A cor é apenas um agrupamento visual; as relações de derivação são dadas
exclusivamente pelas setas.

## Estrutura do projeto

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Estrutura da página: cabeçalho, área do grafo em SVG e painel lateral. |
| `style.css` | Tema escuro, layout responsivo, painel, nós e arestas, estados de seleção e esmaecimento. |
| `app.js` | Dados das linguagens, famílias, aulas e arestas; layout em camadas, renderização do SVG, seleção, arrasto, painel e legenda. |
| `SPEC.md` | Especificação independente de implementação, voltada à reutilização do app em novos períodos letivos. |

Os dados ficam declarados no início de `app.js`:

- `FAMILIAS` — rótulos e cores das famílias;
- `URL_BASE_AULAS` — URL base do repositório de aulas;
- `LINGUAGENS` — nome, família, unidade, aulas, descrição e conceitos de cada nó;
- `ARESTAS` — pares `de` → `para` que definem as derivações.

Os links de cada aula são montados como `URL_BASE_AULAS/<id-da-aula>`. Para
apontar o app para outro repositório ou branch, basta alterar essa constante.

## Relação com a SPEC.md

Este README descreve o app e o conjunto de linguagens do período 2026.2. A
`SPEC.md` descreve o modelo de dados, as invariantes, os comportamentos e os
critérios de aceitação que devem ser preservados em uma futura reimplementação
ou adaptação para outro período letivo.

A implementação atual prioriza a visualização deste conjunto de dados. Ela não
executa a validação automática das invariantes descritas na `SPEC.md` e a
seleção dos nós é feita por ponteiro, sem navegação por teclado. Ao substituir
os dados, confira as referências entre linguagens, famílias e aulas ou adapte o
código para validá-las antes da renderização.
