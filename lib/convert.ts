import { Defuddle } from "defuddle/node";
import { JSDOM, VirtualConsole } from "jsdom";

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
  // 스크립트를 실행하지 않고, 페이지의 CSS 파싱 경고를 서버 로그에 남기지 않는다.
  const dom = new JSDOM(html, { url, virtualConsole: new VirtualConsole() });
  let result;
  try {
    result = await Defuddle(dom.window.document, url, { markdown: true });
  } finally {
    dom.window.close();
  }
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
