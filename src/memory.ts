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

function isMemoryEntry(value: unknown): value is MemoryEntry {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const entry = value as Partial<MemoryEntry>;

  return (
    typeof entry.action === "string" &&
    typeof entry.input === "object" &&
    entry.input !== null &&
    !Array.isArray(entry.input) &&
    Object.values(entry.input).every((item) => typeof item === "string") &&
    typeof entry.result === "string" &&
    (entry.ok === undefined || typeof entry.ok === "boolean") &&
    typeof entry.createdAt === "string" &&
    !Number.isNaN(Date.parse(entry.createdAt))
  );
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
    .map((line, index) => ({ line, number: index + 1 }))
    .filter(({ line }) => line.trim() !== "")
    .map(({ line, number }) => {
      let parsed: unknown;

      try {
        parsed = JSON.parse(line);
      } catch {
        throw new Error(`Memória corrompida na linha ${number}: ${path}`);
      }

      if (!isMemoryEntry(parsed)) {
        throw new Error(
          `Entrada de memória inválida na linha ${number}: ${path}`,
        );
      }

      return parsed;
    });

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
