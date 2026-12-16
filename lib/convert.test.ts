// @vitest-environment node
import { describe, expect, test } from "vitest";

import { htmlToMarkdown } from "@/lib/convert";

const para = "본문 문장입니다. ".repeat(40);

describe("htmlToMarkdown", () => {
  test("본문만 Markdown으로 뽑고 제목과 저자를 돌려준다", async () => {
    const html = `<html><head><title>제목</title><meta name="author" content="김지훈"></head>
      <body><nav>메뉴메뉴</nav><article><h1>제목</h1><h2>소제목</h2><p>${para}</p></article></body></html>`;
    const r = await htmlToMarkdown(html, "https://example.com/a");
    expect(r.title).toBe("제목");
    expect(r.author).toBe("김지훈");
    expect(r.domain).toBe("example.com");
    expect(r.markdown).toContain("## 소제목");
    expect(r.markdown).toContain("본문 문장입니다.");
    expect(r.markdown).not.toContain("메뉴메뉴");
  });

  test("저자가 없으면 빈 문자열이다", async () => {
    const html = `<html><head><title>T</title></head><body><article><p>${para}</p></article></body></html>`;
    const r = await htmlToMarkdown(html, "https://example.com/a");
    expect(r.author).toBe("");
  });

  test("제목이 없으면 도메인을 제목으로 쓴다", async () => {
    const html = `<html><body><article><p>${para}</p></article></body></html>`;
    const r = await htmlToMarkdown(html, "https://example.com/a");
    expect(r.title).toBe("example.com");
  });

  test("본문이 비어 있으면 empty 오류", async () => {
    await expect(
      htmlToMarkdown("<html><body></body></html>", "https://example.com/"),
    ).rejects.toMatchObject({ code: "empty" });
  });
});
