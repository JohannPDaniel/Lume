import {
  createNeuron,
  predict,
  sigmoid,
  sigmoidDerivative,
  train,
  type Example,
  type Neuron,
} from "./brain.ts";

export type Network = {
  neurons: Neuron[];
};

export type NetworkExample = {
  readonly inputs: readonly number[];
  readonly outputs: readonly number[];
};

export type HiddenNetwork = {
  hiddenNeurons: Neuron[];
  outputNeurons: Neuron[];
};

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

export function networkError(
  network: Network,
  examples: readonly NetworkExample[],
): number {
  let squaredErrorSum = 0;
  let outputCount = 0;

  for (const example of examples) {
    const outputs = predictNetwork(network, example.inputs);

    for (let index = 0; index < example.outputs.length; index++) {
      const output = outputs[index];
      const expected = example.outputs[index];

      if (output === undefined || expected === undefined) {
        throw new Error("Resposta não encontrada.");
      }

      const error = output - expected;
      squaredErrorSum += error ** 2;
      outputCount++;
    }
  }

  if (outputCount === 0) {
    throw new Error("Nenhuma resposta para medir.");
  }

  return squaredErrorSum / outputCount;
}

function createRandomNeuron(inputCount: number): Neuron {
  const neuron = createNeuron(inputCount);

  for (let index = 0; index < neuron.weights.length; index++) {
    neuron.weights[index] = Math.random() * 2 - 1;
  }
  neuron.bias = Math.random() * 2 - 1;

  return neuron;
}

export function createHiddenNetwork(
  inputCount: number,
  hiddenCount: number,
  outputCount: number,
): HiddenNetwork {
  if (inputCount <= 0 || hiddenCount <= 0 || outputCount <= 0) {
    throw new Error("A rede precisa de entradas, escondidos e saídas.");
  }

  const hiddenNeurons: Neuron[] = [];
  for (let index = 0; index < hiddenCount; index++) {
    hiddenNeurons.push(createRandomNeuron(inputCount));
  }

  const outputNeurons: Neuron[] = [];
  for (let index = 0; index < outputCount; index++) {
    outputNeurons.push(createRandomNeuron(hiddenCount));
  }

  return { hiddenNeurons, outputNeurons };
}

export function predictHiddenNetwork(
  network: HiddenNetwork,
  inputs: readonly number[],
): number[] {
  const hiddenOutputs = network.hiddenNeurons.map((neuron) =>
    sigmoid(predict(neuron, inputs)),
  );

  return network.outputNeurons.map((neuron) =>
    sigmoid(predict(neuron, hiddenOutputs)),
  );
}

export function hiddenNetworkError(
  network: HiddenNetwork,
  examples: readonly NetworkExample[],
): number {
  if (examples.length === 0) {
    throw new Error("Precisa de pelo menos um exemplo para medir o erro.");
  }

  let squaredErrorSum = 0;

  for (const example of examples) {
    const outputs = predictHiddenNetwork(network, example.inputs);

    for (let index = 0; index < outputs.length; index++) {
      const output = outputs[index];
      const expected = example.outputs[index];

      if (output === undefined || expected === undefined) {
        throw new Error("Falta saída ou resposta certa nesta posição.");
      }

      squaredErrorSum += (output - expected) ** 2;
    }
  }

  return squaredErrorSum / (examples.length * network.outputNeurons.length);
}

