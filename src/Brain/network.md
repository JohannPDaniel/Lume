# Network (Vários neurônios juntos)

Antes de olhar o código, entenda as **6 peças** que formam este arquivo:

1. **`import`**: Pega o neurônio pronto do `brain.ts`.
2. **`Network`**: O molde da rede (a lista de neurônios).
3. **`NetworkExample`**: O molde da ficha da rede (várias respostas certas).
4. **`createNetwork`**: Fabrica a rede, repetindo o `createNeuron`.
5. **`predictNetwork`**: Faz a rede responder, um número de cada neurônio.
6. **`trainNetwork`**: Faz a rede aprender, um neurônio de cada vez.

---

### O que o `import` do `network.ts` faz?

```ts
import {
  createNeuron,
  predict,
  train,
  type Example,
  type Neuron,
} from "./brain.ts";
```

**Explicação:** Pega cinco coisas de dentro do `brain.ts`, que está na mesma pasta: três funções prontas (`createNeuron`, `predict` e `train`) e dois moldes (`Example` e `Neuron`). O `type` na frente dos moldes avisa que aquilo é só molde, não é valor.

**Exemplo prático:**

```text
brain.ts
├── createNeuron  ──▶  monta um neurônio
├── predict       ──▶  faz um neurônio responder
├── train         ──▶  faz um neurônio aprender
├── Example       ──▶  molde da ficha de um neurônio
└── Neuron        ──▶  molde do neurônio
         ↓ import
network.ts usa os cinco
```

### O que é o tipo `Network` e o que são os `neurons` do `Network`?

```ts
export type Network = {
  neurons: Neuron[];
};
```

**Explicação:** `Network` significa "rede". É o molde que guarda uma lista de neurônios (`neurons`), onde cada item é um neurônio completo com pesos e valor de partida próprios. Ele não cria a rede, só define o formato dela.

**Exemplo prático:**

```text
Network
└── neurons:
    ├── [0] { weights: [0, 0], bias: 0 }
    ├── [1] { weights: [0, 0], bias: 0 }
    └── [2] { weights: [0, 0], bias: 0 }
```

### Por que os `neurons` do `Network` não são `readonly`?

**Explicação:** Porque a rede muda: os pesos de cada neurônio vão ser corrigidos no treino, igual ao neurônio sozinho.

**Exemplo prático:**

```text
antes do treino:  neurons[0].weights = [0, 0]
depois do treino: neurons[0].weights = [0.92, 1.38]  ✓ mudou
```

### Qual a diferença entre `Neuron` e `Network`?

**Explicação:** `Neuron` é uma peça só e devolve um número. `Network` são várias peças juntas e devolve vários números, um de cada neurônio.

**Exemplo prático:**

```text
Neuron   → 1 resposta:        23
Network  → várias respostas:  [23, 0, 6]
```

### O que é o tipo `NetworkExample` e qual a diferença para o `Example`?

```ts
export type NetworkExample = {
  readonly inputs: readonly number[];
  readonly outputs: readonly number[];
};
```

**Explicação:** `NetworkExample` significa "exemplo da rede". É a ficha que ensina a rede. O `Example` do neurônio sozinho tem uma resposta certa, `output`. O da rede tem uma lista de respostas certas, `outputs`, uma para cada neurônio, na mesma ordem deles. Os dois são `readonly` porque ficha de ensino não muda: quem muda é a rede.

**Exemplo prático:**

```text
Example        → inputs [2, 3], output 23
NetworkExample → inputs [2, 3], outputs [23, 5, 6]
                                          ↑   ↑  ↑
                                   neurônio 0, 1 e 2
```

### O que a função `createNetwork` faz e o que são `inputCount` e `neuronCount` do `createNetwork`?

```ts
export function createNetwork(
  inputCount: number,
  neuronCount: number,
): Network {
  const neurons: Neuron[] = [];

  for (let index = 0; index < neuronCount; index++) {
    neurons.push(createNeuron(inputCount));
  }

  return { neurons };
}
```

**Explicação:** Monta a rede de verdade, repetindo o `createNeuron` quantas vezes for pedido e devolvendo um `: Network` pronto. Ela recebe duas quantidades diferentes:

* **`inputCount`:** Quantos números entram em cada neurônio.
* **`neuronCount`:** Quantos neurônios a rede tem.

**Exemplo prático:**

```text
createNetwork(2, 3)
               ↑  ↑
        entradas  neurônios

Resultado: 3 neurônios, cada um esperando 2 números
```

### Como o laço `for` do `createNetwork` preenche a rede e o que o `return { neurons }` do `createNetwork` faz?

**Explicação:** A lista `neurons` nasce vazia (`const` permite preencher a lista, só impede trocá-la por outra). A cada volta do `for`, monta um neurônio novo com `createNeuron(inputCount)` e empurra para dentro da lista com `.push(...)`. No fim, `return { neurons }` (jeito curto de `{ neurons: neurons }`) entrega a rede pronta.

**Exemplo prático:**

```text
createNetwork(2, 3)
Início:   neurons = []
Volta 1:  index = 0 → push(createNeuron(2)) → [neurônio]
Volta 2:  index = 1 → push(createNeuron(2)) → [neurônio, neurônio]
Volta 3:  index = 2 → push(createNeuron(2)) → [neurônio, neurônio, neurônio]
Fim:      index = 3 → 3 < 3 é falso → entrega { neurons }
```

### O que acontece com `createNetwork(2, 0)` e `createNetwork(0, 3)`?

**Explicação:** A função ainda não confere se as quantidades fazem sentido, então ela monta o que foi pedido, mesmo vazio.

**Exemplo prático:**

```text
createNetwork(2, 0)  ──▶  { neurons: [] }
                           rede sem neurônio nenhum

createNetwork(0, 3)  ──▶  3 neurônios, cada um com weights: []
                           neurônios sem peso nenhum
```

