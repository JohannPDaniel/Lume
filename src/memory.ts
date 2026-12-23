import { appendFile, readFile } from "node:fs/promises";
import type { ToolInput } from "./tools.ts";

export type MemoryEntry = {
  readonly action: string;
  readonly input: ToolInput;
  readonly result: string;
  readonly ok?: boolean;
  readonly createdAt: string;
};

export type Memory = {
  entries: MemoryEntry[];
};

export function createMemory(): Memory {
  return { entries: [] };
}

export function remember(
  memory: Memory,
  action: string,
  input: ToolInput,
  result: string,
  ok: boolean,
): MemoryEntry {
  const entry: MemoryEntry = {
    action,
    input: { ...input },
    result,
    ok,
    createdAt: new Date().toISOString(),
  };
  memory.entries.push(entry);
  return entry;
}

export async function saveMemoryEntry(
  entry: MemoryEntry,
  path: string,
): Promise<void> {
  let prefix = "";

  try {
    const text = await readFile(path, "utf8");

    if (text !== "" && !text.endsWith("\n")) {
      prefix = "\n";
    }
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;

    if (code !== "ENOENT") {
      throw error;
    }
  }

  await appendFile(path, `${prefix}${JSON.stringify(entry)}\n`, "utf8");
}

export async function loadMemory(path: string): Promise<Memory> {
  let text: string;

  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return createMemory();
    }

    throw error;
  }

  const entries = text
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line) as MemoryEntry);

  return { entries };
}

export function lastAttemptFailed(memory: Memory, path: string): number {
  for (let index = memory.entries.length - 1; index >= 0; index--) {
    const entry = memory.entries[index];

    if (entry === undefined) {
      continue;
    }

    if (entry.input.path === path) {
      return entry.ok ? 0 : 1;
    }
  }

  return 0;
}
