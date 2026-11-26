let id = fn (x: (Num) -> Num) => x in
let multiplicador = fn(fator: Num) => fn (x: Num) => x * fator in

let dobro = multiplicador(2) in
let triplo = id(multiplicador(3)) in


let seis_vezes = fn(x: Num) => dobro(triplo(x)) in
let dezesseis = fn(x: Num) => dobro(dobro(dobro(dobro(x)))) in

dezesseis(2)
