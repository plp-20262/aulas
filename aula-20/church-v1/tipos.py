from enum import Enum, auto
from dataclasses import dataclass
from itertools import chain
from typing import Callable, Optional, Any

type Ast = int | Token | list[Ast]


class TokenType(Enum):
    INTEIRO = auto()
    ADD = auto()
    SUB = auto()
    MULT = auto()
    DIV = auto()
    POW = auto()
    LPAREN = auto()
    RPAREN = auto()
    NOME = auto()
    LET = auto()
    IN = auto()
    EQUAL = auto()
    # aljabr v2 (§1): três novas categorias léxicas para lambdas e
    # aplicações: FN (palavra reservada `fn`), ARROW (`=>`) e COMMA (`,`)
    FN = auto()
    ARROW = auto()
    COMMA = auto()
    # aljabr v3 (§1): quatro novas palavras reservadas (letrec, if, then,
    # else) e dois novos operadores (==, <)
    LETREC = auto()
    IF = auto()
    THEN = auto()
    ELSE = auto()
    EQEQ = auto()
    LT = auto()
    # church v1 (§1): seis novas categorias léxicas — dois literais
    # booleanos (palavras reservadas), dois nomes de tipo e os terminais
    # da anotação (`:` e a seta de tipo `->`)
    VERDADEIRO = auto()
    FALSO = auto()
    TNUM = auto()
    TBOOL = auto()
    COLON = auto()
    TARROW = auto()


@dataclass(frozen=True)
class Token:
    type: TokenType
    lexema: str


@dataclass(frozen=True)
class Erro:
    msg: str


def monadic_error(func):
    def wrapper(tokens, *args, **kwargs):
        if isinstance(tokens, Erro):
            return tokens
        return func(tokens, *args, **kwargs)
    return wrapper


# --- Geradores e Funções Predicado ---

def match_type(*types: TokenType) -> Callable[[Optional[Token]], Optional[Token]]:
    """Retorna uma função que aceita um Token se seu tipo for um dos esperados."""
    def predicate(tok: Optional[Token]) -> Optional[Token]:
        if tok and tok.type in types:
            return tok
        return None
    return predicate


# Predicados para tokens individuais
LPAREN   = match_type(TokenType.LPAREN)
RPAREN   = match_type(TokenType.RPAREN)
INTEIRO  = match_type(TokenType.INTEIRO)
POW      = match_type(TokenType.POW)
NOME     = match_type(TokenType.NOME)
LET      = match_type(TokenType.LET)
IN       = match_type(TokenType.IN)
EQUAL    = match_type(TokenType.EQUAL)
# aljabr v2 (§1): predicados das novas categorias
FN       = match_type(TokenType.FN)
ARROW    = match_type(TokenType.ARROW)
COMMA    = match_type(TokenType.COMMA)

# aljabr v3 (§1): predicados das novas categorias
LETREC   = match_type(TokenType.LETREC)
IF       = match_type(TokenType.IF)
THEN     = match_type(TokenType.THEN)
ELSE     = match_type(TokenType.ELSE)
EQEQ     = match_type(TokenType.EQEQ)
LT       = match_type(TokenType.LT)

# church v1 (§1): predicados das novas categorias
VERDADEIRO = match_type(TokenType.VERDADEIRO)
FALSO      = match_type(TokenType.FALSO)
TNUM       = match_type(TokenType.TNUM)
TBOOL      = match_type(TokenType.TBOOL)
COLON      = match_type(TokenType.COLON)
TARROW     = match_type(TokenType.TARROW)

# Predicados para grupos de operadores
OPERADOR = match_type(
    TokenType.ADD, TokenType.SUB, TokenType.MULT,
    TokenType.DIV, TokenType.POW
)
OPS_ADIT = match_type(TokenType.ADD, TokenType.SUB)
OPS_MULT = match_type(TokenType.MULT, TokenType.DIV)
UNARIO = match_type(TokenType.ADD, TokenType.SUB)


class Stream:
    def __init__(self, tokens: list[Token]):
        self.it = iter(tokens)

    def peek(self) -> Optional[Token]:
        try:
            valor = next(self.it)
        except StopIteration:
            return None
        self.it = chain((valor,), self.it)
        return valor

    def next(self) -> Optional[Token]:
        try:
            valor = next(self.it)
        except StopIteration:
            return None
        return valor

    def __iter__(self):
        return self.it


# --- Tipos (church v1, §2.3): a segunda sintaxe abstrata, a dos tipos ---
#
#   τ ::= Num                         TNum
#       | Bool                        TBool
#       | (τ₁, …, τₙ) -> τ  (n ≥ 0)   TFun([τ₁, …, τₙ], τ)
#
# São dataclasses imutáveis: a igualdade estrutural de tipos (§2.3) é
# exatamente o `==` gerado pelo `@dataclass(frozen=True)`.


@dataclass(frozen=True)
class TNum:
    def __str__(self) -> str:
        return "Num"


@dataclass(frozen=True)
class TBool:
    def __str__(self) -> str:
        return "Bool"


@dataclass(frozen=True)
class TFun:
    params: tuple          # (Tipo, ...) — lista (sempre parentesada) de parâmetros
    ret: "Tipo"            # tipo de retorno

    def __str__(self) -> str:
        return "(" + ", ".join(str(p) for p in self.params) + ") -> " + str(self.ret)


type Tipo = TNum | TBool | TFun
