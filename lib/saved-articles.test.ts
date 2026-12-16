import { expect, test } from "vitest";

import { formatSavedDate } from "@/lib/saved-articles";

test("저장한 날짜는 한국어 날짜 표기로 보인다", () => {
  expect(formatSavedDate("2026-12-16T05:00:00Z")).toBe("2026. 12. 16.");
});

test("날짜는 한국 시간 기준이다 (UTC 전날 오후는 한국에서 다음 날)", () => {
  expect(formatSavedDate("2026-12-15T16:00:00Z")).toBe("2026. 12. 16.");
});
