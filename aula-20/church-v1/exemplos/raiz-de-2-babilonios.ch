let twice = fn (f: (Num) -> Num) => fn (x: Num) => f(f(x)) in
let passo = fn (x: Num) => (x + 2 / x) / 2 in
twice(twice(twice(passo)))(1)
