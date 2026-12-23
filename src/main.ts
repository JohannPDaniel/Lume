import { createAI, saveWeights, stepAI, trainAI } from "./ai.ts";

const ai = await createAI(2, "data/memory.jsonl", "data/weights.json");

const training = await trainAI(ai, "data/examples.json", 0.1, 1000);
console.log(training);

const filePath = process.argv[2];

if (filePath === undefined) {
  throw new Error("Informe o caminho do arquivo.");
}

const content = process.argv[3];

const toolInput =
  content === undefined ? { path: filePath } : { path: filePath, content };

const actionResult = await stepAI(ai, toolInput);

console.log(actionResult.action);
console.log(actionResult.result);
console.log(ai.memory.entries.length);
console.log(ai.memory.entries.at(-1));

await saveWeights(ai);

console.log("pesos guardados");
