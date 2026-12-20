# Brain

## Example

```ts
export type Example = {
  readonly inputs: readonly number[];
  readonly output: number;
};
```

### O que é esse tipo?

**Explicação:** molde de uma ficha de ensino.

**Exemplo prático:**

```text
ficha
├── inputs: [2, 3]   ← entra
└── output: 23       ← resposta certa
```

### Por que o nome é Example?

**Explicação:** `Example` = exemplo, em inglês.

**Exemplo prático:**

```text
Example  →  exemplo de ensino
ficha: Example  →  esta ficha é um exemplo
```

### Uma ficha é parte do cérebro?

**Explicação:** não. A ficha vem de fora.

**Exemplo prático:**

```text
ficha { inputs: [2, 3], output: 23 }
        ↓ entregue para
neurônio { weights: [0, 0], bias: 0 }
```

### Por que você precisa dele?

**Explicação:** o editor confere se a ficha está completa.

**Exemplo prático:**

```text
{ inputs: [2, 3], output: 23 }  ✓
{ inputs: [2, 3] }              ❌ falta output
```

### Esse tipo cria uma ficha?

**Explicação:** não. Ele é só o molde.

**Exemplo prático:**

```text
Example                                   → molde, sem número
const ficha: Example = { inputs: [2, 3], output: 23 }  → ficha de verdade
```

### O que é inputs?

**Explicação:** os números que entram.

**Exemplo prático:**

```text
{ inputs: [2, 3], output: 23 }
           ↑
        entra no neurônio
```

### Por que inputs é uma lista?

**Explicação:** cada número guarda uma parte da informação.

**Exemplo prático:**

```text
inputs: [2, 3]
         ↑  ↑
      parte 1  parte 2
```

### O que é output?

**Explicação:** a resposta certa.

**Exemplo prático:**

```text
{ inputs: [2, 3], output: 23 }
                          ↑
                    resposta certa
```

### O output é o chute do cérebro?

**Explicação:** não. Chute e resposta certa são diferentes.

**Exemplo prático:**

```text
chute do neurônio  = 0
output da ficha    = 23
0 ≠ 23
```

### Por que output é um número só?

**Explicação:** cada ficha tem uma resposta certa só.

**Exemplo prático:**

```text
output: 23    ✓ um número
output: [23]  ❌ lista
```

### Por que inputs e output ficam juntos no mesmo molde?

**Explicação:** separados, não ensinam nada.

**Exemplo prático:**

```text
[2, 3] sozinho        → não ensina
[2, 3] junto do 23    → ensina: entra [2, 3], sai 23
```

### Por que os dois são readonly?

**Explicação:** `readonly` = só leitura. A ficha não muda.

**Exemplo prático:**

```text
ficha.output = 0   ❌ erro
ficha.output       ✓ ler pode, vale 23
```

### Por que readonly aparece duas vezes em inputs?

**Explicação:** são duas proteções diferentes.

**Exemplo prático:**

```text
ficha.inputs = [9, 9]   ❌ trocar a lista inteira
ficha.inputs[0] = 9     ❌ mexer dentro da lista
```

### Você vai usar esse tipo em outro arquivo? Por que está export?

**Explicação:** o `export` deixa outros arquivos pegarem o molde.

**Exemplo prático:**

```text
brain.ts:  export type Example
                ↓
main.ts:   import { type Example } from "./brain.ts"  ✓
```

### Uma ficha só já ensina?

**Explicação:** ensina pouco. Decora um caso só.

**Exemplo prático:**

```text
[2, 3] → 23   ✓ estava na ficha
[4, 1] → 41   ? nunca esteve em ficha
```

## Neuron

```ts
export type Neuron = {
  weights: number[];
  bias: number;
};
```

### O que é esse tipo?

**Explicação:** molde de um neurônio.

**Exemplo prático:**

```text
neurônio
├── weights: [10, 1]   ← pesos
└── bias: 0            ← valor de partida
```

### Por que o nome é Neuron?

**Explicação:** `Neuron` = neurônio, em inglês.

**Exemplo prático:**

```text
Neuron  →  neurônio
neuronio: Neuron  →  isto é um neurônio
```

### Um Neuron é o cérebro inteiro?

**Explicação:** não. É uma peça só.

**Exemplo prático:**

```text
cérebro = [neurônio] [neurônio] [neurônio] ...
           ↑ uma peça
```

### Por que você precisa dele?

