from tipos import Ast, Erro, monadic_error, Stream, Token
from tipos import INTEIRO, OPS_ADIT, OPS_MULT, POW, LPAREN, RPAREN, TokenType, UNARIO
from tipos import NOME, LET, IN, EQUAL, FN, ARROW, COMMA
from tipos import LETREC, IF, THEN, ELSE, EQEQ, LT
from tipos import VERDADEIRO, FALSO, TNUM, TBOOL, COLON, TARROW
from tipos import TNum, TBool, TFun


@monadic_error
def parser(tokens: list[Token]) -> Ast | Erro:
    stream = Stream(tokens)
    erro = ast = parse_exp(stream)

    if isinstance(erro, Erro):
        return erro

    # se ainda há tokens no stream, é erro
    if stream.peek() is not None:
        return Erro("sintaxe: tokens depois da expressão")

    return ast


@monadic_error
def parse_exp(stream: Stream) -> Ast | Erro:
    """exp ::= let NOME = exp in exp
             | letrec NOME = fn LPAREN [ params ] RPAREN : tipo => exp in exp  (church v1, §2)
             | fn LPAREN [ params ] RPAREN => exp          (v2, §2)
             | if exp then exp else exp                                     (v3, §2)
             | comp                                                            (v3, §2)

    Estágio superior da pirâmide (EBNF):
        exp ::= letrec | if | let | fn | comp

    O estágio seguinte é `comp ::= soma [ ( == | < ) soma ]` (v3, §2),
    cujo corpo aritmético é `soma ::= termo { ( + | - ) termo }`."""
    if LETREC(stream.peek()):
        return parse_letrec(stream)

    if IF(stream.peek()):
        return parse_if(stream)

    if LET(stream.peek()):
        return parse_let(stream)

    # v2 (§4.2): se o próximo token é FN, a alternativa `fn` de exp decide
    # a derivação (a gramática continua LL(1): FN não inicia nenhuma outra
    # produção alcançável daqui)
    if FN(stream.peek()):
        return parse_lambda(stream)

    # Estágio mais próximo da base: comparações (v3) → soma (v3, renomeada
    # do "termo aditivo" usado na v2) → termo (potência/unário)
    return parse_comp(stream)


@monadic_error
def parse_comp(stream: Stream) -> Ast | Erro:
    """comp ::= soma [ ( == | < ) soma ]                (aljabr v3, §2)"""
    soma = parse_soma(stream)
    if isinstance(soma, Erro):
        return soma

    # comp é NÃO-associativo: a segunda soma só é lida se houver operador
    # == ou < — e o loop não existe, então `1 < 2 < 3` cai no erro de
    # "tokens depois da expressão" na camada superior.
    if EQEQ(stream.peek()) or LT(stream.peek()):
        op = stream.next()
        soma2 = parse_soma(stream)
        if isinstance(soma2, Erro):
            return soma2
        return [op, soma, soma2]

    return soma


@monadic_error
def parse_soma(stream: Stream) -> Ast | Erro:
    """soma ::= termo { ( + | - ) termo }            (aljabr v3: renomeação da
                                                    produção aditiva da v2)"""
    termo = parse_termo(stream)
    while OPS_ADIT(stream.peek()):
        op = stream.next()           # lê o Token do operador
        termo2 = parse_termo(stream) # lê um novo termo
        termo = [op, termo, termo2]  # faz folding à esquerda com o Token

    return termo


@monadic_error
def parse_let(stream: Stream) -> Ast | Erro:
    """let ::= let NOME = exp in exp"""
    stream.next()  # consome LET

    var_tok = NOME(stream.peek())
    if not var_tok:
        return Erro("sintaxe: esperava nome após 'let'")
    stream.next()  # consome NOME
    var = var_tok.lexema

    if not EQUAL(stream.peek()):
        return Erro("sintaxe: esperava '=' após nome")
    stream.next()  # consome '='

    e1 = parse_exp(stream)
    if isinstance(e1, Erro):
        return e1

    if not IN(stream.peek()):
        return Erro("sintaxe: esperava 'in' após expressão de vinculação")
    stream.next()  # consome IN

    e2 = parse_exp(stream)
    if isinstance(e2, Erro):
        return e2

    return ["let", var, e1, e2]


