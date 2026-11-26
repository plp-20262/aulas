let f = fn (x: Num, g: (Num) -> Num) => g(g(x)) in
let x = 10 in
let g = fn (n: Num) => n * 2 in
let twice = fn (f: (Num) -> Num) => fn (n: Num) => f(f(n)) in
twice(g)(15)
