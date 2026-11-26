let true = fn (t: () -> Num, f: () -> Num) => t in
let false = fn (t: () -> Num, f: () -> Num) => f in
let se = fn (cond: (() -> Num, () -> Num) -> () -> Num,
             thunk_then: () -> Num,
             thunk_else: () -> Num) => cond(thunk_then, thunk_else)() in
let a = 0 in
se(true, fn () => 1 + a, fn () => 2 / a)
