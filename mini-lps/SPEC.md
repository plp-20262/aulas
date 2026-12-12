# Especificação — Mini app para explorar as linhagens das mini-linguagens

## 1. Objetivo

Especificar uma aplicação **single page** cujo propósito é apresentar, de forma
visual e navegável, um conjunto de mini-linguagens e as relações de derivação
entre elas.

A aplicação deve permitir que uma pessoa:

- veja o conjunto de linguagens e suas relações em um grafo;
- identifique rapidamente a linhagem de precursoras de uma linguagem
  selecionada;
- consulte os conceitos, as unidades e as aulas associadas a cada linguagem;
- navegue para os diretórios ou recursos externos das aulas.

A especificação é **independente de uma implementação concreta**. Ela descreve
comportamentos, dados, restrições e critérios de aceitação que devem ser
preservados em uma nova versão do app, inclusive quando o conjunto de
linguagens, aulas ou relações for alterado.


## 2. Escopo

### 2.1 Incluído

- Aplicação web estática, executada inteiramente no navegador.
- Visualização de um grafo dirigido de linguagens.
- Seleção de nós e painel de detalhes.
- Destaque da linhagem de precursoras.
- Associação entre linguagens, conceitos e aulas.
- Links navegáveis para os recursos externos das aulas.
- Layout responsivo.
- Camada de dados declarativa, separada da apresentação, para facilitar a
  substituição do conjunto de linguagens.

### 2.2 Fora de escopo

- Backend, autenticação, banco de dados ou persistência de estado.
- Edição do grafo ou dos dados pela interface.
- Busca, filtros, ordenação ou paginação.
- Colaboração em tempo real.
- Geração automática de conteúdo.
- Arrasto manual de nós como requisito.
- Botão de reorganização manual do grafo.
- Análise automática de repositórios ou de arquivos de aula.


## 3. Terminologia

| Termo | Definição |
|---|---|
| **Linguagem** | Um nó do grafo. Pode representar uma linguagem, uma versão ou um marco curricular distinto. |
| **Família** | Agrupamento visual de linguagens relacionadas. Não determina, por si só, relações de derivação. |
| **Derivação** | Relação dirigida em que uma linguagem é precursora de outra. |
| **Precursora / ancestral** | Linguagem que alcança a linguagem selecionada seguindo arestas no sentido da derivação. |
| **Linhagem de precursoras** | Conjunto da linguagem selecionada com todos os seus ancestrais transitivos. |
| **Aula** | Recurso curricular externo, identificado por um rótulo e uma URL navegável. |
| **Versão implementada** | Uma implementação concreta de uma linguagem-base, identificada por um rótulo como `v1` ou `v2` e associada às aulas em que foi construída. |
| **Conceito** | Afirmação curta sobre o que uma linguagem introduziu, desenvolveu ou consolidou. |
| **Unidade** | Rótulo curricular ao qual uma linguagem pertence. Uma linguagem pode abranger mais de uma unidade. |


## 4. Modelo de dados

Os dados devem ser definidos em uma camada declarativa, separada da lógica de
apresentação. O formato físico pode variar, mas o modelo conceitual deve conter
as entidades abaixo.

### 4.1 Catálogo de aulas

Cada aula deve possuir:

| Campo | Obrigatório | Descrição |
|---|---|---|
| `id` | Sim | Identificador estável e único, usado nas referências. |
| `label` | Sim | Rótulo legível, como `Aula 01`. |
| `url` | Sim | URL navegável para o diretório ou recurso da aula. |

A URL pode ser:

- completa e individual por aula; ou
- construída a partir de uma **URL base configurável** mais o identificador da
  aula.

Exemplo de URL base:

```text
https://github.com/<organizacao>/<repositorio>/tree/<branch>
```

As URLs das aulas devem apontar para o repositório ou local efetivo do material
do curso. O app não deve depender de um caminho fixo codificado na interface.

### 4.2 Linguagem

Cada linguagem deve possuir:

