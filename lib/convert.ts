import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

import { ConvertError } from "@/lib/convert-error";
import { fetchPage } from "@/lib/fetch-page";

export type ConvertResult = {
  title: string;
  author: string;
  domain: string;
  sourceUrl: string;
  markdown: string;
};

/** HTML 문자열에서 본문을 추출해 Markdown으로 바꾼다. */
export async function htmlToMarkdown(
  html: string,
  url: string,
): Promise<ConvertResult> {
  // linkedom은 스크립트를 실행하지 않는다. jsdom은 Vercel 함수 런타임에서
  // 불러오지 못해 쓰지 않는다(docs/decisions/server-side-fetching.md).
  const { document } = parseHTML(html);
  const result = await Defuddle(document, url, { markdown: true });
  const markdown = (result.content ?? "").trim();
  if (!markdown) throw new ConvertError("empty");
  const domain = result.domain || new URL(url).hostname;
  return {
    title: (result.title ?? "").trim() || domain,
    author: (result.author ?? "").trim(),
    domain,
    sourceUrl: url,
    markdown,
  };
}

export async function convertUrl(input: string): Promise<ConvertResult> {
  const { html, finalUrl } = await fetchPage(input);
  return htmlToMarkdown(html, finalUrl.toString());
}
