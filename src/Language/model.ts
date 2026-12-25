import { readFile, writeFile } from "node:fs/promises";
import {
  createHiddenNetwork,
  growHiddenNetwork,
  hiddenNetworkError,
  predictHiddenNetwork,
  trainHiddenNetwork,
  type HiddenNetwork,
  type NetworkExample,
} from "../Brain/network.ts";

import {
  createEmbedding,
  ensureEmbeddingTokenCount,
  type Embedding,
} from "./embedding.ts";

import { encodeKnownText, encodeText, type Vocabulary } from "./vocabulary.ts";
import { sigmoid } from "../Brain/brain.ts";

export type LanguageModel = {
  embedding: Embedding;
  network: HiddenNetwork;
  contextSize: number;
};

export type NextTokenPrediction = {
  tokenId: number;
  score: number;
};

export type LanguageTrainingResult = {
  errorBefore: number;
  errorAfter: number;
};

export type LanguageExample = {
  contextIds: number[];
  targetId: number;
};

export type NextTokenConfidence = {
  tokenId: number;
  probability: number;
};

export function createLanguageModel(
  vocabulary: Vocabulary,
  embeddingDimension: number,
  hiddenCount: number,
  contextSize: number = 8,
): LanguageModel {
  if (!Number.isInteger(contextSize) || contextSize <= 0) {
    throw new Error("O contexto precisa guardar pelo menos um token.");
  }

  return {
    embedding: createEmbedding(vocabulary.tokens.length, embeddingDimension),
    network: createHiddenNetwork(
      embeddingDimension * contextSize,
      hiddenCount,
      vocabulary.tokens.length,
    ),
    contextSize,
  };
}

export function languageContextInput(
  model: LanguageModel,
  contextIds: readonly number[],
): number[] {
  const safeContextIds =
    contextIds.length === 0 ? [1] : contextIds.slice(-model.contextSize);
  const inputs = Array.from(
    { length: model.contextSize * model.embedding.dimension },
    () => 0,
  );
  const firstSlot = model.contextSize - safeContextIds.length;

  safeContextIds.forEach((tokenId, index) => {
    const vector = model.embedding.vectors[tokenId];

    if (!vector) {
      throw new Error("O contexto tem token fora do vocabulário do modelo.");
    }

    const start = (firstSlot + index) * model.embedding.dimension;

    vector.forEach((value, dimension) => {
      inputs[start + dimension] = value;
    });
  });

  return inputs;
}

export function ensureLanguageModelVocabulary(
  model: LanguageModel,
  vocabulary: Vocabulary,
): boolean {
  const grewEmbedding = ensureEmbeddingTokenCount(
    model.embedding,
    vocabulary.tokens.length,
  );

  if (model.network.outputNeurons.length > vocabulary.tokens.length) {
    throw new Error("A Lume não apaga saída de token aprendido.");
  }

  let grewOutput = false;

  while (model.network.outputNeurons.length < vocabulary.tokens.length) {
    model.network.outputNeurons.push({
      weights: Array.from(
        { length: model.network.hiddenNeurons.length },
        () => 0,
      ),
      bias: 0,
    });
    grewOutput = true;
  }

  return grewEmbedding || grewOutput;
}

export function predictNextToken(
  model: LanguageModel,
  contextIds: readonly number[],
): NextTokenPrediction {
  const safeContextIds = contextIds.length === 0 ? [1] : contextIds;
  const outputs = predictHiddenNetwork(
    model.network,
    languageContextInput(model, safeContextIds),
  );

  let bestTokenId = 0;
  let bestScore = outputs[0] ?? 0;

  for (let tokenId = 1; tokenId < outputs.length; tokenId++) {
    const score = outputs[tokenId];

    if (score !== undefined && score > bestScore) {
      bestTokenId = tokenId;
      bestScore = score;
    }
  }

  return { tokenId: bestTokenId, score: bestScore };
}