| Campo | Obrigatório | Descrição |
|---|---|---|
| `id` | Sim | Identificador estável e único. |
| `name` | Sim | Nome exibido no grafo e no painel. |
| `family` | Sim | Identificador de uma família existente. |
| `base` | Não | Identificador da linguagem-base usada para agrupar as versões implementadas. Quando ausente, a própria linguagem é a base. |
| `units` | Sim | Lista de rótulos de unidades cobertas. |
| `description` | Sim | Descrição curta do papel da linguagem na linhagem. |
| `lessons` | Sim | Lista de IDs de aulas cobertas pela linguagem. |
| `concepts` | Sim | Lista de conceitos associados à linguagem. |

Regras:

- Versões ou marcos curriculares distintos devem ser representados como nós
  distintos quando tiverem conceitos, aulas ou posição própria na linhagem.
- Uma linguagem deve pertencer a exatamente uma família.
- A lista `lessons` é a fonte autoritativa para o bloco de aulas cobertas.
- Toda aula referenciada por um conceito deve também aparecer em `lessons` da
  linguagem correspondente.

### 4.2.1 Versões implementadas

As versões implementadas de uma linguagem-base devem ser definidas em uma
camada declarativa, separada da apresentação. Cada versão deve possuir:

| Campo | Obrigatório | Descrição |
|---|---|---|
| `version` | Sim | Rótulo curto e único dentro da linguagem-base, como `v1` ou `v2`. |
| `lessons` | Sim | Lista de IDs das aulas em que a versão foi implementada. |

Regras:

- As versões são agrupadas por linguagem-base.
- Um nó pode representar uma versão específica da base ou um marco que abrange
  mais de uma versão.
- O painel deve listar todas as versões da linguagem-base do nó selecionado,
  inclusive versões que não possuem nó próprio no grafo.
- Toda aula referenciada por uma versão deve existir no catálogo de aulas.

### 4.3 Conceito

Cada conceito deve possuir:

| Campo | Obrigatório | Descrição |
|---|---|---|
| `text` | Sim | Texto curto e independente sobre o conceito. |
| `lessons` | Não | Lista de IDs de aulas em que o conceito é abordado. |

Regras:

- O texto deve ser exibido como conteúdo textual, não como marcação executável.
- Um conceito sem aulas associadas continua válido; nesse caso, nenhum link de
  aula é exibido para ele.
- Os links de aula de um conceito são complementares ao bloco geral de aulas
  cobertas.

### 4.4 Família

Cada família deve possuir:

| Campo | Obrigatório | Descrição |
|---|---|---|
| `id` | Sim | Identificador estável e único. |
| `label` | Sim | Nome legível da família. |
| `color` | Sim | Cor de identificação visual. |

Regras:

- A cor da família deve ser usada nos nós e na legenda.
- A cor não deve ser o único meio de distinguir estados de seleção ou de
  hierarquia.
- Deve haver contraste suficiente entre texto e fundo do nó.

### 4.5 Aresta de derivação

Cada aresta deve possuir:

| Campo | Obrigatório | Descrição |
|---|---|---|
| `from` | Sim | ID da linguagem precursora. |
| `to` | Sim | ID da linguagem derivada. |

A seta aponta da precursora para a derivada.

### 4.6 Exemplo conceitual

O exemplo abaixo é genérico e serve apenas para ilustrar o modelo.

