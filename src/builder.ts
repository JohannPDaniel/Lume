import { createAI, saveWeights, trainAI } from "./ai.ts";

const ai = await createAI(2, "data/memory.jsonl", "data/weights.json");

const training = await trainAI(ai, "data/examples.json", 0.1, 1000);
console.log(training);
console.log(ai.memory.entries.length);

await saveWeights(ai);
console.log("pesos guardados");