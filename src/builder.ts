import { createAI, saveSeed, saveWeights, trainAI } from "./ai.ts";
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

await saveWeights(ai);
console.log("pesos guardados");

if (process.argv.includes("--seed")) {
  await saveSeed(ai, config.weightsSeedPath, config.memorySeedPath);
  console.log("foto pronta atualizada");
}