@monadic_error
def parse_letrec(stream: Stream) -> Ast | Erro:
    """letrec ::= letrec NOME = fn LPAREN [ params ] RPAREN : tipo => exp in exp
                 (church v1, §2)

    Em relação a aljabr v3, o `fn` do letrec ganha uma anotação de tipo de
    retorno (`: tipo`) entre o `)` e o `=>`. A AST passa a ter 5 elementos:
        ["letrec", var, ["fn", params, corpo_fn], tipo_retorno, corpo]
    """
    stream.next()  # consome LETREC

    var_tok = NOME(stream.peek())
    if not var_tok:
        return Erro("sintaxe: esperava nome após 'letrec'")
    stream.next()  # consome NOME
    var = var_tok.lexema

    if not EQUAL(stream.peek()):
        return Erro("sintaxe: esperava '=' após nome")
    stream.next()  # consome '='

    if not FN(stream.peek()):
        # Casos malformados exigidos pela v3: `letrec x = 5 in x` — o `=`
        # não pode receber literalmente (precisa de um `fn`).
        return Erro("sintaxe: esperava 'fn' após '=' em 'letrec'")
    stream.next()  # consome FN

    params = parse_fn_params(stream)
    if isinstance(params, Erro):
        return params

    # church v1 (§2): anotação de retorno obrigatória no letrec
    if not COLON(stream.peek()):
        return Erro("sintaxe: esperava ':' (tipo de retorno) após parâmetros do 'fn' em 'letrec'")
    stream.next()  # consome ':'

    tipo_ret = parse_tipo(stream)
    if isinstance(tipo_ret, Erro):
        return tipo_ret

    if not ARROW(stream.peek()):
        return Erro("sintaxe: esperava '=>' após tipo de retorno")
    stream.next()  # consome '=>'

    corpo_fn = parse_exp(stream)
    if isinstance(corpo_fn, Erro):
        return corpo_fn

    if not IN(stream.peek()):
        return Erro("sintaxe: esperava 'in' após corpo do 'fn'")
    stream.next()  # consome IN

    body = parse_exp(stream)
    if isinstance(body, Erro):
        return body

    return ["letrec", var, ["fn", params, corpo_fn], tipo_ret, body]


@monadic_error
def parse_if(stream: Stream) -> Ast | Erro:
    """if ::= if exp then exp else exp                  (aljabr v3, §2)

    Ambas as expressões dos ramos são `exp` completas (podem conter `let`,
    `fn` ou comparações), então reutilizamos os níveis inferiores.
    """
    stream.next()  # consome IF

    cond = parse_exp(stream)
    if isinstance(cond, Erro):
        return cond

    if not THEN(stream.peek()):
        return Erro("sintaxe: esperava 'then' após condição de 'if'")
    stream.next()  # consome THEN

    e1 = parse_exp(stream)
    if isinstance(e1, Erro):
        return e1

    if not ELSE(stream.peek()):
        return Erro("sintaxe: esperava 'else' após expressão do 'then'")
    stream.next()  # consome ELSE

    e2 = parse_exp(stream)
    if isinstance(e2, Erro):
        return e2

    return ["if", cond, e1, e2]


@monadic_error
def parse_lambda(stream: Stream) -> Ast | Erro:
    """fn LPAREN [ params ] RPAREN => exp          (alternativa `fn` de exp, §2)

    Em church, `params` é uma lista de pares `(nome, tipo)`: a anotação de
    tipo é obrigatória em cada parâmetro. A AST resultante continua sendo a
    lista COM TAG ["fn", [params], corpo].
    """
    stream.next()  # consome FN

    params = parse_fn_params(stream)
    if isinstance(params, Erro):
        return params

    if not ARROW(stream.peek()):
        return Erro("sintaxe: esperava '=>' após parâmetros")
    stream.next()  # consome '=>'

    corpo = parse_exp(stream)
    if isinstance(corpo, Erro):
        return corpo

    return ["fn", params, corpo]


