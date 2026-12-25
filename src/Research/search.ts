import { researchUrl } from "./research.ts";

export type ResearchSearchResult = {
  title: string;
  description: string;
  url: string;
};

export type ResearchedSource = {
  title: string;
  description: string;
  url: string;
  text: string;
};

export function buildWikipediaSearchUrl(
  question: string,
  limit: number,
): string {
  const safeLimit = Math.max(1, Math.min(10, limit));
  const url = new URL("https://pt.wikipedia.org/w/api.php");

  url.searchParams.set("action", "opensearch");
  url.searchParams.set("search", question);
  url.searchParams.set("limit", String(safeLimit));
  url.searchParams.set("namespace", "0");
  url.searchParams.set("format", "json");

  return url.toString();
}

export function parseWikipediaSearchResults(
  data: unknown,
): ResearchSearchResult[] {
  if (!Array.isArray(data)) {
    return [];
  }

  const titles = Array.isArray(data[1]) ? data[1] : [];
  const descriptions = Array.isArray(data[2]) ? data[2] : [];
  const urls = Array.isArray(data[3]) ? data[3] : [];

  const results: ResearchSearchResult[] = [];

  for (let index = 0; index < titles.length; index++) {
    const title = titles[index];
    const description = descriptions[index];
    const url = urls[index];

    if (typeof title !== "string" || typeof url !== "string") {
      continue;
    }

    results.push({
      title,
      description: typeof description === "string" ? description : "",
      url,
    });
  }

  return results;
}

export async function searchWikipedia(
  question: string,
  limit: number,
): Promise<ResearchSearchResult[]> {
  const url = buildWikipediaSearchUrl(question, limit);

  const response = await fetch(url, {
    headers: {
      "user-agent": "LumeResearch/0.1",
    },
  });

  if (!response.ok) {
    throw new Error(
      `Busca falhou com status ${response.status} para: ${question}`,
    );
  }

  const data: unknown = await response.json();

  return parseWikipediaSearchResults(data);
}

export async function researchQuestionOnWikipedia(
  question: string,
  limit: number,
): Promise<ResearchedSource[]> {
  const results = await searchWikipedia(question, limit);
  const sources: ResearchedSource[] = [];
  let failures = 0;

  for (const result of results) {
    try {
      const page = await researchUrl(result.url);

      sources.push({
        title: result.title,
        description: result.description,
        url: page.url,
        text: page.text,
      });
    } catch {
      failures += 1;
    }
  }

  if (results.length > 0 && sources.length === 0) {
    throw new Error(
      `Nenhuma fonte pôde ser lida para: ${question} (${failures} falhas)`,
    );
  }

  return sources;
}
