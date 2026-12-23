import { createAI, saveWeights, trainAI } from "./ai.ts";
import { config } from "./config.ts";

const ai = await createAI(
  config.inputCount,
  config.hiddenCount,
  config.memoryPath,
  config.weightsPath,
  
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