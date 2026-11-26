let twice = fn (f: (Num) -> Num) => fn (x: Num) => f(f(x)) in
let dobro = fn (x: Num) => x * 2 in
twice(dobro)(twice(dobro)(1))
