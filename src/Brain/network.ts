import {
  createNeuron,
  predict,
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