import { trainHiddenNetwork } from "../Brain/network.ts";
import type { LanguageBrain } from "./languageBrain.ts";
import { buildNextTokenExamples, nextTokenProbabilities } from "./model.ts";
import { encodeKnownText } from "./vocabulary.ts";

export type LanguageTrainingReport = {
  before: number;
  after: number;
  rounds: number;
  reachedTarget: boolean;
};

export function languageSentenceError(
  brain: LanguageBrain,
  sentence: string,
): number {
  const sequence = [1, ...encodeKnownText(brain.vocabulary, sentence), 2];
  
  let totalError = 0;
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
    const probabilities = nextTokenProbabilities(brain.model, contextIds);

    totalError += 1 - (probabilities[targetId] ?? 0);
    count++;
  }

  return count === 0 ? 1 : totalError / count;
}

export function languageBrainError(brain: LanguageBrain): number {
  if (brain.memory.sentences.length === 0) {
    return 1;
  }

  const totalError = brain.memory.sentences.reduce(
    (sum, sentence) => sum + languageSentenceError(brain, sentence),
    0,
  );

  return totalError / brain.memory.sentences.length;
}

export function trainLanguageBrainRound(
  brain: LanguageBrain,
  learningRate: number,
  epochs: number,
): number {
  const examples = brain.memory.sentences.flatMap((sentence) =>
    buildNextTokenExamples(
      brain.model,
      brain.vocabulary,
      sentence,
      brain.model.contextSize,
    ),
  );

  if (examples.length === 0) {
    return languageBrainError(brain);
  }

  trainHiddenNetwork(brain.model.network, examples, learningRate, epochs);

  return languageBrainError(brain);
}

export function trainLanguageBrainUntil(
  brain: LanguageBrain,
  targetError: number,
  learningRate: number,
  epochsPerRound: number,
  maxRounds: number,
): LanguageTrainingReport {
  const before = languageBrainError(brain);
  let after = before;
  let rounds = 0;

  while (after > targetError && rounds < maxRounds) {
    after = trainLanguageBrainRound(brain, learningRate, epochsPerRound);
    rounds++;
  }

  return {
    before,
    after,
    rounds,
    reachedTarget: after <= targetError,
  };
}