**Explicação:** o editor confere se o neurônio está completo.

**Exemplo prático:**

```text
{ weights: [10, 1], bias: 0 }  ✓
{ weights: [10, 1] }           ❌ falta bias
```

### Esse tipo cria um neurônio?

**Explicação:** não. Quem cria é o `createNeuron`.

**Exemplo prático:**

```text
Neuron            → molde, sem peso
createNeuron(2)   → { weights: [0, 0], bias: 0 }
```

### O que é weights?

**Explicação:** pesos. Dizem quanto cada número que entra conta.

**Exemplo prático:**

```text
entrada [2, 3]   pesos [10, 1]
10 × 2 = 20
 1 × 3 =  3
resposta = 20 + 3 = 23

entrada [2, 3]   pesos [10, -1]
10 × 2 = 20
-1 × 3 = -3
resposta = 20 + (-3) = 17
```

### Por que weights é uma lista?

**Explicação:** cada número que entra tem o seu peso, pela posição.

**Exemplo prático:**

```text
posição:    0     1
entrada:   [2,    3]
pesos:     [10,   1]
            ↑     ↑
          2 usa 10   3 usa 1
```

### O que é bias?

**Explicação:** valor de partida.

**Exemplo prático:**

```text
bias = 5   entrada [0, 0]   pesos [10, 1]
resposta = 5 + 10 × 0 + 1 × 0
resposta = 5 + 0 + 0 = 5
```

### Por que bias é um número só e weights é uma lista?

**Explicação:** peso é um para cada entrada. Partida é uma só.

**Exemplo prático:**

```text
entrada [2, 3]  →  pesos [10, 1]  (dois)
neurônio        →  bias 0         (um só)
```

### Por que aqui não tem readonly?

**Explicação:** estes números precisam mudar. Mudar é aprender.

**Exemplo prático:**

```text
neuronio.weights = [10, 1]  ✓ pode mudar
ficha.output = 0            ❌ não pode mudar
```

### Por que weights e bias ficam juntos no mesmo molde?

**Explicação:** juntos, são tudo que o neurônio aprendeu.

**Exemplo prático:**

```text
{ weights: [10, 1], bias: 0 }
  └────── tudo que ele sabe ──────┘
```

### Você vai usar esse tipo em outro arquivo? Por que está export?

**Explicação:** o `export` deixa outros arquivos pegarem o molde.

**Exemplo prático:**

```text
brain.ts:  export type Neuron
                ↓
main.ts:   import { type Neuron } from "./brain.ts"  ✓
```

### O que acontece se a lista de pesos tiver tamanho diferente da lista que entra?

**Explicação:** a conta não fecha e a função avisa o erro.

**Exemplo prático:**

```text
entrada [2, 3, 4]   pesos [10, 1]
         ↑  ↑  ↑
        10  1  ?  ← 4 ficou sem peso
        ❌ erro de tamanho
```

### Qual a diferença entre Example e Neuron?

**Explicação:** a ficha sabe a resposta e não muda. O neurônio não sabe e muda.

## createNeuron

```ts
export function createNeuron(inputCount: number): Neuron {
  const weights: number[] = [];

  for (let index = 0; index < inputCount; index++) {
    weights.push(0);
  }

  return {
    weights,
    bias: 0,
  };
}
```

**Exemplo prático:**

```text
ficha.output = 0            ❌ não muda
neuronio.weights = [10, 1]  ✓ muda
```

### O que essa função faz?

**Explicação:** cria um neurônio novo, pesos zerados.

**Exemplo prático:**

```text
createNeuron(2)
      ↓
{ weights: [0, 0], bias: 0 }
```

### Por que o nome é createNeuron?

**Explicação:** `create` = criar, `Neuron` = neurônio.

**Exemplo prático:**

```text
createNeuron(2)  →  criar neurônio para 2 entradas
```

### Qual a diferença entre o tipo Neuron e esta função?

**Explicação:** o tipo é o molde. A função monta de verdade.

**Exemplo prático:**

```text
Neuron            → molde
createNeuron(2)   → { weights: [0, 0], bias: 0 }
```

### O que é inputCount?

**Explicação:** quantidade de números que vão entrar.

**Exemplo prático:**

```text
createNeuron(3)  →  weights [0, 0, 0]
createNeuron(5)  →  weights [0, 0, 0, 0, 0]
```

### O que é o `: Neuron` depois dos parênteses?

