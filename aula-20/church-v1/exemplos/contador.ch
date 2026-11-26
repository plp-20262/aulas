letrec contador =
  fn (v: Num): Num => 
    if v == 0
    then 0 
    else contador(v - 1)
in
contador(100)
