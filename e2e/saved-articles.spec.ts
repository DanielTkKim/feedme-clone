import { expect, test } from "@playwright/test";

// 로그인 상태(저장, 목록, 상세, 삭제)는 계정이 필요해 단위 테스트와 수동 런타임 검증이 맡는다.
// 여기서는 로그아웃 상태의 동작만 고정한다.

const RESULT = {
  ok: true,
  title: "에러를 다루는 세 가지 방법",
  author: "김지훈",
  domain: "blog.example.com",
  sourceUrl: "https://blog.example.com/a",
  markdown: "## 본문",
};

test("로그아웃 상태의 결과에는 저장 버튼 대신 로그인 안내가 보이고 내보내기는 동작한다 (기준 6)", async ({ page }) => {
  await page.route("**/api/convert", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(RESULT) }),
  );
  await page.goto("/");
  await page.getByLabel("웹 페이지 URL").fill("https://blog.example.com/a");
  await page.getByRole("button", { name: "변환", exact: true }).click();
  await expect(page.getByText(RESULT.title)).toBeVisible();
  await expect(page.getByRole("button", { name: "저장", exact: true })).toHaveCount(0);
  await expect(page.getByText("로그인하면 저장할 수 있습니다")).toBeVisible();
  await expect(page.getByTestId("export-bar").getByRole("link", { name: "로그인" })).toBeVisible();
  await expect(page.getByRole("button", { name: "복사하기" })).toBeEnabled();
  await expect(page.getByRole("button", { name: ".md 다운로드" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Claude로 열기" })).toBeEnabled();
});

test("로그아웃 상태에서는 상단 바에 저장한 글 링크가 없고, 목록·상세 주소는 로그인으로 보낸다 (기준 7)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "저장한 글" })).toHaveCount(0);

  await page.goto("/saved");
  await expect(page).toHaveURL(/\/auth\/login\?next=%2Fsaved$/);

  await page.goto("/saved/00000000-0000-0000-0000-000000000000");
  await expect(page).toHaveURL(/\/auth\/login\?next=%2Fsaved%2F00000000-0000-0000-0000-000000000000$/);
});