```json
{
  "lessonBaseUrl": "https://github.com/<org>/<repo>/tree/<branch>",
  "lessons": [
    { "id": "aula-01", "label": "Aula 01" },
    { "id": "aula-02", "label": "Aula 02" },
    { "id": "aula-03", "label": "Aula 03" }
  ],
  "families": [
    { "id": "fam-a", "label": "Família A", "color": "#5b8def" },
    { "id": "fam-b", "label": "Família B", "color": "#e09f3e" }
  ],
  "languages": [
    {
      "id": "lang-a",
      "name": "Linguagem A",
      "family": "fam-a",
      "units": ["Unidade 1"],
      "description": "Primeira linguagem da linhagem.",
      "lessons": ["aula-01", "aula-02"],
      "concepts": [
        {
          "text": "Conceito introdutório.",
          "lessons": ["aula-01"]
        }
      ]
    },
    {
      "id": "lang-b",
      "name": "Linguagem B",
      "family": "fam-b",
      "units": ["Unidade 2"],
      "description": "Extensão da linguagem A.",
      "lessons": ["aula-03"],
      "concepts": [
        {
          "text": "Conceito adicionado pela linguagem B.",
          "lessons": ["aula-03"]
        }
      ]
    }
  ],
  "edges": [
    { "from": "lang-a", "to": "lang-b" }
  ]
}
```

### 4.7 Invariantes dos dados

Antes da renderização, devem ser verificadas as seguintes invariantes:

1. Todos os IDs de linguagens são únicos.
2. Todos os IDs de aulas são únicos.
3. Todos os IDs de famílias são únicos.
4. Toda aresta referencia linguagens existentes.
5. Toda linguagem referencia uma família existente.
6. Toda aula referenciada por uma linguagem ou conceito existe no catálogo.
7. O grafo é acíclico.
8. O grafo possui pelo menos uma raiz, isto é, pelo menos uma linguagem sem
   precursoras.
9. Todas as linguagens são alcançáveis a partir de alguma raiz.
10. Toda linguagem possui pelo menos uma aula associada.
11. Toda linguagem possui pelo menos um conceito associado.

Caso alguma invariante seja violada, o app deve apresentar uma mensagem de erro
compreensível, em vez de renderizar um grafo parcial ou inconsistente.


## 5. Estrutura da interface

A interface deve conter três regiões conceituais:

1. **Cabeçalho**
   - título do app;
   - descrição curta do propósito;
   - nenhuma ação obrigatória de reorganização do grafo.

2. **Área do grafo**
   - representação visual das linguagens e das arestas;
   - área disponível para seleção dos nós;
   - indicação textual curta de que o clique em um nó abre seus detalhes.

3. **Painel lateral ou inferior**
   - estado vazio com instruções e legenda;
   - estado de detalhes da linguagem selecionada.

Em telas largas, o grafo e o painel devem coexistir lado a lado. Em telas
estreitas, o painel pode ser posicionado abaixo do grafo ou apresentado como
sobreposição, sem impedir permanentemente a visualização do grafo.


## 6. Comportamento do grafo

### 6.1 Layout

O grafo deve reforçar a leitura temporal e de dependência:

- a posição horizontal representa a profundidade na linhagem;
- a posição vertical serve apenas para distribuir nós do mesmo nível e evitar
  sobreposições;
- **toda linguagem derivada deve ser posicionada estritamente à direita de todas
  as suas precursoras**;
- nós sem precursoras ocupam a coluna inicial;
- a profundidade de um nó é, no caso geral, o maior caminho desde uma raiz até
  ele, garantindo que nenhuma aresta aponte para a esquerda;
- todos os nós de um mesmo nível compartilham a mesma coordenada horizontal, ou
  uma faixa horizontal compatível com essa regra.

O layout deve ser aplicado automaticamente. Não deve ser necessário um botão de
reorganização para corrigir sobreposições ou restaurar a ordem.

Dentro de cada coluna:

- os nós devem ter espaçamento mínimo suficiente para não se sobrepor;
- a ordem vertical pode ser arbitrária, mas deve ser estável para o mesmo
  conjunto de dados;
- arestas não devem cruzar desnecessariamente a ponto de comprometer a leitura;
- se o grafo crescer, deve ser possível ao menos visualizar todos os nós sem
  perda permanente de conteúdo.

### 6.2 Arestas

- Cada aresta é dirigida da precursora para a derivada.
- A direção deve ser indicada por uma seta.
- O significado da seta deve ser explicado na legenda: “a seta aponta de quem
  deriva para a linguagem que deriva”.
