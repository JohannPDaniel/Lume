import { createAI, saveSeed, saveWeights, trainAI } from "./ai.ts";

import {
  loadConfiguredLanguageBrain,
  saveConfiguredLanguageBrain,
  saveConfiguredLanguageBrainSeed,
} from "./Language/languageBrain.ts";

import {
  languageGrowthReport,
  trainLanguageBrainRoutine,
} from "./Language/routine.ts";

import { config } from "./config.ts";

const ai = await createAI(
  config.inputCount,
  config.hiddenCount,
  config.memoryPath,
  config.weightsPath,
  config.weightsSeedPath,
  config.memorySeedPath,
  process.argv.includes("--fresh"),
);

const training = await trainAI(
  ai,
  config.examplesPath,
  config.learningRate,
  config.epochs,
);

console.log(training);
console.log(ai.memory.entries.length);

if (training.errorAfter > training.errorBefore) {
  throw new Error(
    `Treino piorou o erro: ${training.errorBefore} -> ${training.errorAfter}. Pesos não guardados.`,
  );
}

await saveWeights(ai);
console.log("pesos guardados");

const languageBrain = await loadConfiguredLanguageBrain();

console.log("linguagem antes");
console.log(languageGrowthReport(languageBrain));

const languageTraining = trainLanguageBrainRoutine(
  languageBrain,
  config.languageLearningRate,
  config.languageRoutineEpochsPerRound,
  config.languageForgettingProofTolerance,
  config.languageGrowthStep,
  config.languageRoutineMaximumRounds,
);

console.log(languageTraining);

await saveConfiguredLanguageBrain(languageBrain);

console.log("linguagem depois");
console.log(languageGrowthReport(languageBrain));

if (process.argv.includes("--seed")) {
  await saveSeed(ai, config.weightsSeedPath, config.memorySeedPath);
  await saveConfiguredLanguageBrainSeed(languageBrain);
  console.log("foto pronta atualizada");
}
