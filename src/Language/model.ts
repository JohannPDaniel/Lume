import {
  createHiddenNetwork,
  predictHiddenNetwork,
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