from tipos import Erro, TNum, TBool, TFun, Token, TokenType, Ast

# Assinatura dos operadores (church v1, §4.3): sig(op).
#
#   + - * / ** (binários)  :  (Num, Num) -> Num
#   == <                   :  (Num, Num) -> Bool
#   + - (unários)          :  Num -> Num
#
# Cada entrada é um par (params, ret): `params` é uma tupla com os tipos
# esperados dos operandos (na ordem) e `ret` é o tipo do resultado.
SIG = {
    "+": ((TNum(), TNum()), TNum()),
    "-": ((TNum(), TNum()), TNum()),
    "*": ((TNum(), TNum()), TNum()),
    "/": ((TNum(), TNum()), TNum()),
    "**": ((TNum(), TNum()), TNum()),
    "==": ((TNum(), TNum()), TBool()),
    "<": ((TNum(), TNum()), TBool()),
}

SIG_UN = {
    "+": ((TNum(),), TNum()),
    "-": ((TNum(),), TNum()),
}


def _fmt_tipos(tipos) -> str:
    """Formata uma tupla de tipos para mensagens de erro: '(Num, Bool)'."""
    return "(" + ", ".join(str(t) for t in tipos) + ")"


# `verifica(ast, gamma) -> Tipo | Erro` — a semântica estática de church
# (church v1, §4). Cada regra Γ ⊢ e : τ vira uma cláusula, exatamente como
# cada regra de avaliação ⟨e, ρ⟩ ⇓ v vira uma cláusula do `eval`.
#
# O contexto Γ é IMUTÁVEL: `{**gamma, x: t}` cria um NOVO contexto, como a
# "cópia estendida" do ambiente ρ. A igualdade de tipos é a estrutural
# (§2.3): TNum/TBool/TFun são dataclasses, então `==`/`!=` já faz o serviço.
def verifica(ast: Ast, gamma: dict) -> TNum | TBool | TFun | Erro:
    # (T-Num): n : Num
    if isinstance(ast, int):
        return TNum()

    # (T-Var): Γ(x) = τ. Se x ∉ dom(Γ), não há regra aplicável: variável
    # não declarada é erro de tipo. (Diferente do ambiente ρ, Γ NÃO é lifted.)
    if isinstance(ast, str):
        if ast in gamma:
            return gamma[ast]
        return Erro(f"variável '{ast}' não declarada")

    # AST malformada
    if not isinstance(ast, list):
        return Erro(f"forma de AST inválida '{ast}'")

    # (T-Verd) e (T-Falso): verdadeiro : Bool  e  falso : Bool
    if len(ast) == 2 and ast[0] == "bool":
        return TBool()

    # (T-Let): Γ ⊢ e1 : τ1   Γ[x ↦ τ1] ⊢ e2 : τ2
    if len(ast) == 4 and ast[0] == "let":
        _, x, e1, e2 = ast
        t1 = verifica(e1, gamma)
        if isinstance(t1, Erro):
            return t1
        return verifica(e2, {**gamma, x: t1})

    # (T-If): Γ ⊢ c : Bool   Γ ⊢ e1 : τ   Γ ⊢ e2 : τ
    if len(ast) == 4 and ast[0] == "if":
        _, c, e1, e2 = ast
        tc = verifica(c, gamma)
        if isinstance(tc, Erro):
            return tc
        if tc != TBool():
            return Erro(f"condição de 'if' deve ser Bool, mas é {tc}")
        t1 = verifica(e1, gamma)
        if isinstance(t1, Erro):
            return t1
        t2 = verifica(e2, gamma)
        if isinstance(t2, Erro):
            return t2
        if t1 != t2:
            return Erro(f"ramos de 'if' têm tipos diferentes: {t1} e {t2}")
        return t1

    # (T-LetRec): o tipo de f é DECLARADO pelas anotações; confere que o
    # corpo realmente tem o tipo de retorno prometido. Os parâmetros entram
    # DEPOIS de f, de modo que um parâmetro homônimo esconde f.
    if len(ast) == 5 and ast[0] == "letrec":
        _, f, fn_ast, tipo_ret, body = ast
        params = fn_ast[1]  # [(nome, tipo), ...]
        tipo_f = TFun(tuple(t for _, t in params), tipo_ret)
        gamma1 = {**gamma, f: tipo_f}
        gamma2 = {**gamma1}
        for nome, t in params:
            gamma2[nome] = t
        tcorpo = verifica(fn_ast[2], gamma2)
        if isinstance(tcorpo, Erro):
            return tcorpo
        if tcorpo != tipo_ret:
            return Erro(
                f"tipo de retorno de '{f}' está errado: "
                f"o corpo tem tipo {tcorpo}, mas o declarado é {tipo_ret}"
            )
        return verifica(body, gamma1)

    # (T-Lam): Γ[p1 ↦ τ1, ..., pn ↦ τn] ⊢ e : τ
    if len(ast) == 3 and ast[0] == "fn":
        _, params, corpo = ast
        gamma2 = {**gamma}
        for nome, t in params:
            gamma2[nome] = t
        tcorpo = verifica(corpo, gamma2)
        if isinstance(tcorpo, Erro):
            return tcorpo
        return TFun(tuple(t for _, t in params), tcorpo)

    # (T-App): Γ ⊢ ef : (τ1, ..., τn) -> τ   Γ ⊢ ai : τi (1 ≤ i ≤ n)
    if len(ast) == 3 and ast[0] == "app":
        _, ef, args = ast
        tf = verifica(ef, gamma)
        if isinstance(tf, Erro):
            return tf
        if not isinstance(tf, TFun):
            return Erro(f"tentativa de aplicar um não-função (tipo {tf})")
        if len(args) != len(tf.params):
            return Erro(
                f"erro de aridade: função espera {len(tf.params)} "
                f"argumento(s), mas recebeu {len(args)}"
            )
        for i, (a, esperado) in enumerate(zip(args, tf.params), start=1):
            ta = verifica(a, gamma)
            if isinstance(ta, Erro):
                return ta
            if ta != esperado:
                return Erro(
                    f"argumento {i}: esperado {esperado}, mas recebeu {ta}"
                )
        return tf.ret

    # (T-OpUn): Γ ⊢ e : τ1   sig(op) = τ1 -> τ
    if len(ast) == 2:
        op_token, e = ast[0], ast[1]
        if not isinstance(op_token, Token) or op_token.type not in (TokenType.ADD, TokenType.SUB):
            return Erro(f"operador unário inválido '{op_token}'")
        t = verifica(e, gamma)
        if isinstance(t, Erro):
            return t
        params, ret = SIG_UN[op_token.lexema]
        if (t,) != params:
            return Erro(
                f"operador '{op_token.lexema}' espera {params[0]}, mas recebeu {t}"
            )
        return ret

    # (T-Op): Γ ⊢ e1 : τ1   Γ ⊢ e2 : τ2   sig(op) = (τ1, τ2) -> τ
    if len(ast) == 3:
        op_token, e1, e2 = ast[0], ast[1], ast[2]
        if not isinstance(op_token, Token):
            return Erro(f"operador inválido '{op_token}'")
        t1 = verifica(e1, gamma)
        if isinstance(t1, Erro):
            return t1
        t2 = verifica(e2, gamma)
        if isinstance(t2, Erro):
            return t2
        params, ret = SIG[op_token.lexema]
        if (t1, t2) != params:
            return Erro(
                f"operador '{op_token.lexema}' espera {_fmt_tipos(params)}, "
                f"mas recebeu {_fmt_tipos((t1, t2))}"
            )
        return ret

    # AST com aridade não suportada
    return Erro(f"forma de AST inválida '{ast}'")
