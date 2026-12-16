export type LlmService = "claude";

export const LLM_SERVICES: Record<
  LlmService,
  { label: string; base: string; maxUrlLength: number }
> = {
  // 한계값은 로그인한 claude.ai에서 직접 잰 값이다. docs/specs/url-to-markdown/spec.md의 "주소 길이 측정"을 본다.
  claude: { label: "Claude", base: "https://claude.ai/new?q=", maxUrlLength: 64000 },
};

/** 프롬프트, 빈 줄, Markdown 순으로 이어 붙인다. 프롬프트가 없으면 Markdown만. */
export function buildMessage(prompt: string, markdown: string): string {
  const p = prompt.trim();
  return p ? `${p}\n\n${markdown}` : markdown;
}

export function buildOpenUrl(
  service: LlmService,
  prompt: string,
  markdown: string,
): string {
  return LLM_SERVICES[service].base + encodeURIComponent(buildMessage(prompt, markdown));
}

/** 인코딩된 전체 주소 길이가 서비스 한계 안이면 true. */
export function canOpen(
  service: LlmService,
  prompt: string,
  markdown: string,
): boolean {
  return buildOpenUrl(service, prompt, markdown).length <= LLM_SERVICES[service].maxUrlLength;
}

/** 페이지 제목에서 파일명을 만든다. 파일 시스템에서 못 쓰는 문자는 뺀다. */
export function toFileName(title: string): string {
  const base = title
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();
  return `${base || "page"}.md`;
}