**Explicação:** aviso do que a função devolve.

**Exemplo prático:**

```text
return { weights, bias: 0 }  ✓ segue o molde Neuron
return { weights }           ❌ falta bias
```

### Por que está export?

**Explicação:** o `export` deixa outros arquivos pegarem a função.

**Exemplo prático:**

```text
brain.ts:  export function createNeuron
                ↓
main.ts:   import { createNeuron } from "./brain.ts"  ✓
```

### O que é `const weights: number[] = []`?

**Explicação:** lista de pesos nascendo vazia.

**Exemplo prático:**

```text
weights = []        ← nasce vazia
weights = [0]       ← depois de 1 volta
weights = [0, 0]    ← depois de 2 voltas
```

### Se a lista vai encher, por que é const e não let?

**Explicação:** `const` impede trocar a lista, não impede encher.

**Exemplo prático:**

```text
weights.push(0)    ✓ encher pode → [0]
weights = [0, 0]   ❌ trocar a lista não pode
```

### O que o for faz aqui?

**Explicação:** repete, uma volta para cada entrada.

**Exemplo prático:**

```text
createNeuron(2)
volta 1: []    → [0]
volta 2: [0]   → [0, 0]
```

### O que é index?

**Explicação:** contador das voltas.

**Exemplo prático:**

```text
createNeuron(3)
volta 1: index = 0
volta 2: index = 1
volta 3: index = 2
para
```

### Por que o contador começa em 0 e não em 1?

**Explicação:** posições de lista começam em `0`.

**Exemplo prático:**

```text
começando em 0: index 0, 1     → 2 voltas → [0, 0]  ✓
começando em 1: index 1        → 1 volta  → [0]     ❌
```

### O que quer dizer `index < inputCount`?

**Explicação:** condição para dar mais uma volta.

**Exemplo prático:**

```text
inputCount = 2
0 < 2  verdade  → volta
1 < 2  verdade  → volta
2 < 2  mentira  → para
```

### O que quer dizer `index++`?

**Explicação:** soma um no contador a cada volta.

**Exemplo prático:**

```text
index: 0 → 1 → 2 → para
sem index++: 0 → 0 → 0 → nunca para
```

### O que é `weights.push(0)`?

**Explicação:** `push` acrescenta no fim da lista.

**Exemplo prático:**

```text
[]     push(0)  →  [0]
[0]    push(0)  →  [0, 0]
```

### Por que os pesos começam em zero?

**Explicação:** o neurônio nasce sem saber nada.

**Exemplo prático:**

```text
pesos [0, 0]   entrada [2, 3]
0 × 2 = 0
0 × 3 = 0
resposta = 0
```

### O que o return faz?

**Explicação:** entrega o neurônio pronto.

**Exemplo prático:**

```text
createNeuron(2)  ──return──▶  { weights: [0, 0], bias: 0 }
                                    ↓
                         const neuronio = isso
```

### Por que no return está só `weights`, sem dois pontos?

**Explicação:** jeito curto, nome igual dos dois lados.

**Exemplo prático:**

```text
{ weights, bias: 0 }
{ weights: weights, bias: 0 }
        ↓ os dois são iguais
{ weights: [0, 0], bias: 0 }
```

### Por que `bias: 0`?

**Explicação:** valor de partida nasce neutro.

**Exemplo prático:**

```text
bias = 0   entrada [0, 0]
resposta = 0 + 0 + 0 = 0
```

### O que acontece se inputCount for zero?

**Explicação:** cria neurônio sem peso nenhum.

**Exemplo prático:**

```text
createNeuron(0)
      ↓
{ weights: [], bias: 0 }
```

## predict

```ts
export function predict(neuron: Neuron, inputs: readonly number[]): number {
  if (inputs.length !== neuron.weights.length) {
    throw new Error(
      "A lista de entrada precisa ter o mesmo tamanho da lista de pesos.",
    );
  }

  let prediction = neuron.bias;

  for (let index = 0; index < inputs.length; index++) {
    const weight = neuron.weights[index];
    const input = inputs[index];

    if (weight === undefined || input === undefined) {
      throw new Error("Falta número ou peso nesta posição da lista.");
    }

    prediction += weight * input;
  }

  return prediction;
}
```

### Como ele tenta responder?

**Explicação:** multiplicação e soma, só isso.

**Exemplo prático:**