export function buildNextTokenExamples(
  model: LanguageModel,
  vocabulary: Vocabulary,
  text: string,
  contextSize: number,
): NetworkExample[] {
  if (!Number.isInteger(contextSize) || contextSize <= 0) {
    throw new Error("O contexto precisa guardar pelo menos um token.");
  }

  if (model.network.outputNeurons.length !== vocabulary.tokens.length) {
    throw new Error(
      "O modelo precisa crescer para o vocabulário atual antes da lição.",
    );
  }

  const sequence = [1, ...encodeKnownText(vocabulary, text), 2];
  const examples: NetworkExample[] = [];

  for (let index = 1; index < sequence.length; index++) {
    const targetId = sequence[index];

    if (targetId === undefined) {
      throw new Error("Falta o próximo token nesta posição da frase.");
    }

    const contextIds = sequence.slice(Math.max(0, index - contextSize), index);

    examples.push({
      inputs: languageContextInput(model, contextIds),
      outputs: Array.from({ length: vocabulary.tokens.length }, (_, tokenId) =>
        tokenId === targetId ? 1 : 0,
      ),
    });
  }

  return examples;
}

export function trainLanguageModel(
  model: LanguageModel,
  examples: readonly NetworkExample[],
  learningRate: number,
  epochs: number,
): LanguageTrainingResult {
  const errorBefore = hiddenNetworkError(model.network, examples);

  trainHiddenNetwork(model.network, examples, learningRate, epochs);

  const errorAfter = hiddenNetworkError(model.network, examples);

  return { errorBefore, errorAfter };
}

export async function saveLanguageModel(
  model: LanguageModel,
  path: string,
): Promise<void> {
  if (model.embedding.vectors.length !== model.network.outputNeurons.length) {
    throw new Error(
      "Embedding e saída precisam ter o mesmo tamanho do vocabulário.",
    );
  }

  const saved = {
    embeddingDimension: model.embedding.dimension,
    hiddenCount: model.network.hiddenNeurons.length,
    contextSize: model.contextSize,
    vocabularySize: model.embedding.vectors.length,
    embedding: model.embedding,
    network: model.network,
  };

  await writeFile(path, JSON.stringify(saved, null, 2) + "\n", "utf8");
}

export async function loadLanguageModel(
  path: string,
  vocabulary: Vocabulary,
  embeddingDimension: number,
  hiddenCount: number,
  contextSize: number = 8,
): Promise<LanguageModel> {
  let text: string;

  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return createLanguageModel(
        vocabulary,
        embeddingDimension,
        hiddenCount,
        contextSize,
      );
    }
    throw error;
  }

  if (text.trim() === "") {
    return createLanguageModel(
      vocabulary,
      embeddingDimension,
      hiddenCount,
      contextSize,
    );
  }

  const saved = JSON.parse(text) as {
    embeddingDimension?: number;
    hiddenCount?: number;
    contextSize?: number;
    vocabularySize?: number;
    embedding?: Partial<Embedding>;
    network?: Partial<HiddenNetwork>;
  };

  if (
    saved.embeddingDimension !== embeddingDimension ||
    saved.contextSize !== contextSize ||
    saved.hiddenCount === undefined ||
    saved.hiddenCount > hiddenCount ||
    saved.vocabularySize === undefined ||
    saved.vocabularySize > vocabulary.tokens.length ||
    !saved.embedding ||
    saved.embedding.dimension !== embeddingDimension ||
    !Array.isArray(saved.embedding.vectors) ||
    saved.embedding.vectors.length !== saved.vocabularySize ||
    !saved.embedding.vectors.every(
      (vector) =>
        Array.isArray(vector) &&
        vector.length === embeddingDimension &&
        vector.every((value) => typeof value === "number"),
    ) ||
    !saved.network ||
    !Array.isArray(saved.network.hiddenNeurons) ||
    !Array.isArray(saved.network.outputNeurons) ||
    saved.network.hiddenNeurons.length !== saved.hiddenCount ||
    saved.network.outputNeurons.length !== saved.vocabularySize ||
    !saved.network.hiddenNeurons.every(
      (neuron) =>
        Array.isArray(neuron.weights) &&
        neuron.weights.length === embeddingDimension * contextSize &&
        typeof neuron.bias === "number",
    ) ||
    !saved.network.outputNeurons.every(
      (neuron) =>
        Array.isArray(neuron.weights) &&
        neuron.weights.length === saved.hiddenCount &&
        typeof neuron.bias === "number",
    )
  ) {
    throw new Error(
      "O modelo de linguagem salvo não combina com a Lume atual.",
    );
  }

  const model: LanguageModel = {
    embedding: {
      dimension: embeddingDimension,
      vectors: saved.embedding.vectors,
    },
    network: {
      hiddenNeurons: saved.network.hiddenNeurons,
      outputNeurons: saved.network.outputNeurons,
    },
    contextSize,
  };

  if (saved.hiddenCount < hiddenCount) {
    growHiddenNetwork(model.network, hiddenCount);
  }

  ensureLanguageModelVocabulary(model, vocabulary);

  return model;
}

