import sys
from dataclasses import dataclass
from tipos import Ast, Erro, monadic_error, Token, TokenType
from lexer import tokenizador
from parser import parser
from verifica import verifica

# tabela de operações da linguagem
# church v1: o operador de entrada `?` (aljabr v1) não faz parte do léxico.
OPERACAO = {
    "+": lambda a, b: a + b,
    "*": lambda a, b: a * b,
    "-": lambda a, b: a - b,
    "/": lambda a, b: a / b,
    "**": lambda a, b: a ** b,
    "u+": lambda a: a,
    "u-": lambda a: -a,
    # aljabr v3 (§2): operadores de comparação — mesma família do (Op)
    # binário: lift f↑ cobre closures (retorna erro) e propagação de erro
    "==": lambda a, b: int(a == b),
    "<": lambda a, b: int(a < b),
}


# Implementa f_op↑: a definição da §3 —
#   f↑(v1, ..., vn) = erro     se algum v_i = erro        (propagação monádica)
#                      f(...)   se todos ∈ ℝ e f definida
#                      erro     caso contrário (ex.: div por zero, e em v2
#                               também operações sobre closures)
def lifted(op):
    def wrapper(*args):
        for a in args:
            if isinstance(a, Erro):
                return a
        # "caso contrário" do lift (§3): f↑ só está definida sobre ℝ.
        # Com Val incluindo closures, isto cobre `q + 1`, `-q` etc. — sem
        # nenhuma regra nova de avaliação.
        for a in args:
            if not isinstance(a, (int, float)):
                return Erro("RUNTIME: operação sobre valor não numérico")
        try:
            return op(*args)
        except ZeroDivisionError:
            return Erro("RUNTIME: divisão por zero")
        except Exception:
            return Erro("RUNTIME: erro na operação")
    return wrapper


# Define o tipo de ambiente `ρ: Var ⇀ Val`.
type Environment = dict[str, "Val"]


# aljabr v2 (§3): domínio dos valores
#   Val = ℝ ∪ Clo ∪ {erro}
# com Clo = Var* × Exp × Env — closures são triplas (parâmetros, corpo,
# ambiente de criação), na notação clo((p1, ..., pn), e, ρ).
# Uma dataclass imutável com três campos serve bem (§4.3).
@dataclass(frozen=True)
class Closure:
    params: tuple[str, ...]   # (p1, ..., pn) — só os NOMES (anotações apagadas)
    corpo: Ast                # e — o corpo, que NÃO é avaliado na criação
    env: "Environment"        # ρ0 — ambiente de criação, "congelado" pela cópia


# aljabr v2 (§3): Val = ℝ ∪ Clo ∪ {erro}
# church v1 (§3): por apagamento de tipos, `Bool` NÃO existe na execução:
# `verdadeiro` vale 1 e `falso` vale 0 — não há valor booleano em Val.
type Val = int | float | Erro | Closure