- Arestas não devem ser confundidas com relações de família; a família é apenas
  um agrupamento visual.

### 6.3 Estados visuais dos nós

Cada nó pode assumir um dos seguintes estados:

| Estado | Descrição |
|---|---|
| **Padrão** | Nó sem seleção ativa. |
| **Selecionado** | Nó clicado pelo usuário. Deve ter o maior destaque visual. |
| **Precursor** | Nó pertencente à linhagem de precursoras do nó selecionado. |
| **Esmaecido** | Nó fora da linhagem de precursoras. |

Regras:

- Ao selecionar uma linguagem, apenas ela e seus ancestrais transitivos devem
  permanecer em destaque.
- Descendentes e ramos laterais devem ser esmaecidos.
- Os nós esmaecidos devem continuar visíveis o suficiente para preservar a noção
  do grafo completo, mas claramente subordinados ao foco.
- O estado selecionado deve ser distinguível por contorno, espessura, elevação
  ou outro recurso além da cor.

### 6.4 Estados visuais das arestas

| Estado | Descrição |
|---|---|
| **Padrão** | Aresta sem seleção ativa. |
| **Na linhagem** | Aresta cujos dois extremos pertencem à linhagem de precursoras, ou aresta que entra diretamente no nó selecionado. |
| **Entrada direta** | Aresta que entra diretamente no nó selecionado. Deve ter o maior destaque entre as arestas. |
| **Esmaecida** | Aresta fora da linhagem de precursoras. |

Regras:

- Todas as arestas da linhagem de precursoras devem ficar visíveis e destacadas.
- A aresta de entrada direta no nó selecionado **não pode ser esmaecida**.
- Arestas de ramos laterais ou de descendentes devem ser esmaecidas.
- O destaque da aresta de entrada direta deve ser maior que o destaque das
  demais arestas da linhagem.
- A cor e a direção da seta devem permanecer legíveis no estado destacado.

### 6.5 Seleção

- A seleção é exclusiva: no máximo uma linguagem pode estar selecionada.
- Clicar em um nó o seleciona e abre seus detalhes.
- Clicar novamente no mesmo nó não precisa alternar o estado; a seleção pode
  permanecer.
- Clicar em uma área vazia do grafo ou acionar o controle de fechar limpa a
  seleção.
- Limpar a seleção restaura todos os nós e arestas ao estado padrão.
- A seleção não deve alterar as posições dos nós.
- A seleção não deve modificar os dados, a linhagem ou a ordem das colunas.


## 7. Painel de detalhes

### 7.1 Estado vazio

Quando nenhuma linguagem está selecionada, o painel deve exibir:

- uma instrução para selecionar uma linguagem;
- a legenda das famílias;
- a explicação do significado das setas.

### 7.2 Estado com linguagem selecionada

O painel deve exibir, no mínimo:

1. **Nome da linguagem**.
2. **Família**, com a cor correspondente.
3. **Unidade(s)** coberta(s).
4. **Quantidade de aulas** cobertas, como informação resumida.
5. **Descrição** curta da linguagem.
6. **Aulas cobertas**, com um link navegável para cada aula.
7. **Conceitos**, com:
   - o texto do conceito;
   - os links das aulas específicas em que o conceito é abordado, quando houver.
8. **Linhagem de derivação**, mostrando a cadeia de precursoras até a linguagem
   selecionada.
9. **Versões implementadas**, ao final do painel, com o rótulo de cada versão
   da linguagem-base e os links das aulas correspondentes.

Regras:

- O nome da linguagem e a família devem ser visualmente proeminentes.
- Os links de aulas devem ser claramente identificáveis como links.
- O bloco de aulas cobertas deve ser derivado da lista `lessons` da linguagem.
- O bloco de conceitos deve exibir todos os conceitos da linguagem, mesmo os que
  não tenham aulas associadas.
- A linhagem deve destacar a linguagem selecionada e apresentar as precursoras
  em ordem.