export function trainHiddenNetwork(
  network: HiddenNetwork,
  examples: readonly NetworkExample[],
  learningRate: number,
  epochs: number,
): void {
  if (examples.length === 0) {
    return;
  }

  for (let epoch = 0; epoch < epochs; epoch++) {
    for (const example of examples) {
      const hiddenOutputs = network.hiddenNeurons.map((neuron) =>
        sigmoid(predict(neuron, example.inputs)),
      );
      const outputs = network.outputNeurons.map((neuron) =>
        sigmoid(predict(neuron, hiddenOutputs)),
      );

      const outputDeltas = outputs.map((output, index) => {
        const expected = example.outputs[index];

        if (expected === undefined) {
          throw new Error("Falta resposta certa nesta posição da lição.");
        }

        return 2 * (output - expected) * sigmoidDerivative(output);
      });

      const hiddenDeltas = hiddenOutputs.map((hiddenOutput, hiddenIndex) => {
        let errorSum = 0;

        for (
          let outputIndex = 0;
          outputIndex < network.outputNeurons.length;
          outputIndex++
        ) {
          const outputNeuron = network.outputNeurons[outputIndex];
          const outputDelta = outputDeltas[outputIndex];
          const weight = outputNeuron?.weights[hiddenIndex];

          if (outputDelta === undefined || weight === undefined) {
            throw new Error("Falta empurrão ou peso nesta ligação.");
          }

          errorSum += outputDelta * weight;
        }

        return errorSum * sigmoidDerivative(hiddenOutput);
      });

      for (
        let outputIndex = 0;
        outputIndex < network.outputNeurons.length;
        outputIndex++
      ) {
        const neuron = network.outputNeurons[outputIndex];
        const outputDelta = outputDeltas[outputIndex];

        if (neuron === undefined || outputDelta === undefined) {
          throw new Error("Falta neurônio de saída nesta posição.");
        }

        neuron.bias -= learningRate * outputDelta;

        for (
          let hiddenIndex = 0;
          hiddenIndex < neuron.weights.length;
          hiddenIndex++
        ) {
          const weight = neuron.weights[hiddenIndex];
          const hiddenOutput = hiddenOutputs[hiddenIndex];

          if (weight === undefined || hiddenOutput === undefined) {
            throw new Error("Falta peso de saída nesta posição.");
          }

          neuron.weights[hiddenIndex] =
            weight - learningRate * outputDelta * hiddenOutput;
        }
      }

      for (
        let hiddenIndex = 0;
        hiddenIndex < network.hiddenNeurons.length;
        hiddenIndex++
      ) {
        const neuron = network.hiddenNeurons[hiddenIndex];
        const hiddenDelta = hiddenDeltas[hiddenIndex];

        if (neuron === undefined || hiddenDelta === undefined) {
          throw new Error("Falta neurônio escondido nesta posição.");
        }

        neuron.bias -= learningRate * hiddenDelta;

        for (
          let inputIndex = 0;
          inputIndex < neuron.weights.length;
          inputIndex++
        ) {
          const weight = neuron.weights[inputIndex];
          const input = example.inputs[inputIndex];

          if (weight === undefined || input === undefined) {
            throw new Error("Falta peso do escondido nesta posição.");
          }

          neuron.weights[inputIndex] =
            weight - learningRate * hiddenDelta * input;
        }
      }
    }
  }
}

export function growHiddenNetwork(
  network: HiddenNetwork,
  newHiddenCount: number,
): void {
  const oldHiddenCount = network.hiddenNeurons.length;

  if (!Number.isInteger(newHiddenCount) || newHiddenCount <= oldHiddenCount) {
    throw new Error("O novo tamanho precisa ser maior que o atual.");
  }

  const firstHiddenNeuron = network.hiddenNeurons[0];

  if (firstHiddenNeuron === undefined) {
    throw new Error("A rede não tem neurônio escondido para crescer.");
  }

  const inputCount = firstHiddenNeuron.weights.length;

  for (const outputNeuron of network.outputNeurons) {
    if (outputNeuron.weights.length !== oldHiddenCount) {
      throw new Error("A saída não combina com a camada escondida atual.");
    }
  }

  for (let index = oldHiddenCount; index < newHiddenCount; index++) {
    network.hiddenNeurons.push(createRandomNeuron(inputCount));
  }

  for (const outputNeuron of network.outputNeurons) {
    for (let index = oldHiddenCount; index < newHiddenCount; index++) {
      outputNeuron.weights.push(0);
    }
  }
}

export function cloneHiddenNetwork(network: HiddenNetwork): HiddenNetwork {
  return {
    hiddenNeurons: network.hiddenNeurons.map((neuron) => ({
      weights: [...neuron.weights],
      bias: neuron.bias,
    })),
    outputNeurons: network.outputNeurons.map((neuron) => ({
      weights: [...neuron.weights],
      bias: neuron.bias,
    })),
  };
}

export function ensureHiddenCount(
  network: HiddenNetwork,
  desiredHiddenCount: number,
): boolean {
  if (!Number.isInteger(desiredHiddenCount) || desiredHiddenCount <= 0) {
    throw new Error(
      "O tamanho desejado precisa ser um número inteiro positivo.",
    );
  }

  const currentHiddenCount = network.hiddenNeurons.length;

  if (desiredHiddenCount < currentHiddenCount) {
    throw new Error("A Lume não encolhe a camada escondida automaticamente.");
  }

  if (desiredHiddenCount === currentHiddenCount) {
    return false;
  }

  growHiddenNetwork(network, desiredHiddenCount);

  return true;
}

export function restoreHiddenNetwork(
  network: HiddenNetwork,
  foto: HiddenNetwork,
): void {
  const copiaDaFoto = cloneHiddenNetwork(foto);

  network.hiddenNeurons = copiaDaFoto.hiddenNeurons;
  network.outputNeurons = copiaDaFoto.outputNeurons;
}
