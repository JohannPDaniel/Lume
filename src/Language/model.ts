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
  contextVector,
  createEmbedding,
  ensureEmbeddingTokenCount,
  type Embedding,
} from "./embedding.ts";

import { encodeKnownText, type Vocabulary } from "./vocabulary.ts";

export type LanguageModel = {
  embedding: Embedding;
  network: HiddenNetwork;
};

export type NextTokenPrediction = {
  tokenId: number;
  score: number;
};

export type LanguageTrainingResult = {
  errorBefore: number;
  errorAfter: number;
};

export function createLanguageModel(
  vocabulary: Vocabulary,
  embeddingDimension: number,
  hiddenCount: number,
): LanguageModel {
  return {
    embedding: createEmbedding(vocabulary.tokens.length, embeddingDimension),
    network: createHiddenNetwork(
      embeddingDimension,
      hiddenCount,
      vocabulary.tokens.length,
    ),
  };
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
    contextVector(model.embedding, safeContextIds),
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
    throw new Error("O modelo precisa crescer para o vocabulário atual antes da lição.");
  }

  const sequence = [1, ...encodeKnownText(vocabulary, text), 2];
  const examples: NetworkExample[] = [];

  for (let index = 1; index < sequence.length; index++) {
    const targetId = sequence[index];

    if (targetId === undefined) {
      throw new Error("Falta o próximo token nesta posição da frase.");
    }

    const contextIds = sequence.slice(
      Math.max(0, index - contextSize),
      index,
    );

    examples.push({
      inputs: contextVector(model.embedding, contextIds),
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
    throw new Error("Embedding e saída precisam ter o mesmo tamanho do vocabulário.");
  }

  const saved = {
    embeddingDimension: model.embedding.dimension,
    hiddenCount: model.network.hiddenNeurons.length,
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
): Promise<LanguageModel> {
  let text: string;

  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return createLanguageModel(vocabulary, embeddingDimension, hiddenCount);
    }
    throw error;
  }

  if (text.trim() === "") {
    return createLanguageModel(vocabulary, embeddingDimension, hiddenCount);
  }

  const saved = JSON.parse(text) as {
    embeddingDimension?: number;
    hiddenCount?: number;
    vocabularySize?: number;
    embedding?: Partial<Embedding>;
    network?: Partial<HiddenNetwork>;
  };

  if (
    saved.embeddingDimension !== embeddingDimension ||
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
        neuron.weights.length === embeddingDimension &&
        typeof neuron.bias === "number",
    ) ||
    !saved.network.outputNeurons.every(
      (neuron) =>
        Array.isArray(neuron.weights) &&
        neuron.weights.length === saved.hiddenCount &&
        typeof neuron.bias === "number",
    )
  ) {
    throw new Error("O modelo de linguagem salvo não combina com a Lume atual.");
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
    throw new Error("A quantidade máxima de tokens novos não pode ser negativa.");
  }

  if (!Number.isInteger(contextSize) || contextSize <= 0) {
    throw new Error("O contexto precisa guardar pelo menos um token.");
  }

  const sequence = contextIds.length === 0 ? [1] : [...contextIds];
  const generated: number[] = [];

  for (let count = 0; count < maxNewTokens; count++) {
    const prediction = predictNextToken(
      model,
      sequence.slice(-contextSize),
    );

    if (prediction.tokenId === 2) {
      break;
    }

    generated.push(prediction.tokenId);
    sequence.push(prediction.tokenId);
  }

  return generated;
}