- Em um grafo com múltiplos caminhos, a linhagem pode apresentar todos os
  ancestrais em ordem topológica ou indicar claramente um caminho principal.

### 7.3 Controle de fechar

O painel deve oferecer um controle explícito para fechar os detalhes e retornar
ao estado vazio. Esse controle deve ter rótulo acessível, não apenas um símbolo
visual.


## 8. Links de aulas

- Cada aula referenciada deve ter uma URL válida.
- Os links devem abrir o recurso externo em uma nova aba ou contexto, sem
  substituir o app.
- Links externos devem usar as proteções adequadas para não conceder acesso ao
  contexto da aplicação.
- O rótulo visível do link deve permitir identificar a aula, por exemplo `Aula
  01`.
- Links de aula devem ser navegáveis por teclado.
- O mesmo destino pode aparecer no bloco de aulas cobertas e nos conceitos; isso
  é esperado.
- A URL base do repositório de aulas deve ser configurável em um único ponto,
  para facilitar a troca de período, repositório ou branch.


## 9. Comportamentos e estados

### 9.1 Carga inicial

- O app deve carregar sem exigir ação do usuário.
- O grafo deve ser exibido já com o layout inicial aplicado.
- Nenhuma linguagem deve estar selecionada.
- O painel deve exibir o estado vazio e a legenda.
- Erros de dados devem ser comunicados de forma visível.

### 9.2 Interação com o grafo

| Ação | Resultado |
|---|---|
| Clique em um nó | Seleciona a linguagem, destaca sua linhagem e abre os detalhes. |
| Clique em área vazia | Limpa a seleção e retorna ao estado vazio. |
| Clique no controle de fechar | Limpa a seleção e retorna ao estado vazio. |
| Redimensionamento da janela | Reorganiza a interface de forma responsiva, preservando a ordem horizontal das colunas. |

### 9.3 Estados de erro

Se os dados forem inválidos, a aplicação deve:

- não renderizar um grafo incompleto como se estivesse correto;
- informar que há inconsistência nos dados;
- indicar, quando possível, qual invariante foi violada.


## 10. Requisitos não funcionais

### 10.1 Simplicidade e portabilidade

- O app deve poder ser servido como arquivos estáticos.
- Não deve exigir backend para funcionar.
- O grafo e o painel devem funcionar offline; apenas os links externos de aula
  dependem de rede.
- O conjunto de dados deve ser substituível sem reescrever a lógica de
  apresentação.

### 10.2 Desempenho

- A seleção de um nó e a atualização do painel devem ocorrer sem recarregar a
  página.
- O app deve permanecer responsivo para um conjunto de dezenas de linguagens e
  arestas.
- Não deve haver animação ou processamento contínuo desnecessário após o layout
  estabilizar.

### 10.3 Acessibilidade

- Nós selecionáveis devem ser acessíveis por teclado.
- O estado de foco deve ser visível.
- O controle de fechar deve ter nome acessível.
- O contraste de texto e fundo deve ser suficiente.
- A distinção entre estados não deve depender exclusivamente de cor.
- O conteúdo textual deve ser legível por tecnologias assistivas.

### 10.4 Segurança e integridade de conteúdo

- Todo texto vindo dos dados deve ser tratado como texto, não como marcação
  executável.
- Links externos devem ser tratados como não confiáveis.
- O app não deve executar conteúdo arbitrário proveniente dos dados.

### 10.5 Consistência visual

- Cada família deve ter uma cor consistente em todos os nós e na legenda.
- O estado selecionado, o estado de precursora e o estado esmaecido devem ser
  visualmente distintos.
- O layout deve transmitir a direção temporal da esquerda para a direita.
- A interface não deve depender de um tema específico; pode ser clara ou escura,
  desde que mantenha contraste e legibilidade.


## 11. Critérios de aceitação

Uma implementação é considerada aderente a esta especificação quando:

