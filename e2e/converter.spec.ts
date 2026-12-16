import { expect, test, type Page } from "@playwright/test";

import { LLM_SERVICES } from "../lib/llm-links";

const SHORT = {
  ok: true,
  title: "에러를 다루는 세 가지 방법",
  author: "김지훈",
  domain: "blog.example.com",
  sourceUrl: "https://blog.example.com/a",
  markdown: "## 경계를 나눠서 잡기\n\n화면 전체가 하얗게 사라지는 일을 막습니다.",
};
const LONG = {
  ...SHORT,
  title: "긴 글",
  author: "",
  markdown: "가".repeat(LLM_SERVICES.claude.maxUrlLength),
};

async function mockConvert(page: Page, body: object, status = 200) {
  await page.route("**/api/convert", (route) =>
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) }),
  );
}

async function convert(page: Page, url = "https://blog.example.com/a") {
  await page.goto("/");
  await page.getByLabel("웹 페이지 URL").fill(url);
  await page.getByRole("button", { name: "변환", exact: true }).click();
}

test("결과: 제목, 저자, 본문이 보이고 내보내기 영역이 본문 위에 있다 (기준 1, 2)", async ({ page }) => {
  await mockConvert(page, SHORT);
  await convert(page);
  await expect(page.getByText(SHORT.title)).toBeVisible();
  await expect(page.getByText("김지훈")).toBeVisible();
  await expect(page.getByRole("heading", { name: "경계를 나눠서 잡기" })).toBeVisible();
  const bar = await page.getByTestId("export-bar").boundingBox();
  const body = await page.getByTestId("markdown-view").boundingBox();
  expect(bar!.y).toBeLessThan(body!.y);
});

test("저자가 없으면 저자 표시가 없다 (기준 2)", async ({ page }) => {
  await mockConvert(page, { ...SHORT, author: "" });
  await convert(page);
  await expect(page.getByText(SHORT.title)).toBeVisible();
  await expect(page.getByText("김지훈")).toHaveCount(0);
});

test("지우기 버튼은 입력이 있을 때만 보이고 모두 초기화한다 (기준 3, 6)", async ({ page }) => {
  await mockConvert(page, SHORT);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "지우기" })).toHaveCount(0);
  await convert(page);
  await page.getByRole("button", { name: "직접 입력" }).click();
  await page.getByLabel("직접 입력 프롬프트").fill("핵심만");
  await page.getByRole("button", { name: "지우기" }).click();
  await expect(page.getByLabel("웹 페이지 URL")).toHaveValue("");
  await expect(page.getByText("변환할 페이지의 URL을 입력하세요")).toBeVisible();
  await expect(page.getByText(SHORT.title)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "지우기" })).toHaveCount(0);
  // 다시 변환하면 프롬프트 선택이 비어 있다
  await page.getByLabel("웹 페이지 URL").fill("https://blog.example.com/a");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "직접 입력" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByLabel("직접 입력 프롬프트")).toHaveCount(0);
});

test("새로 변환하면 직접 입력 값이 비워진다 (기준 6)", async ({ page }) => {
  await mockConvert(page, SHORT);
  await convert(page);
  await page.getByRole("button", { name: "직접 입력" }).click();
  await page.getByLabel("직접 입력 프롬프트").fill("핵심만");
  await page.getByRole("button", { name: "변환", exact: true }).click();
  await expect(page.getByText(SHORT.title)).toBeVisible();
  await page.getByRole("button", { name: "직접 입력" }).click();
  await expect(page.getByLabel("직접 입력 프롬프트")).toHaveValue("");
});

test("복사하기는 프롬프트 없이 Markdown만 복사한다 (기준 4)", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await mockConvert(page, SHORT);
  await convert(page);
  await page.getByRole("button", { name: "요약해줘" }).click();
  await page.getByRole("button", { name: "복사하기" }).click();
  await expect(page.getByText("Markdown을 클립보드에 복사했습니다")).toBeVisible();
  // Windows 클립보드는 줄바꿈을 \r\n으로 바꿔 돌려준다.
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replace(/\r\n/g, "\n")).toBe(SHORT.markdown);
});

test(".md 다운로드는 제목 기반 파일명에 같은 내용을 담는다 (기준 5)", async ({ page }) => {
  await mockConvert(page, SHORT);
  await convert(page);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: ".md 다운로드" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe(`${SHORT.title}.md`);
  const stream = await download.createReadStream();
  let text = "";
  for await (const chunk of stream) text += chunk;
  expect(text).toBe(SHORT.markdown);
});