```text
pesos [0, 0]    entrada [2, 3]
0 × 2 = 0
0 × 3 = 0
resposta = 0

pesos [10, 1]   entrada [2, 3]
10 × 2 = 20
 1 × 3 =  3
resposta = 20 + 3 = 23
```

### Como ele encontra a resposta certa?

**Explicação:** ele não encontra. Ajustando os pesos, chega perto.

**Exemplo prático:**

```text
pesos [0, 0]   → resposta 0    falta 23
pesos [1, 1]   → resposta 5    falta 18
pesos [5, 1]   → resposta 13   falta 10
pesos [10, 1]  → resposta 23   falta 0  ✓
```

### O que essa função faz?

**Explicação:** faz a conta e devolve o total.

**Exemplo prático:**

```text
predict(neuronio, [2, 3])
10 × 2 = 20
 1 × 3 =  3
      ↓
devolve 23
```

### Por que o nome é predict?

**Explicação:** `predict` = prever, em inglês. Sem garantia.

**Exemplo prático:**

```text
predict → prevê 0
resposta certa → 23
previsão ≠ garantia
```

### O que ela recebe?

**Explicação:** o neurônio e a lista que entra.

**Exemplo prático:**

```text
predict( neuronio , [2, 3] )
           ↑          ↑
       neurônio    entrada
```

### O que é o `: number` depois dos parênteses?

**Explicação:** aviso: devolve um número só.

**Exemplo prático:**

```text
return prediction     ✓ número: 23
return [prediction]   ❌ lista: [23]
```

### Por que está export?

**Explicação:** o `export` deixa outros arquivos pegarem a função.

**Exemplo prático:**

```text
brain.ts:  export function predict
                ↓
main.ts:   import { predict } from "./brain.ts"  ✓
```

### Por que inputs é readonly?

**Explicação:** ela só lê os números, não mexe.

**Exemplo prático:**

```text
inputs[0]        ✓ ler pode, vale 2
inputs[0] = 9    ❌ mexer não pode
```

### O que o primeiro if confere?

**Explicação:** se os tamanhos das listas são iguais.

**Exemplo prático:**

```text
pesos [10, 1]     tamanho 2
entrada [2, 3, 4] tamanho 3
2 ≠ 3  →  ❌ erro, conta nem começa
```

### O que quer dizer length?

**Explicação:** quantidade de itens na lista.

**Exemplo prático:**

```text
[2, 3].length     = 2
[2, 3, 4].length  = 3
```

### O que quer dizer !==?

**Explicação:** diferente.

**Exemplo prático:**

```text
2 !== 2  →  false  (iguais)
3 !== 2  →  true   (diferentes)
```

### O que acontece se os tamanhos forem diferentes?

**Explicação:** para e avisa o erro.

**Exemplo prático:**

```text
pesos [10, 1]   entrada [2]
tamanho 2 ≠ tamanho 1
      ↓
❌ aviso no terminal, sem resposta
```

### O que é throw new Error?

**Explicação:** parar tudo e mostrar o aviso.

**Exemplo prático:**

```text
tamanhos diferentes
      ↓ throw
programa para → terminal mostra o aviso
```

### O que é `let prediction = neuron.bias`?

**Explicação:** a soma começa no valor de partida.

**Exemplo prático:**

```text
bias = 5   pesos [10, 1]   entrada [2, 3]
soma começa:        5
5 + 10 × 2 =       25
25 + 1 × 3 =       28
resposta = 28
```

### Por que prediction é let e não const?

**Explicação:** o valor muda durante a conta.

**Exemplo prático:**

```text
prediction: 0 → 20 → 23
            muda, muda  →  let
```

### O que o for faz aqui?

**Explicação:** uma volta para cada número que entra.

**Exemplo prático:**

```text
volta 1: 10 × 2 = 20   soma = 20
volta 2:  1 × 3 =  3   soma = 23
```

### O que é index aqui?

**Explicação:** contador da posição.

**Exemplo prático:**

```text
index = 0  →  pega o 2
index = 1  →  pega o 3
```

### O que é `const weight = neuron.weights[index]`?

**Explicação:** pegar o peso da posição atual.

**Exemplo prático:**

```text
pesos [10, 1]
index = 0  →  weight = 10
index = 1  →  weight = 1
```

### O que é `const input = inputs[index]`?

**Explicação:** pegar o número da posição atual.

**Exemplo prático:**

```text
entrada [2, 3]
index = 0  →  input = 2
index = 1  →  input = 3
```

