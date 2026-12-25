export type ResearchPage = {
  url: string;
  title: string;
  text: string;
};

function isLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (host === "localhost" || host.endsWith(".local")) {
    return true;
  }

  if (host.includes(":")) {
    return (
      host === "::1" ||
      host.startsWith("fe8") ||
      host.startsWith("fe9") ||
      host.startsWith("fea") ||
      host.startsWith("feb") ||
      host.startsWith("fc") ||
      host.startsWith("fd")
    );
  }

  const parts = host.split(".").map(Number);

  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part))) {
    return false;
  }

  const first = parts[0] ?? -1;
  const second = parts[1] ?? -1;

  return (
    first === 0 ||
    first === 10 ||
    first === 127 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    (first === 169 && second === 254)
  );
}

export function normalizeResearchUrl(rawUrl: string): string {
  const trimmedUrl = rawUrl.trim();
  const urlWithProtocol = /^https?:\/\//i.test(trimmedUrl)
    ? trimmedUrl
    : `https://${trimmedUrl}`;

  const url = new URL(urlWithProtocol);

  if (isLocalHostname(url.hostname)) {
    throw new Error(`Endereço local não permitido na pesquisa: ${rawUrl}`);
  }

  return url.toString();
}

export function extractResearchTitle(html: string): string {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch?.[1] ?? "";

  return rawTitle
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractReadableText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(new RegExp("<" + "svg[\\s\\S]*?<\\/" + "svg>", "gi"), " ")
    .replace(/<head[\s\S]*?<\/head>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export async function researchUrl(rawUrl: string): Promise<ResearchPage> {
  const url = normalizeResearchUrl(rawUrl);

  const response = await fetch(url, {
    headers: {
      "user-agent": "LumeResearch/0.1",
    },
  });

  if (!response.ok) {
    throw new Error(`Pesquisa falhou com status ${response.status} em ${url}`);
  }

  const contentType = response.headers.get("content-type") ?? "";

  if (
    !contentType.includes("text/html") &&
    !contentType.includes("text/plain")
  ) {
    throw new Error(`Página não é texto legível: ${contentType}`);
  }

  const html = await response.text();

  return {
    url: response.url || url,
    title: extractResearchTitle(html),
    text: extractReadableText(html),
  };
}