### O que a função `predictNetwork` faz?

```ts
export function predictNetwork(
  network: Network,
  inputs: readonly number[],
): number[] {
  const outputs: number[] = [];

  for (const neuron of network.neurons) {
    outputs.push(predict(neuron, inputs));
  }

  return outputs;
}
```

**Explicação:** Faz a rede responder. Ela entrega os mesmos números de entrada (`inputs`) para todos os neurônios. Cada neurônio responde um número usando o `predict` do `brain.ts`, e ela devolve a lista de respostas (`: number[]`), na mesma ordem dos neurônios.

**Exemplo prático:**

```text
entradas: [2, 3]

neurônio 0: weights [10, 1], bias 0  →  2×10 + 3×1 + 0 = 23
neurônio 1: weights [0, 0],  bias 0  →  2×0  + 3×0 + 0 = 0
neurônio 2: weights [1, 1],  bias 1  →  2×1  + 3×1 + 1 = 6

predictNetwork devolve: [23, 0, 6]
```

### Como o laço `for...of` do `predictNetwork` passa pelos neurônios e enche a lista `outputs` do `predictNetwork`?

**Explicação:** O `for...of` pega um neurônio de cada vez da lista, sem contador. A lista `outputs` nasce vazia e enche com uma resposta por volta, igual a lista `neurons` enchia no `createNetwork`.

**Exemplo prático:**

```text
Início:   outputs = []
Volta 1:  neuron = neurônio 0 → push(23) → [23]
Volta 2:  neuron = neurônio 1 → push(0)  → [23, 0]
Volta 3:  neuron = neurônio 2 → push(6)  → [23, 0, 6]
Fim:      acabaram os neurônios → entrega [23, 0, 6]
```

### O que a função `trainNetwork` faz e o que são `learningRate` e `epochs` do `trainNetwork`?

```ts
export function trainNetwork(
  network: Network,
  examples: readonly NetworkExample[],
  learningRate: number,
  epochs: number,
): void {
  for (
    let neuronIndex = 0;
    neuronIndex < network.neurons.length;
    neuronIndex++
  ) {
    const neuron = network.neurons[neuronIndex];

    if (neuron === undefined) {
      throw new Error("Neurônio não encontrado.");
    }

    const neuronExamples: Example[] = [];

    for (const example of examples) {
      const output = example.outputs[neuronIndex];

      if (output === undefined) {
        throw new Error("Resposta certa não encontrada.");
      }

      neuronExamples.push({ inputs: example.inputs, output });
    }

    train(neuron, neuronExamples, learningRate, epochs);
  }
}
```

**Explicação:** Faz a rede aprender. Ela recebe a rede, a lista de fichas (`examples`) e as mesmas duas quantidades do `train` do `brain.ts`, na mesma ordem: `learningRate` é o tamanho do passo da correção e `epochs` é quantas voltas de treino. O `: void` avisa que ela não devolve nada: muda os pesos dentro da rede.

**Exemplo prático:**

```text
ficha da rede: inputs [2, 3], outputs [23, 5, 6]

antes do treino:          predictNetwork → [0, 0, 0]
depois de 1 volta, 0.01:  predictNetwork → [6.44, 1.4, 1.68]
resposta certa:                            [23, 5, 6]
```

Cada resposta saiu do zero e andou na direção da resposta certa dela.

### Como o `trainNetwork` separa os `outputs` para cada neurônio?

**Explicação:** O primeiro laço passa pelos neurônios contando a posição (`neuronIndex`: 0, 1, 2). Para cada neurônio, o segundo laço passa pelas fichas e monta a lista `neuronExamples`: fichas de um neurônio só, pegando de cada ficha da rede só a resposta daquela posição. No fim, entrega essa lista para o `train` do `brain.ts`, que ensina aquele neurônio. Cada neurônio aprende a sua resposta, sem atrapalhar o outro.

**Exemplo prático:**

```text
ficha da rede: inputs [2, 3], outputs [23, 5, 6]
                        ↓ separa
neurônio 0 recebe: inputs [2, 3], output 23  → train(neurônio 0, ...)
neurônio 1 recebe: inputs [2, 3], output 5   → train(neurônio 1, ...)
neurônio 2 recebe: inputs [2, 3], output 6   → train(neurônio 2, ...)
```

### Por que as conferências com `undefined` do `trainNetwork` existem?

**Explicação:** Porque pegar um item pela posição pode não encontrar nada, e o editor exige conferir antes de usar. A primeira conferência é do neurônio daquela posição. A segunda protege contra ficha incompleta: se a rede tem 3 neurônios e a ficha só traz 2 respostas, falta a resposta do terceiro, e a função para com erro em vez de ensinar errado.

**Exemplo prático:**

```text
rede com 3 neurônios, ficha outputs [23, 5]
neuronIndex = 2 → outputs[2] não existe → undefined
                → erro: "Resposta certa não encontrada."
```

### O que o `export` faz nas peças do `network.ts`?

**Explicação:** Deixa outros arquivos pegarem os moldes (`Network` e `NetworkExample`) e as funções (`createNetwork`, `predictNetwork` e `trainNetwork`). Quem vai usar a rede é o `agent.ts` e o `main.ts`, que ficam fora da pasta `Brain`.

**Exemplo prático:**

```text
src/Brain/network.ts:  export type Network
                       export function createNetwork
                                ↓
src/agent.ts:          import { createNetwork } from "./Brain/network.ts"  ✓
```

---

## Onde a rede está agora

```text
createNetwork   →  a rede nasce, neurônios zerados
predictNetwork  →  a rede responde, um número de cada neurônio
trainNetwork    →  a rede aprende, um neurônio de cada vez
```