@monadic_error
def parse_fn_params(stream: Stream) -> list[tuple[str, object]] | Erro:
    """LPAREN [ params ] RPAREN                        (cabeçalho dos parâmetros)

    Consome os parênteses que envolvem a lista de parâmetros (depois de `fn`
    já ter sido consumido pelo chamador) e devolve a lista de `(nome, tipo)`.
    """
    if not LPAREN(stream.peek()):
        return Erro("sintaxe: esperava '(' após 'fn'")
    stream.next()  # consome '('

    params: list[tuple[str, object]] = []
    if not RPAREN(stream.peek()):     # [ params ] vira if
        params = parse_params(stream)
        if isinstance(params, Erro):
            return params

    if not RPAREN(stream.peek()):
        return Erro("sintaxe: esperava ')' após parâmetros")
    stream.next()  # consome ')'

    return params


@monadic_error
def parse_params(stream: Stream) -> list[tuple[str, object]] | Erro:
    """params ::= param { , param }                  (church v1, §2)

    Chamado apenas quando há ao menos um param (o `[ ]` de `[ params ]`
    é decidido pelo chamador, em parse_fn_params).
    """
    primeira = parse_param(stream)
    if isinstance(primeira, Erro):
        return primeira
    params = [primeira]

    while COMMA(stream.peek()):       # { , param } vira while
        stream.next()  # consome ','
        p = parse_param(stream)
        if isinstance(p, Erro):
            return p
        params.append(p)

    return params


@monadic_error
def parse_param(stream: Stream) -> tuple[str, object] | Erro:
    """param ::= NOME : tipo                          (church v1, §2)

    A anotação de tipo é obrigatória: `fn (x) => x` é erro SINTÁTICO.
    """
    tok = NOME(stream.peek())
    if not tok:
        return Erro("sintaxe: esperava nome de parâmetro")
    stream.next()  # consome NOME
    nome = tok.lexema

    if not COLON(stream.peek()):
        return Erro("sintaxe: esperava ':' após nome do parâmetro")
    stream.next()  # consome ':'

    tipo = parse_tipo(stream)
    if isinstance(tipo, Erro):
        return tipo

    return (nome, tipo)


@monadic_error
def parse_tipo(stream: Stream) -> object | Erro:
    """tipo ::= Num | Bool | LPAREN [ tipos ] RPAREN -> tipo   (church v1, §2)

    A seta de tipo (`->`) é associativa à direita: o que vem DEPOIS dela é
    um `tipo` completo. O lado esquerdo é sempre uma lista parentesada de
    tipos (mesmo vazia ou com um único tipo).
    """
    if TNUM(stream.peek()):
        stream.next()
        return TNum()

    if TBOOL(stream.peek()):
        stream.next()
        return TBool()

    if not LPAREN(stream.peek()):
        return Erro("sintaxe: esperava tipo (Num, Bool ou (...) -> ...)")

    stream.next()  # consome '('
    params = []
    if not RPAREN(stream.peek()):     # [ tipos ] vira if
        params = parse_tipos(stream)
        if isinstance(params, Erro):
            return params

    if not RPAREN(stream.peek()):
        return Erro("sintaxe: esperava ')' após lista de tipos")
    stream.next()  # consome ')'

    if not TARROW(stream.peek()):
        return Erro("sintaxe: esperava '->' após ')'")
    stream.next()  # consome '->'

    ret = parse_tipo(stream)          # associatividade à direita
    if isinstance(ret, Erro):
        return ret

    return TFun(tuple(params), ret)


@monadic_error
def parse_tipos(stream: Stream) -> list[object] | Erro:
    """tipos ::= tipo { , tipo }                       (church v1, §2)

    Chamado apenas quando o próximo token inicia um tipo (o `[ ]` de
    `[ tipos ]` é decidido pelo chamador, em parse_tipo).
    """
    primeiro = parse_tipo(stream)
    if isinstance(primeiro, Erro):
        return primeiro
    tipos = [primeiro]

    while COMMA(stream.peek()):       # { , tipo } vira while
        stream.next()  # consome ','
        t = parse_tipo(stream)
        if isinstance(t, Erro):
            return t
        tipos.append(t)

    return tipos