export function generateTokenIds(
  model: LanguageModel,
  contextIds: readonly number[],
  maxNewTokens: number,
  contextSize: number,
): number[] {
  if (!Number.isInteger(maxNewTokens) || maxNewTokens < 0) {
    throw new Error(
      "A quantidade máxima de tokens novos não pode ser negativa.",
    );
  }

  if (!Number.isInteger(contextSize) || contextSize <= 0) {
    throw new Error("O contexto precisa guardar pelo menos um token.");
  }

  const sequence = contextIds.length === 0 ? [1] : [...contextIds];
  const generated: number[] = [];

  for (let count = 0; count < maxNewTokens; count++) {
    const prediction = predictNextToken(model, sequence.slice(-contextSize));

    if (prediction.tokenId === 2) {
      break;
    }

    generated.push(prediction.tokenId);
    sequence.push(prediction.tokenId);
  }

  return generated;
}

function languageForward(
  model: LanguageModel,
  contextIds: readonly number[],
): { inputs: number[]; hidden: number[]; outputs: number[]; logits: number[] } {
  const inputs = languageContextInput(model, contextIds);

  const hidden = model.network.hiddenNeurons.map((neuron) =>
    sigmoid(
      neuron.bias +
        neuron.weights.reduce(
          (sum, weight, index) => sum + weight * (inputs[index] ?? 0),
          0,
        ),
    ),
  );

  const logits = model.network.outputNeurons.map(
    (neuron) =>
      neuron.bias +
      neuron.weights.reduce(
        (sum, weight, index) => sum + weight * (hidden[index] ?? 0),
        0,
      ),
  );

  const outputs = logits.map((logit) => sigmoid(logit));

  return { inputs, hidden, outputs, logits };
}

export function buildLanguageExamples(
  vocabulary: Vocabulary,
  text: string,
  contextSize: number,
): LanguageExample[] {
  if (!Number.isInteger(contextSize) || contextSize <= 0) {
    throw new Error("O contexto precisa guardar pelo menos um token.");
  }

  const sequence = [1, ...encodeKnownText(vocabulary, text), 2];
  const examples: LanguageExample[] = [];

  for (let index = 1; index < sequence.length; index++) {
    const targetId = sequence[index];

    if (targetId === undefined) {
      throw new Error("Falta o próximo token nesta posição da frase.");
    }

    examples.push({
      contextIds: sequence.slice(Math.max(0, index - contextSize), index),
      targetId,
    });
  }

  return examples;
}

export function languageExamplesError(
  model: LanguageModel,
  examples: readonly LanguageExample[],
): number {
  if (examples.length === 0) {
    return 0;
  }

  let total = 0;

  for (const example of examples) {
    const { outputs } = languageForward(model, example.contextIds);

    for (let tokenId = 0; tokenId < outputs.length; tokenId++) {
      const expected = tokenId === example.targetId ? 1 : 0;
      const difference = (outputs[tokenId] ?? 0) - expected;
      total += difference * difference;
    }
  }

  return total / (examples.length * model.network.outputNeurons.length);
}

