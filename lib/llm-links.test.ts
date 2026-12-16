import { describe, expect, test } from "vitest";

import {
  LLM_SERVICES,
  buildMessage,
  buildOpenUrl,
  canOpen,
  toFileName,
} from "@/lib/llm-links";

describe("buildMessage", () => {
  test("프롬프트가 있으면 빈 줄을 두고 Markdown을 잇는다", () => {
    expect(buildMessage("요약해줘", "# 글")).toBe("요약해줘\n\n# 글");
  });
  test("프롬프트가 없거나 공백이면 Markdown만 쓴다", () => {
    expect(buildMessage("", "# 글")).toBe("# 글");
    expect(buildMessage("  ", "# 글")).toBe("# 글");
  });
});

describe("buildOpenUrl", () => {
  test("서비스별 주소에 인코딩된 쿼리를 붙인다", () => {
    const u = new URL(buildOpenUrl("claude", "요약해줘", "a&b"));
    expect(u.origin + u.pathname).toBe("https://claude.ai/new");
    expect(u.searchParams.get("q")).toBe("요약해줘\n\na&b");
    const g = new URL(buildOpenUrl("chatgpt", "", "x"));
    expect(g.origin).toBe("https://chatgpt.com");
    expect(g.searchParams.get("q")).toBe("x");
  });
});

describe("canOpen", () => {
  test("한계 이하는 열 수 있고 넘으면 못 연다", () => {
    const limit = LLM_SERVICES.chatgpt.maxUrlLength;
    expect(canOpen("chatgpt", "", "a".repeat(100))).toBe(true);
    const room = limit - LLM_SERVICES.chatgpt.base.length;
    expect(canOpen("chatgpt", "", "a".repeat(room))).toBe(true);
    expect(canOpen("chatgpt", "", "a".repeat(room + 1))).toBe(false);
  });
  test("한글은 인코딩된 길이로 판단한다", () => {
    const room = LLM_SERVICES.chatgpt.maxUrlLength - LLM_SERVICES.chatgpt.base.length;
    // 한글 한 글자는 인코딩 후 9자
    expect(canOpen("chatgpt", "", "가".repeat(Math.floor(room / 9)))).toBe(true);
    expect(canOpen("chatgpt", "", "가".repeat(Math.floor(room / 9) + 1))).toBe(false);
  });
});

describe("toFileName", () => {
  test("제목 기반이고 금지 문자는 뺀다", () => {
    expect(toFileName('A/B: "C"?')).toBe("AB C.md");
  });
  test("비면 page.md", () => {
    expect(toFileName(" / ")).toBe("page.md");
  });
});
