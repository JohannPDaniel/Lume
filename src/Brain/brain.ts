export type Example = {
  readonly inputs: readonly number[];
  readonly output: number;
};

export type Neuron = {
  weights: number[];
  bias: number;
};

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

export function train(
  neuron: Neuron,
  examples: readonly Example[],
  learningRate: number,
  epochs: number,
): void {
  for (let epoch = 0; epoch < epochs; epoch++) {
    for (const example of examples) {
      const prediction = predict(neuron, example.inputs);
      const error = prediction - example.output;

      neuron.bias -= learningRate * (2 * error);

      for (let index = 0; index < neuron.weights.length; index++) {
        const input = example.inputs[index];
        const weight = neuron.weights[index];

        if (input === undefined || weight === undefined) {
          throw new Error("Falta número ou peso nesta posição da lista.");
        }

        const weightGradient = 2 * error * input;
        neuron.weights[index] = weight - learningRate * weightGradient;
      }
    }
  }
}