### Por que guardar weight e input em nomes antes de multiplicar?

**Explicação:** para conferir se os números existem antes.

**Exemplo prático:**

```text
multiplicar direto     → ❌ editor reclama
guardar + conferir     → ✓ editor aceita
```

### O que é undefined?

**Explicação:** posição que não existe. Não tem nada aqui.

**Exemplo prático:**

```text
lista [10, 1]
posição: 0    1    5
valor:   10   1    undefined
                    ↑
               não existe
```

### O que quer dizer ||?

**Explicação:** ou. Basta um lado ser verdade.

**Exemplo prático:**

```text
true  || false  →  true
false || true   →  true
false || false  →  false
```

### Por que conferir isso se os tamanhos já foram conferidos?

**Explicação:** o editor não tem certeza. A conferência prova para ele.

**Exemplo prático:**

```text
sem conferência  → ❌ erro no editor
com conferência  → ✓ erro some
```

### O que é `prediction += weight * input`?

**Explicação:** multiplica e soma no total.

**Exemplo prático:**

```text
prediction = 0
prediction += 10 × 2   →  20
prediction +=  1 × 3   →  23
```

### O que o return faz?

**Explicação:** entrega a resposta pronta.

**Exemplo prático:**

```text
predict(neuronio, [2, 3])  ──return──▶  23
                                          ↓
                               const resposta = 23
```

### Esta função ensina o neurônio?

**Explicação:** não. Só responde, sem mudar nada.

**Exemplo prático:**

```text
pesos antes:  [10, 1]
responde:     23
pesos depois: [10, 1]   ← igual
```

### Esta função sabe a resposta certa?

**Explicação:** não. A resposta certa não entra nela.

**Exemplo prático:**

```text
predict(neuronio, [2, 3])
                   ↑
              sem o 23 aqui
```

### O que acontece se a entrada for uma lista vazia?

**Explicação:** nenhuma volta. Devolve só o valor de partida.

**Exemplo prático:**

```text
bias = 5   entrada []
voltas: nenhuma
resposta = 5
```

## meanSquaredError

```ts
export function meanSquaredError(
  neuron: Neuron,
  examples: readonly Example[],
): number {
  let squaredErrorSum = 0;

  for (const example of examples) {
    const error = predict(neuron, example.inputs) - example.output;
    squaredErrorSum += error ** 2;
  }

  return squaredErrorSum / examples.length;
}
```

### Para que serve essa função, em palavras simples?

**Explicação:** termômetro do erro. Só mede.

**Exemplo prático:**

```text
entrada [2, 3]   pesos [0, 0]
0 × 2 = 0
0 × 3 = 0
resposta = 0

resposta certa = 23
erro = 0 - 23 = -23
(-23)² = 529   ← medida do erro

pesos [10, 1]
resposta = 23
erro = 23 - 23 = 0
0² = 0   ← acertou
```

### Como ela mede?

**Explicação:** resposta menos resposta certa, ficha por ficha.

**Exemplo prático:**

```text
resposta do neurônio: 0
resposta certa:      23
diferença: 0 - 23 = -23
```

### O que essa função faz?

**Explicação:** devolve a medida do erro.

**Exemplo prático:**

```text
pesos [0, 0]   → resposta 0   → erro -23 → (-23)² = 529
pesos [5, 1]   → resposta 13  → erro -10 → (-10)² = 100
pesos [10, 1]  → resposta 23  → erro 0   → 0² = 0
```

### Por que o nome é meanSquaredError?

**Explicação:** `mean` = média, `squared` = ao quadrado, `error` = erro.

**Exemplo prático:**

```text
mean + Squared + Error
média   ao quadrado  erro
```

### O que ela recebe?

**Explicação:** o neurônio e a lista de fichas.

**Exemplo prático:**

```text
meanSquaredError( neuronio , fichas )
                     ↑          ↑
                  neurônio    fichas
```

### Por que ela recebe as fichas e o predict não?

**Explicação:** o `predict` só precisa da pergunta. Ela precisa conferir.

**Exemplo prático:**

```text
predict(neuronio, [2, 3])          ← só pergunta
meanSquaredError(neuronio, fichas) ← pergunta + resposta certa
```

### O que é o `: number` depois dos parênteses?

**Explicação:** aviso: devolve um número só.

**Exemplo prático:**

```text
devolve 529     ✓ um número
devolve [529]   ❌ lista
```

