# Aspectos de que abri mão na Aula 18 em relação ao plano original

1. a classe como molde: acho que o modelo que apresentei faz mais
   sentido do ponto de vista de PLP; de fato, do ponto de vista da
   atividade de programar, ver "classes como moldes" faz sentido; do
   ponto de vista de Paradigmas de Linguagens de Programação, contudo,
   me parece mais apropriado que o aluno entenda como vários conceitos
   se agregam para formar as ideias que embasam a orientação a objetos;

2. aliasing: embora não tenha retomado e reforçado o conceito de
   aliasing nesta aula, o essencial foi dito: objetos têm identidade;
   além disso, na demo, o aliasing for mostrado explicitamente;

3. `this` (de Java e de JavaScript) e `self` (de Python) merecem uma atenção
   esppecial na retomada da Aula 19; vale a pena demonstrar como
   programas semelantes em Algora, Java e Python têm diferentes
   semânticas no mesmo tema;

4. faltou demonstrar como escrever com OO o tipo composto AST que foi
   demonstrado com tipos algébricos; outro tópico deixado para a
   retomada do assunto na Aula 19;

5. na retomada do assunto na Aula 19, reforçar os aspectos relevantes:
   a modelagem de dados compostos com OO permite agrupar estado,
   operações e identidade;

6. de fato, desisti de apresentar o assunto com uma LP baseada em
   classes; acho que o conceito central mais importante são objetos com
   identidade, estado próprio e, portanto, suporte à mutação; interação
   baseada em mensagens (chamadas de métodos), encapsulamento de dados e
   acesso restrito via métodos (closures). Com isso, o conceito de
   classe como molde perde importância e pode ser percebido como uma
   mera evolução conceitual da função construtora de objetos da natureza
   escolhida (uma forma de promover a função de mera construtora de
   objetos em uma especificação do "molde" dos objetos daquela
   classe; e a promoção da invocação da função construtora em processo
   de instanciação).

7. apesar disso, decidi manter o termo "classe" para explorar a
   familiaridade prévia dos alunos com o assunto; mas, sempre chamando a
   atenção para o fato de que a LP não tem classes; que classe é
   meramente um _design pattern_ que a LP suporta e que é a base para classes
   em LPs OO clássicas;
