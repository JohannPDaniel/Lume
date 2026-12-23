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
    return 0;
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
    const hiddenWeightGradients = network.hiddenNeurons.map((neuron) =>
      neuron.weights.map(() => 0),
    );
    const hiddenBiasGradients = network.hiddenNeurons.map(() => 0);
    const outputWeightGradients = network.outputNeurons.map((neuron) =>
      neuron.weights.map(() => 0),
    );
    const outputBiasGradients = network.outputNeurons.map(() => 0);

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
        const outputDelta = outputDeltas[outputIndex];
        const biasGradient = outputBiasGradients[outputIndex];
        const weightGradientRow = outputWeightGradients[outputIndex];

        if (
          outputDelta === undefined ||
          biasGradient === undefined ||
          weightGradientRow === undefined
        ) {
          throw new Error("Falta empurrão nesta posição da saída.");
        }

        outputBiasGradients[outputIndex] = biasGradient + outputDelta;

        for (
          let hiddenIndex = 0;
          hiddenIndex < hiddenOutputs.length;
          hiddenIndex++
        ) {
          const hiddenOutput = hiddenOutputs[hiddenIndex];
          const weightGradient = weightGradientRow[hiddenIndex];

          if (hiddenOutput === undefined || weightGradient === undefined) {
            throw new Error("Falta número do escondido nesta posição.");
          }

          weightGradientRow[hiddenIndex] =
            weightGradient + outputDelta * hiddenOutput;
        }
      }

      for (
        let hiddenIndex = 0;
        hiddenIndex < network.hiddenNeurons.length;
        hiddenIndex++
      ) {
        const hiddenDelta = hiddenDeltas[hiddenIndex];
        const biasGradient = hiddenBiasGradients[hiddenIndex];
        const weightGradientRow = hiddenWeightGradients[hiddenIndex];

        if (
          hiddenDelta === undefined ||
          biasGradient === undefined ||
          weightGradientRow === undefined
        ) {
          throw new Error("Falta empurrão nesta posição do escondido.");
        }

        hiddenBiasGradients[hiddenIndex] = biasGradient + hiddenDelta;

        for (
          let inputIndex = 0;
          inputIndex < example.inputs.length;
          inputIndex++
        ) {
          const input = example.inputs[inputIndex];
          const weightGradient = weightGradientRow[inputIndex];

          if (input === undefined || weightGradient === undefined) {
            throw new Error("Falta entrada da lição nesta posição.");
          }

          weightGradientRow[inputIndex] =
            weightGradient + hiddenDelta * input;
        }
      }
    }

    for (
      let outputIndex = 0;
      outputIndex < network.outputNeurons.length;
      outputIndex++
    ) {
      const neuron = network.outputNeurons[outputIndex];
      const biasGradient = outputBiasGradients[outputIndex];
      const weightGradientRow = outputWeightGradients[outputIndex];

      if (
        neuron === undefined ||
        biasGradient === undefined ||
        weightGradientRow === undefined
      ) {
        throw new Error("Falta neurônio de saída nesta posição.");
      }

      neuron.bias -= learningRate * (biasGradient / examples.length);

      for (
        let hiddenIndex = 0;
        hiddenIndex < neuron.weights.length;
        hiddenIndex++
      ) {
        const weight = neuron.weights[hiddenIndex];
        const weightGradient = weightGradientRow[hiddenIndex];

        if (weight === undefined || weightGradient === undefined) {
          throw new Error("Falta peso de saída nesta posição.");
        }

        neuron.weights[hiddenIndex] =
          weight - learningRate * (weightGradient / examples.length);
      }
    }

    for (
      let hiddenIndex = 0;
      hiddenIndex < network.hiddenNeurons.length;
      hiddenIndex++
    ) {
      const neuron = network.hiddenNeurons[hiddenIndex];
      const biasGradient = hiddenBiasGradients[hiddenIndex];
      const weightGradientRow = hiddenWeightGradients[hiddenIndex];

      if (
        neuron === undefined ||
        biasGradient === undefined ||
        weightGradientRow === undefined
      ) {
        throw new Error("Falta neurônio escondido nesta posição.");
      }

      neuron.bias -= learningRate * (biasGradient / examples.length);

      for (
        let inputIndex = 0;
        inputIndex < neuron.weights.length;
        inputIndex++
      ) {
        const weight = neuron.weights[inputIndex];
        const weightGradient = weightGradientRow[inputIndex];

        if (weight === undefined || weightGradient === undefined) {
          throw new Error("Falta peso do escondido nesta posição.");
        }

        neuron.weights[inputIndex] =
          weight - learningRate * (weightGradient / examples.length);
      }
    }
  }
}