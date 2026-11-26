let dobro = fn(x: Num) => x * 2 in
let inc = fn(x: Num) => x + 1 in

inc(inc(dobro(2)))