@monadic_error
def parse_args(stream: Stream) -> list[Ast] | Erro:
    """args ::= exp { , exp }                        (§2)

    Chamado apenas quando o próximo token não é RPAREN (o `[ ]` de
    `[ args ]` é decidido pelo chamador, em parse_chamada).
    """
    primeira = parse_exp(stream)
    if isinstance(primeira, Erro):
        return primeira
    args = [primeira]

    while COMMA(stream.peek()):       # { , exp } vira while
        stream.next()  # consome ','
        e = parse_exp(stream)
        if isinstance(e, Erro):
            return e
        args.append(e)

    return args


@monadic_error
def parse_termo(stream: Stream) -> Ast | Erro:
    """termo ::= fator { ( * | / ) fator }"""
    fator = parse_fator(stream)
    while OPS_MULT(stream.peek()):
        op = stream.next()           # lê o Token do operador
        fator2 = parse_fator(stream) # lê um fator
        fator = [op, fator, fator2]  # faz o folding à esquerda com o Token

    return fator


@monadic_error
def parse_unario(stream: Stream) -> Ast | Erro:
    """unario ::= [ + | - ] chamada                  (§2: ALTERADO em v2)"""
    if tok := UNARIO(stream.peek()):
        stream.next()
        chamada = parse_chamada(stream)
        return [tok, chamada]
    return parse_chamada(stream)


@monadic_error
def parse_chamada(stream: Stream) -> Ast | Erro:
    """chamada ::= atomo { LPAREN [ args ] RPAREN }  (§2: NOVO em v2)

    O agrupamento é à esquerda: f(1)(2) = (f(1))(2), porque cada LPAREN
    encontrado reescreve o ast acumulado em ["app", ast, args].
    """
    ast = parse_atomo(stream)
    if isinstance(ast, Erro):
        return ast

    while LPAREN(stream.peek()):      # { ... } vira while
        stream.next()                 # consome '('
        args: list[Ast] = []
        if not RPAREN(stream.peek()): # [ ... ] vira if
            args = parse_args(stream)
            if isinstance(args, Erro):
                return args
        if not RPAREN(stream.peek()):
            return Erro("sintaxe: esperava ')'")
        stream.next()                 # consome ')'
        ast = ["app", ast, args]      # agrupamento à esquerda

    return ast


@monadic_error
def parse_fator(stream: Stream) -> Ast | Erro:
    """fator ::= unario [ ** fator ]"""
    unario = parse_unario(stream)

    if not POW(stream.peek()):
        return unario

    op = stream.next()
    fator = parse_fator(stream)
    return [op, unario, fator]


@monadic_error
def parse_atomo(stream: Stream) -> Ast | Erro:
    """atomo ::= INTEIRO | NOME | verdadeiro | falso | let NOME = exp in exp
               | ( exp )                              (church v1, §2)

    Os literais booleanos são representados como listas com tag:
        verdadeiro  ->  ["bool", True]
        falso       ->  ["bool", False]
    """

    if tok := INTEIRO(stream.peek()):
        stream.next()
        return int(tok.lexema)   # converte o lexema do Token para int

    if tok := NOME(stream.peek()):
        stream.next()
        return tok.lexema   # retorna o nome da variável como string

    # church v1 (§2): literais booleanos
    if VERDADEIRO(stream.peek()):
        stream.next()
        return ["bool", True]

    if FALSO(stream.peek()):
        stream.next()
        return ["bool", False]

    if LET(stream.peek()):
        return parse_let(stream)

    if LPAREN(stream.peek()):
        stream.next()            # consome '('
        exp = parse_exp(stream)  # recorre à função para exp

        if not RPAREN(stream.peek()):
            return Erro("sintaxe: esperava ')'")

        stream.next()            # consome ')'
        return exp

    return Erro(f"sintaxe: token inesperado '{stream.peek().lexema if stream.peek() else 'EOF'}'")