test("열기는 새 탭에서 프롬프트, 빈 줄, Markdown을 쿼리로 넘긴다 (기준 7)", async ({ page, context }) => {
  await mockConvert(page, SHORT);
  await context.route(/claude\.ai/, (route) => route.fulfill({ body: "ok" }));
  await convert(page);
  await page.getByRole("button", { name: "쉽게 설명해줘" }).click();
  const [popup] = await Promise.all([
    context.waitForEvent("page"),
    page.getByRole("button", { name: "Claude로 열기" }).click(),
  ]);
  const url = new URL(popup.url());
  expect(url.origin + url.pathname).toBe("https://claude.ai/new");
  expect(url.searchParams.get("q")).toBe(`쉽게 설명해줘\n\n${SHORT.markdown}`);
});

test("긴 글은 열기가 막히고 복사·다운로드는 동작한다 (기준 8)", async ({ page }) => {
  await mockConvert(page, LONG);
  await convert(page);
  await expect(page.getByRole("button", { name: "Claude로 열기" })).toBeDisabled();
  await expect(
    page.getByText("글이 길어 바로 열 수 없습니다. 복사하기나 .md 다운로드를 이용하세요."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "복사하기" })).toBeEnabled();
  await expect(page.getByRole("button", { name: ".md 다운로드" })).toBeEnabled();
});

test("오류 문구가 보이고 입력값이 남는다 (기준 11)", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel("웹 페이지 URL");

  await input.fill("example.com");
  await page.keyboard.press("Enter");
  await expect(page.locator(`[data-slot="alert"]`)).toContainText("올바른 URL이 아닙니다");
  await expect(page.locator(`[data-slot="alert"]`)).toContainText("http:// 또는 https://로 시작하는 주소를 입력하세요.");
  await expect(input).toHaveValue("example.com");

  for (const [status, code, title, desc] of [
    [502, "fetch", "페이지를 가져오지 못했습니다", "주소가 맞는지, 로그인이 필요한 페이지는 아닌지 확인한 뒤 다시 시도하세요."],
    [422, "empty", "본문을 찾지 못했습니다", "이 페이지에서는 읽을 만한 본문을 추출하지 못했습니다."],
  ] as const) {
    await page.unroute("**/api/convert");
    await mockConvert(page, { ok: false, code }, status);
    await input.fill("https://blog.example.com/x");
    await page.keyboard.press("Enter");
    await expect(page.locator(`[data-slot="alert"]`)).toContainText(title);
    await expect(page.locator(`[data-slot="alert"]`)).toContainText(desc);
    await expect(input).toHaveValue("https://blog.example.com/x");
  }
});

test("내부 주소는 가져오지 않고 내부 주소 오류를 보인다 (기준 10)", async ({ page }) => {
  await page.goto("/");
  for (const url of [
    "http://localhost:3000",
    "http://127.0.0.1",
    "http://10.0.0.1/x",
    "http://192.168.0.1",
    "http://169.254.169.254/latest/meta-data",
  ]) {
    await page.getByLabel("웹 페이지 URL").fill(url);
    await page.keyboard.press("Enter");
    await expect(page.locator(`[data-slot="alert"]`)).toContainText("이 주소는 변환할 수 없습니다");
    await expect(page.locator(`[data-slot="alert"]`)).toContainText(
      "localhost나 사내망 같은 내부 주소는 가져오지 않습니다.",
    );
  }
});

test("다크모드 토글은 새로고침 후에도 유지된다 (기준 12)", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "다크모드 전환" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "다크모드 전환" }).click();
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test.describe("저장된 선택이 없으면 시스템 설정을 따른다 (기준 12)", () => {
  test.use({ colorScheme: "dark" });
  test("시스템이 다크면 다크", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/dark/);
  });
});

test.describe("390px 폭 (기준 13)", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test("입력과 변환 버튼이 세로로 쌓이고 내보내기 동작이 모두 눌린다", async ({ page }) => {
    await mockConvert(page, SHORT);
    await convert(page);
    const input = await page.getByLabel("웹 페이지 URL").boundingBox();
    const button = await page.getByRole("button", { name: "변환", exact: true }).boundingBox();
    expect(button!.y).toBeGreaterThan(input!.y + input!.height - 1);
    for (const name of ["복사하기", ".md 다운로드", "요약해줘", "한국어로 번역해줘", "쉽게 설명해줘", "직접 입력", "Claude로 열기"]) {
      const el = page.getByRole("button", { name });
      await el.scrollIntoViewIfNeeded();
      await expect(el).toBeVisible();
      const box = await el.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    }
  });
});

test("변환 중에 지우기를 누르면 늦게 온 응답이 화면을 되살리지 않는다 (기준 3)", async ({ page }) => {
  await page.route("**/api/convert", async (route) => {
    await new Promise((r) => setTimeout(r, 800));
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(SHORT) });
  });
  await convert(page);
  await expect(page.getByTestId("loading")).toBeVisible();
  await page.getByRole("button", { name: "지우기" }).click();
  await page.waitForTimeout(1200);
  await expect(page.getByLabel("웹 페이지 URL")).toHaveValue("");
  await expect(page.getByText(SHORT.title)).toHaveCount(0);
  await expect(page.getByText("변환할 페이지의 URL을 입력하세요")).toBeVisible();
});
