export type Example = {
  readonly inputs: readonly number[];
  readonly output: number;
};

export type Neuron = {
  weights: number[];
  bias: number;
};

export function createNeuron(inputCount: number): Neuron {
  if (!Number.isInteger(inputCount) || inputCount <= 0) {
    throw new Error(
      "A quantidade de entradas precisa ser um número inteiro positivo.",
    );
  }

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
  if (examples.length === 0) {
    throw new Error("Precisa de pelo menos um exemplo para medir o erro.");
  }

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
  if (examples.length === 0) {
    return;
  }

  for (let epoch = 0; epoch < epochs; epoch++) {
    const weightGradients: number[] = [];
    for (let index = 0; index < neuron.weights.length; index++) {
      weightGradients.push(0);
    }
    let biasGradient = 0;

    for (const example of examples) {
      const prediction = predict(neuron, example.inputs);
      const error = prediction - example.output;

      biasGradient += 2 * error;

      for (let index = 0; index < neuron.weights.length; index++) {
        const input = example.inputs[index];
        const weightGradient = weightGradients[index];

        if (input === undefined || weightGradient === undefined) {
          throw new Error("Falta número ou empurrão nesta posição da lista.");
        }

        weightGradients[index] = weightGradient + 2 * error * input;
      }
    }

    neuron.bias -= learningRate * (biasGradient / examples.length);

    for (let index = 0; index < neuron.weights.length; index++) {
      const weight = neuron.weights[index];
      const weightGradient = weightGradients[index];

      if (weight === undefined || weightGradient === undefined) {
        throw new Error("Falta peso ou empurrão nesta posição da lista.");
      }

      neuron.weights[index] =
        weight - learningRate * (weightGradient / examples.length);
    }
  }
}

export function sigmoid(value: number): number {
  return 1 / (1 + Math.exp(-value));
}

export function sigmoidDerivative(output: number): number {
  return output * (1 - output);
}
