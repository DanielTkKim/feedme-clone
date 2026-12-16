// @vitest-environment node
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { beforeEach, describe, expect, test, vi } from "vitest";

type Reply = { status: number; headers?: Record<string, string>; body?: string };
const replies: Reply[] = [];
const requested: string[] = [];

vi.mock("node:https", () => ({
  default: {
    request: (url: URL, _opts: unknown, cb: (res: Readable) => void) => {
      requested.push(url.href);
      const req = Object.assign(new EventEmitter(), {
        end() {
          const r = replies.shift() ?? { status: 500 };
          const res = Object.assign(Readable.from([Buffer.from(r.body ?? "")]), {
            statusCode: r.status,
            headers: r.headers ?? {},
          });
          cb(res);
        },
        destroy() {},
      });
      return req;
    },
  },
}));

import { fetchPage } from "@/lib/fetch-page";

beforeEach(() => {
  replies.length = 0;
  requested.length = 0;
});

describe("fetchPage 리디렉션", () => {
  test.each([
    "http://127.0.0.1/admin",
    "http://169.254.169.254/latest/meta-data",
    "http://10.0.0.5/",
    "http://192.168.0.1/",
    "http://localhost:3000/",
  ])("%s로 리디렉션되면 internal이고 따라가지 않는다", async (location) => {
    replies.push({ status: 302, headers: { location } });
    await expect(fetchPage("https://example.com/")).rejects.toMatchObject({
      code: "internal",
    });
    expect(requested).toEqual(["https://example.com/"]);
  });

  test("공개 주소로의 리디렉션은 따라가 HTML을 돌려준다", async () => {
    replies.push({ status: 301, headers: { location: "/next" } });
    replies.push({
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
      body: "<p>안녕</p>",
    });
    const page = await fetchPage("https://example.com/a");
    expect(page.html).toBe("<p>안녕</p>");
    expect(page.finalUrl.href).toBe("https://example.com/next");
  });

  test("리디렉션이 끝없이 이어지면 fetch 오류", async () => {
    for (let i = 0; i < 10; i++) {
      replies.push({ status: 302, headers: { location: "/loop" } });
    }
    await expect(fetchPage("https://example.com/")).rejects.toMatchObject({
      code: "fetch",
    });
  });

  test("4xx와 HTML이 아닌 응답은 fetch 오류", async () => {
    replies.push({ status: 404 });
    await expect(fetchPage("https://example.com/")).rejects.toMatchObject({
      code: "fetch",
    });
    replies.push({ status: 200, headers: { "content-type": "image/png" } });
    await expect(fetchPage("https://example.com/")).rejects.toMatchObject({
      code: "fetch",
    });
  });
});