### Por que está export?

**Explicação:** o `export` deixa outros arquivos pegarem a função.

**Exemplo prático:**

```text
brain.ts:  export function meanSquaredError
                ↓
main.ts:   import { meanSquaredError } from "./brain.ts"  ✓
```

### O que quer dizer `readonly Example[]`?

**Explicação:** lista de fichas só de leitura.

**Exemplo prático:**

```text
examples[0]              ✓ ler pode
examples[0] = outraFicha ❌ trocar não pode
```

### O que é `let squaredErrorSum = 0`?

**Explicação:** a soma dos erros começa em `0`.

**Exemplo prático:**

```text
soma = 0
soma = 0 + (-23)²
soma = 0 + 529 = 529
```

### Por que squaredErrorSum é let e não const?

**Explicação:** o valor muda a cada ficha.

**Exemplo prático:**

```text
squaredErrorSum: 0 → 529
                 muda  →  let
```

### O que o for faz aqui?

**Explicação:** uma ficha de cada vez.

**Exemplo prático:**

```text
volta 1: ficha 1 → mede o erro
volta 2: ficha 2 → mede o erro
```

### O que é `const example` dentro do for?

**Explicação:** a ficha da volta atual.

**Exemplo prático:**

```text
example = { inputs: [2, 3], output: 23 }
example.inputs = [2, 3]
example.output = 23
```

### Por que aqui não tem index?

**Explicação:** não precisa da posição, só da ficha.

**Exemplo prático:**

```text
for entrega a ficha direto → example
index aqui → ❌ não existe
```

### O que é `const error = predict(neuron, example.inputs) - example.output`?

**Explicação:** resposta menos resposta certa.

**Exemplo prático:**

```text
predict(...)   = 0
example.output = 23
error = 0 - 23 = -23
```

### Por que o predict é chamado dentro desta função?

**Explicação:** para medir, primeiro precisa da resposta.

**Exemplo prático:**

```text
predict(neuron, [2, 3])  →  0
0 - 23 = -23   ← erro
```

### O que o sinal do erro quer dizer?

**Explicação:** negativo = baixo demais. Positivo = alto demais.

**Exemplo prático:**

```text
resposta:   0 -------- 23 -------- 43
erro:      -23         0          +20
          baixo      certo       alto
```

### O que é `error ** 2`?

**Explicação:** erro multiplicado por ele mesmo.

**Exemplo prático:**

```text
(-23)² = -23 × -23 = 529
  23²  =  23 ×  23 = 529
```

### Por que elevar o erro ao quadrado?

**Explicação:** some o sinal e erro grande pesa muito mais.

**Exemplo prático:**

```text
erro 2   →  2²  = 4
erro 10  →  10² = 100
erro × 5, quadrado × 25
```

### O que é `squaredErrorSum += error ** 2`?

**Explicação:** soma o erro ao quadrado no total.

**Exemplo prático:**

```text
total = 0
total += (-23)²
total = 0 + 529 = 529
```

### O que é `return squaredErrorSum / examples.length`?

**Explicação:** a média: soma dividida pela quantidade de fichas.

**Exemplo prático:**

```text
1 ficha:        529 / 1  = 529
2 fichas iguais: 1058 / 2 = 529
```

### O que quer dizer examples.length?

**Explicação:** quantidade de fichas.

**Exemplo prático:**

```text
[ficha]          length = 1
[ficha, ficha]   length = 2
```

### Por que dividir pela quantidade de fichas?

**Explicação:** sem dividir, mais fichas = soma maior, errando igual.

**Exemplo prático:**

```text
1 ficha:  soma 529    média 529 / 1 = 529
2 fichas: soma 1058   média 1058 / 2 = 529
```

### O que quer dizer o número que ela devolve?

**Explicação:** `0` acertou. Pequeno, perto. Grande, longe.

**Exemplo prático:**

```text
529  → respondeu 0    longe
100  → respondeu 13   mais perto
0    → respondeu 23   ✓ acertou
```

### Esta função corrige os pesos?

**Explicação:** não. Só mede.

**Exemplo prático:**

```text
pesos antes:  [0, 0]
mede:         529
pesos depois: [0, 0]   ← igual, nada corrigido
```

### O que acontece se a lista de fichas estiver vazia?

**Explicação:** devolve `NaN` = não é um número.

**Exemplo prático:**

```text
soma = 0
fichas = 0
0 / 0 = NaN
```