export function trainLanguageExamples(
  model: LanguageModel,
  examples: readonly LanguageExample[],
  learningRate: number,
  epochs: number,
): LanguageTrainingResult {
  const errorBefore = languageExamplesError(model, examples);

  for (let epoch = 0; epoch < epochs; epoch++) {
    for (const example of examples) {
      if (
        example.targetId < 0 ||
        example.targetId >= model.network.outputNeurons.length ||
        example.contextIds.some(
          (tokenId) => tokenId < 0 || tokenId >= model.embedding.vectors.length,
        )
      ) {
        throw new Error("A lição tem token fora do vocabulário do modelo.");
      }

      const { inputs, hidden, outputs } = languageForward(
        model,
        example.contextIds,
      );

      const outputDeltas = outputs.map((output, tokenId) => {
        const expected = tokenId === example.targetId ? 1 : 0;
        return 2 * (output - expected) * output * (1 - output);
      });

      const hiddenDeltas = hidden.map((activation, hiddenIndex) => {
        const received = model.network.outputNeurons.reduce(
          (sum, neuron, tokenId) =>
            sum +
            (outputDeltas[tokenId] ?? 0) * (neuron.weights[hiddenIndex] ?? 0),
          0,
        );
        return received * activation * (1 - activation);
      });

      const inputDeltas = inputs.map((_, inputIndex) =>
        model.network.hiddenNeurons.reduce(
          (sum, neuron, hiddenIndex) =>
            sum +
            (hiddenDeltas[hiddenIndex] ?? 0) *
              (neuron.weights[inputIndex] ?? 0),
          0,
        ),
      );

      for (
        let tokenId = 0;
        tokenId < model.network.outputNeurons.length;
        tokenId++
      ) {
        const neuron = model.network.outputNeurons[tokenId];

        if (!neuron) {
          continue;
        }

        neuron.bias -= learningRate * (outputDeltas[tokenId] ?? 0);

        for (
          let hiddenIndex = 0;
          hiddenIndex < neuron.weights.length;
          hiddenIndex++
        ) {
          neuron.weights[hiddenIndex] =
            (neuron.weights[hiddenIndex] ?? 0) -
            learningRate *
              (outputDeltas[tokenId] ?? 0) *
              (hidden[hiddenIndex] ?? 0);
        }
      }

      for (
        let hiddenIndex = 0;
        hiddenIndex < model.network.hiddenNeurons.length;
        hiddenIndex++
      ) {
        const neuron = model.network.hiddenNeurons[hiddenIndex];

        if (!neuron) {
          continue;
        }

        neuron.bias -= learningRate * (hiddenDeltas[hiddenIndex] ?? 0);

        for (
          let inputIndex = 0;
          inputIndex < neuron.weights.length;
          inputIndex++
        ) {
          neuron.weights[inputIndex] =
            (neuron.weights[inputIndex] ?? 0) -
            learningRate *
              (hiddenDeltas[hiddenIndex] ?? 0) *
              (inputs[inputIndex] ?? 0);
        }
      }

      const safeContextIds = example.contextIds.slice(-model.contextSize);
      const firstSlot = model.contextSize - safeContextIds.length;

      safeContextIds.forEach((tokenId, index) => {
        const vector = model.embedding.vectors[tokenId];

        if (!vector) {
          return;
        }

        const start = (firstSlot + index) * model.embedding.dimension;

        for (let dimension = 0; dimension < vector.length; dimension++) {
          vector[dimension] =
            (vector[dimension] ?? 0) -
            learningRate * (inputDeltas[start + dimension] ?? 0);
        }
      });
    }
  }

  const errorAfter = languageExamplesError(model, examples);

  return { errorBefore, errorAfter };
}

export function learnLanguageText(
  model: LanguageModel,
  vocabulary: Vocabulary,
  text: string,
  contextSize: number,
  learningRate: number,
  epochs: number,
): LanguageTrainingResult {
  encodeText(vocabulary, text);
  ensureLanguageModelVocabulary(model, vocabulary);

  const examples = buildLanguageExamples(vocabulary, text, contextSize);

  return trainLanguageExamples(model, examples, learningRate, epochs);
}

export function nextTokenProbabilities(
  model: LanguageModel,
  contextIds: readonly number[],
): number[] {
  const safeContextIds = contextIds.length === 0 ? [1] : contextIds;
  const { logits } = languageForward(model, safeContextIds);
  const biggestLogit = Math.max(...logits);
  const strengths = logits.map((logit) => Math.exp(logit - biggestLogit));
  const totalStrength = strengths.reduce((sum, strength) => sum + strength, 0);

  return strengths.map((strength) => strength / totalStrength);
}

export function predictNextTokenWithConfidence(
  model: LanguageModel,
  contextIds: readonly number[],
): NextTokenConfidence {
  const probabilities = nextTokenProbabilities(model, contextIds);

  let bestTokenId = 0;
  let bestProbability = probabilities[0] ?? 0;

  for (let tokenId = 1; tokenId < probabilities.length; tokenId++) {
    const probability = probabilities[tokenId];

    if (probability !== undefined && probability > bestProbability) {
      bestTokenId = tokenId;
      bestProbability = probability;
    }
  }

  return { tokenId: bestTokenId, probability: bestProbability };
}