@monadic_error
def eval(ast: Ast, env: Environment) -> Val:
    # Regra (Num): ⟨n, ρ⟩ ⇓ n
    if isinstance(ast, int):
        return ast

    # Regra (Var): ρ(x)=v ⇒ ⟨x,ρ⟩⇓v; com ambiente lifted, ρ(x)=erro para
    # x∉dom(ρ) — o que também faz (Var) devolver closures quando ρ(x) é um.
    if isinstance(ast, str):
        if ast in env:
            return env[ast]
        return Erro(f"RUNTIME: variável '{ast}' não vinculada")

    # AST malformada: nó não é lista (verifica aridade inválida)
    if not isinstance(ast, list):
        return Erro(f"RUNTIME: forma de AST inválida '{ast}'")

    # Regra (Let): ⟨let x=e1 in e2, ρ⟩ ⇓ v2, onde ⟨e1,ρ⟩⇓v1 e ⟨e2,ρ[x↦v1]⟩⇓v2
    # {**env, var: v1} cria novo dicionário (ρ[x↦v1] é nova função, não muta ρ)
    if len(ast) == 4 and ast[0] == "let":
        _, var, e1, e2 = ast
        v1 = eval(e1, env)
        if isinstance(v1, Erro):
            return v1
        new_env = {**env, var: v1}
        return eval(e2, new_env)

    # Regra (LetRec) (church v1, §3): ⟨letrec f = fn (p1:t1,...,pn:tn) : τ_r ⇒ e_f in e2, ρ⟩ ⇓ v2
    # O tipo de retorno (5º elemento) é APAGADO. A primeira premissa é uma
    # EQUAÇÃO: `novo_env[var] = Closure(...)` registra o vínculo num
    # dicionário que o próprio closure "enxerga".
    if len(ast) == 5 and ast[0] == "letrec":
        _, var, fn_ast, _tipo_ret, body = ast
        params = tuple(nome for nome, _ in fn_ast[1])  # apaga as anotações
        novo_env: Environment = dict(env)
        novo_env[var] = Closure(params, fn_ast[2], novo_env)
        # a segunda premissa é avaliada no ρ1 recém-construído
        return eval(body, novo_env)

    # Regra (If) (v3, §2): ⟨if c then e1 else e2, ρ⟩ ⇓ v
    # (IfVerd)   ⟨c,ρ⟩⇓n, n ∈ ℝ, n ≠ 0  ⇒  ⟨e1,ρ⟩⇓v
    # (IfFalso)  ⟨c,ρ⟩⇓n, n = 0         ⇒  ⟨e2,ρ⟩⇓v
    # (IfCond)   ⟨c,ρ⟩⇓clo             ⇒  erro (condição não é valor)
    if len(ast) == 4 and ast[0] == "if":
        cond = eval(ast[1], env)
        if isinstance(cond, Erro):
            return cond  # propagação monádica (convenção §3)
        if isinstance(cond, Closure):
            return Erro("RUNTIME: condição de 'if' é uma função")
        if cond != 0:  # (IfVerd): n ≠ 0
            return eval(ast[2], env)
        return eval(ast[3], env)  # (IfFalso): n = 0

    # --- church v1 (§3): literais booleanos (apagamento de tipos) ---
    # (Verd): ⟨verdadeiro, ρ⟩ ⇓ 1     (Falso): ⟨falso, ρ⟩ ⇓ 0
    if len(ast) == 2 and ast[0] == "bool":
        return 1 if ast[1] else 0

    # --- aljabr v2 (§3): regras novas de funções ---
    # Os nós novos têm TAG de string em ast[0] ("fn" e "app"), enquanto os
    # operadores binários/unários têm um Token nessa posição — é por isso
    # que as tags são checadas ANTES dos ramos que decidem por aridade.

    # Regra (Lam): ⟨fn (p1:t1,...,pn:tn) ⇒ e, ρ⟩ ⇓ clo((p1,...,pn), e, ρ)
    # Sem premissas: o corpo NÃO é avaliado; as anotações de tipo são
    # descartadas — o closure guarda apenas os NOMES dos parâmetros.
    if len(ast) == 3 and ast[0] == "fn":
        _, params, corpo = ast
        return Closure(tuple(nome for nome, _ in params), corpo, dict(env))

    # Regras de aplicação. A convenção de propagação de erro da §3 vale
    # aqui: erros são ESTRICTOS (erro não pode ser passado como argumento).
    if len(ast) == 3 and ast[0] == "app":
        _, e_f, args = ast

        # Premissa 1: ⟨e_f, ρ⟩ ⇓ v_f  (ρ é o ambiente DE CHAMADA)
        v_f = eval(e_f, env)
        if isinstance(v_f, Erro):
            return v_f  # propagação: a regra (App) não se aplica

        # Regra (AppNaoFuncao): v_f ∉ Clo ⇒ erro
        if not isinstance(v_f, Closure):
            return Erro("RUNTIME: aplicação de não-função")

        # Regra (AppAridade): m ≠ n ⇒ erro. ESCOLHA DE PROJETO (§3): a
        # aridade é verificada ANTES de avaliar os argumentos — por isso
        # as três regras de aplicação são mutuamente exclusivas.
        if len(args) != len(v_f.params):
            return Erro(
                f"RUNTIME: aridade incorreta: esperava {len(v_f.params)} "
                f"argumento(s), recebeu {len(args)}"
            )

        # Premissas 2: ⟨a_i, ρ⟩ ⇓ v_i (argumentos no ambiente de chamada)
        vals: list[Val] = []
        for a in args:
            v = eval(a, env)
            if isinstance(v, Erro):
                return v  # convenção: o erro interrompe a aplicação
            vals.append(v)

        # Premissa 3: ρ0[p1↦v1, ..., pn↦vn] — NOVO dicionário a partir do
        # ambiente do CLOSURE (escopo léxico!). A notação da §3 é extensão
        # sucessiva: em nomes repetidos, o último vínculo vence.
        novo_env: Environment = {**v_f.env, **dict(zip(v_f.params, vals))}

        # Premissa 4: ⟨e_b, ρ0[...]⟩ ⇓ v — o valor da aplicação é o do corpo
        return eval(v_f.corpo, novo_env)

    # Operador unário: aplica (OpUn) com f_op↑, ver "Operações Aritméticas"
    if len(ast) == 2:
        op_token, expr = ast[0], ast[1]
        if not isinstance(op_token, Token) or op_token.type not in (TokenType.ADD, TokenType.SUB):
            return Erro(f"RUNTIME: operador unário inválido '{op_token}'")
        v = eval(expr, env)
        if isinstance(v, Erro):
            return v
        operador = "u+" if op_token.type == TokenType.ADD else "u-"
        return lifted(OPERACAO[operador])(v)

    # Regra (Op) binário: ⟨e1 Op e2, ρ⟩ ⇓ v,
    # onde ⟨e1,ρ⟩⇓v1, ⟨e2,ρ⟩⇓v2, f_Op↑(v1,v2) = v
    if len(ast) == 3:
        op_token, e1, e2 = ast[0], ast[1], ast[2]
        if not isinstance(op_token, Token):
            return Erro(f"RUNTIME: operador inválido '{op_token}'")
        v1 = eval(e1, env)
        if isinstance(v1, Erro):
            return v1
        v2 = eval(e2, env)
        if isinstance(v2, Erro):
            return v2
        operador = op_token.lexema
        if operador not in OPERACAO:
            return Erro(f"RUNTIME: operador desconhecido '{operador}'")
        return lifted(OPERACAO[operador])(v1, v2)

    # AST com aridade não suportada (1, 2, 3 elementos já tratados; >3 ou 0 é erro)
    return Erro(f"RUNTIME: forma de AST inválida '{ast}'")