1. Todas as linguagens e arestas válidas do conjunto de dados são exibidas.
2. Nenhuma linguagem aparece à esquerda de uma precursora sua.
3. Ao selecionar uma linguagem, apenas ela e seus ancestrais transitivos
   permanecem destacados.
4. Descendentes e ramos laterais ficam esmaecidos.
5. Todas as arestas da linhagem de precursoras ficam visíveis.
6. A aresta de entrada direta no nó selecionado recebe o maior destaque e nunca
   é esmaecida.
7. O painel exibe nome, família, unidade(s), descrição, aulas cobertas,
   conceitos, linhagem e versões implementadas.
8. Cada aula coberta possui um link navegável e correto.
9. Cada conceito com aulas associadas exibe seus links específicos.
10. Conceitos sem aulas associadas continuam sendo exibidos.
11. Clicar em área vazia ou no controle de fechar limpa a seleção.
12. O estado vazio exibe instruções e legenda.
13. O app continua utilizável em telas estreitas.
14. Dados inválidos geram uma mensagem de erro compreensível.
15. O layout é aplicado automaticamente, sem exigir reorganização manual.
16. O conjunto de linguagens, aulas e arestas pode ser substituído sem alterar a
    lógica de interação e de apresentação.
17. Ao final do painel, cada linguagem exibe as versões implementadas de sua
    linguagem-base, com um link de aula correto para cada versão.


## 12. Roteiro para adaptação a um novo período letivo

Para reutilizar esta especificação em um novo conjunto de linguagens:

1. **Definir o catálogo de aulas**
   - criar um identificador estável para cada aula;
   - definir o rótulo exibido;
   - configurar a URL base do repositório ou as URLs individuais.

2. **Definir as famílias**
   - criar as famílias que agrupam visualmente as linguagens;
   - escolher rótulos e cores com contraste adequado.

3. **Definir as linguagens**
   - criar um nó para cada linguagem, versão ou marco curricular que deva
     aparecer separadamente;
   - preencher nome, família, base, unidades, descrição, aulas e conceitos;
   - associar cada conceito às aulas em que ele é abordado;
   - cadastrar as versões implementadas de cada linguagem-base com as aulas
     correspondentes.

4. **Definir as arestas**
   - registrar as relações de derivação no sentido precursora → derivada;
   - verificar se o grafo é acíclico;
   - garantir que cada nó seja alcançável a partir de uma raiz.

5. **Validar os dados**
   - conferir todos os IDs;
   - conferir todas as referências de aulas, famílias e linguagens-base;
   - conferir a consistência entre `lessons` da linguagem e aulas citadas nos
     conceitos;
   - conferir se toda versão implementada referencia aulas existentes.

6. **Validar a interface**
   - confirmar que toda linguagem derivada está à direita de suas precursoras;
   - selecionar cada nó e conferir o destaque da linhagem;
   - conferir o esmaecimento de descendentes e ramos laterais;
   - conferir o destaque extra da aresta de entrada;
   - abrir todos os links de aulas;
   - conferir a lista de versões implementadas ao final de cada painel;
   - testar o estado vazio, o fechamento do painel e o redimensionamento.

7. **Atualizar os textos de contexto**
   - título, descrição e legenda devem refletir o novo conjunto de linguagens e
     o novo período.


## 13. Resumo das propriedades essenciais

A aplicação deve preservar estas propriedades em qualquer conjunto de dados:

- grafo dirigido e acíclico, com setas da precursora para a derivada;
- layout em colunas por profundidade, com derivadas sempre à direita;
- seleção exclusiva de uma linguagem;
- destaque da linguagem selecionada e de toda a sua linhagem de precursoras;
- esmaecimento de todo o restante;
- destaque máximo para a aresta de entrada direta;
- painel de detalhes com aulas, conceitos e versões implementadas;
- links navegáveis para as aulas, inclusive na lista de versões;
- legenda de famílias e do significado das setas;
- layout automático, sem dependência de reorganização manual;
- dados declarativos e substituíveis;
- comportamento responsivo e acessível;
- integridade e validação dos dados antes da renderização.
