import { ensureHiddenCount } from "../Brain/network.ts";
import type { LanguageBrain } from "./languageBrain.ts";

import {
  buildLanguageExamples,
  ensureLanguageModelVocabulary,
  trainLanguageExamples,
} from "./model.ts";

import { encodeKnownText, encodeText } from "./vocabulary.ts";
import { languageBrainError, languageSentenceError } from "./training.ts";

export type LanguageForgettingProof = {
  passed: boolean;
  worstError: number;
  worstMinimumError: number;
  sentenceErrors: { sentence: string; error: number; minimumError: number }[];
};

export type LanguageGrowthReport = {
  tokens: number;
  sentences: number;
  hiddenNeurons: number;
  outputNeurons: number;
  contextSize: number;
  embeddingVectors: number;
  embeddingDimension: number;
  error: number;
};

export type LanguageTrainingRoutineResult = {
  rounds: number;
  grew: boolean;
  hiddenBefore: number;
  hiddenAfter: number;
  errorBefore: number;
  errorAfter: number;
  proof: LanguageForgettingProof;
};

export function trainLanguageBrainWithEmbeddingsRound(
  brain: LanguageBrain,
  learningRate: number,
  epochs: number,
): number {
  for (const sentence of brain.memory.sentences) {
    encodeText(brain.vocabulary, sentence);
  }

  ensureLanguageModelVocabulary(brain.model, brain.vocabulary);

  const examplesBySentence = brain.memory.sentences.map((sentence) =>
    buildLanguageExamples(brain.vocabulary, sentence, brain.model.contextSize),
  );

  const examples = [];
  const longestSentence = Math.max(
    0,
    ...examplesBySentence.map((sentenceExamples) => sentenceExamples.length),
  );

  for (let index = 0; index < longestSentence; index++) {
    for (const sentenceExamples of examplesBySentence) {
      const example = sentenceExamples[index];

      if (example) {
        examples.push(example);
      }
    }
  }

  if (examples.length > 0) {
    trainLanguageExamples(brain.model, examples, learningRate, epochs);
  }

  return languageBrainError(brain);
}

export function growLanguageHiddenNeurons(
  brain: LanguageBrain,
  targetHiddenCount: number,
): number {
  ensureHiddenCount(brain.model.network, targetHiddenCount);

  return brain.model.network.hiddenNeurons.length;
}

export function languageForgettingProof(
  brain: LanguageBrain,
  targetTolerance: number,
): LanguageForgettingProof {
  const sequences = brain.memory.sentences.map((sentence) => [
    1,
    ...encodeKnownText(brain.vocabulary, sentence),
    2,
  ]);

  const targetCounts = new Map<string, Map<number, number>>();
  const contextCounts = new Map<string, number>();

  for (const sequence of sequences) {
    for (let index = 1; index < sequence.length; index++) {
      const targetId = sequence[index];

      if (targetId === undefined) {
        continue;
      }

      const contextIds = sequence.slice(
        Math.max(0, index - brain.model.contextSize),
        index,
      );
      const key = contextIds.join(",");

      contextCounts.set(key, (contextCounts.get(key) ?? 0) + 1);

      const counts = targetCounts.get(key) ?? new Map<number, number>();
      counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
      targetCounts.set(key, counts);
    }
  }

  const sentenceErrors = brain.memory.sentences.map((sentence, sentenceIndex) => {
    const sequence = sequences[sentenceIndex] ?? [];
    let minimumTotal = 0;
    let count = 0;

    for (let index = 1; index < sequence.length; index++) {
      const targetId = sequence[index];

      if (targetId === undefined) {
        continue;
      }

      const contextIds = sequence.slice(
        Math.max(0, index - brain.model.contextSize),
        index,
      );
      const key = contextIds.join(",");
      const share =
        (targetCounts.get(key)?.get(targetId) ?? 0) /
        (contextCounts.get(key) ?? 1);

      minimumTotal += 1 - share;
      count += 1;
    }

    return {
      sentence,
      error: languageSentenceError(brain, sentence),
      minimumError: count === 0 ? 0 : minimumTotal / count,
    };
  });

  const worstError = sentenceErrors.reduce(
    (worst, item) => Math.max(worst, item.error),
    0,
  );
  const worstMinimumError = sentenceErrors.reduce(
    (worst, item) => Math.max(worst, item.minimumError),
    0,
  );

  return {
    passed: sentenceErrors.every(
      (item) => item.error <= item.minimumError + targetTolerance,
    ),
    worstError,
    worstMinimumError,
    sentenceErrors,
  };
}

export function languageGrowthReport(
  brain: LanguageBrain,
): LanguageGrowthReport {
  return {
    tokens: brain.vocabulary.tokens.length,
    sentences: brain.memory.sentences.length,
    hiddenNeurons: brain.model.network.hiddenNeurons.length,
    outputNeurons: brain.model.network.outputNeurons.length,
    contextSize: brain.model.contextSize,
    embeddingVectors: brain.model.embedding.vectors.length,
    embeddingDimension: brain.model.embedding.vectors[0]?.length ?? 0,
    error: languageBrainError(brain),
  };
}

export function trainLanguageBrainRoutine(
  brain: LanguageBrain,
  learningRate: number,
  epochsPerRound: number,
  targetError: number,
  growthStep: number,
  maximumRounds: number,
): LanguageTrainingRoutineResult {
  ensureLanguageModelVocabulary(brain.model, brain.vocabulary);

  const hiddenBefore = brain.model.network.hiddenNeurons.length;
  const errorBefore = languageBrainError(brain);

  let proof = languageForgettingProof(brain, targetError);
  let rounds = 0;
  let grew = false;
  let stalledRounds = 0;
  let previousWorstError = proof.worstError;

  while (!proof.passed && rounds < maximumRounds) {
    trainLanguageBrainWithEmbeddingsRound(brain, learningRate, epochsPerRound);
    rounds += 1;

    proof = languageForgettingProof(brain, targetError);

    if (proof.worstError >= previousWorstError * 0.99) {
      stalledRounds += 1;
    } else {
      stalledRounds = 0;
    }

    previousWorstError = proof.worstError;

    if (!proof.passed && stalledRounds >= 3) {
      growLanguageHiddenNeurons(
        brain,
        brain.model.network.hiddenNeurons.length + growthStep,
      );
      grew = true;
      stalledRounds = 0;
    }
  }

  return {
    rounds,
    grew,
    hiddenBefore,
    hiddenAfter: brain.model.network.hiddenNeurons.length,
    errorBefore,
    errorAfter: languageBrainError(brain),
    proof,
  };
}