def formatar_valor(v: Val) -> str:
    """Formata um valor para exibição legível no terminal.

    Closures são impressos como `<funcao>` (em vez do repr da dataclass, que
    vazaria o corpo e o ambiente). Erros e números são impressos normalmente.
    """
    if isinstance(v, Closure):
        return "<funcao>"
    return str(v)


def main():
    if len(sys.argv) > 1:
        programa = open(sys.argv[1]).read()
    else:
        programa = sys.stdin.read()

    # church v1 (§0): o pipeline ganha uma etapa — lexer → parser →
    # verificador → (se aprovado) interpretador.
    tokens = tokenizador(programa)
    if isinstance(tokens, Erro):
        print(f"{programa}")
        print(f"-->  {tokens.msg}")
        return

    ast = parser(tokens)
    if isinstance(ast, Erro):
        print(f"{programa}")
        print(f"-->  {ast.msg}")
        return

    tipo = verifica(ast, {})
    if isinstance(tipo, Erro):
        print(f"{programa}")
        print(f"-->  {tipo.msg}")
        return

    # O ambiente ρ inicia vazio para church
    env: Environment = {}
    significado = eval(ast, env)

    print(f"{programa}")
    if isinstance(significado, Erro):
        # erros de execução (ex.: 1 / 0) — o tipo já foi calculado pelo verificador
        print(f"-->  {significado.msg}")
    else:
        # church v1 (§3.3): imprime valor E tipo (o apagamento esconderia o Bool)
        print(f"-->  {formatar_valor(significado)} : {tipo}")


if __name__ == "__main__":
    main()
