import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import { SaveAction } from "@/components/save-action";
import { fakeSupabase } from "@/test/fake-supabase";

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMock }));
const current = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => current.client }));

const article = {
  title: "에러를 다루는 세 가지 방법",
  author: "김지훈",
  sourceUrl: "https://blog.example.com/a",
  domain: "blog.example.com",
  markdown: "## 본문",
};

beforeEach(() => {
  toastMock.success.mockClear();
  toastMock.error.mockClear();
});

test("저장하면 완료 알림이 뜨고 버튼이 저장됨(비활성)으로 바뀐다 (기준 1)", async () => {
  const fake = fakeSupabase();
  current.client = fake.client;
  const user = userEvent.setup();
  render(<SaveAction signedIn article={article} />);
  await user.click(screen.getByRole("button", { name: "저장" }));
  expect(toastMock.success).toHaveBeenCalledWith("저장했습니다", expect.anything());
  expect(await screen.findByRole("button", { name: "저장됨" })).toBeDisabled();
  expect(fake.rows).toHaveLength(1);
});

test("제목, 저자, 원본 주소, 도메인, 본문, 저장 시각을 보낸다 (기준 3, 5)", async () => {
  const fake = fakeSupabase();
  current.client = fake.client;
  const user = userEvent.setup();
  render(<SaveAction signedIn article={article} />);
  await user.click(screen.getByRole("button", { name: "저장" }));
  const sent = fake.calls.upserts[0];
  expect(sent).toMatchObject({
    title: article.title,
    author: article.author,
    source_url: article.sourceUrl,
    domain: article.domain,
    markdown: article.markdown,
  });
  expect(Number.isNaN(Date.parse(String(sent.saved_at)))).toBe(false);
});

test("이미 저장한 URL을 다시 저장하면 항목을 늘리지 않고 갱신 알림을 구분해 보인다 (기준 5)", async () => {
  const fake = fakeSupabase({
    rows: [{ id: "old", source_url: article.sourceUrl, title: "옛 제목", markdown: "옛 본문" }],
  });
  current.client = fake.client;
  const user = userEvent.setup();
  render(<SaveAction signedIn article={article} />);
  await user.click(screen.getByRole("button", { name: "저장" }));
  expect(toastMock.success).toHaveBeenCalledWith(
    "이미 저장한 글을 최신 내용으로 갱신했습니다",
    expect.anything(),
  );
  expect(fake.rows).toHaveLength(1);
  expect(fake.rows[0]).toMatchObject({ id: "old", title: article.title, markdown: article.markdown });
});

test("저장에 실패하면 실패 알림을 보이고 저장 버튼이 그대로 남는다 (기준 11)", async () => {
  current.client = fakeSupabase({ fail: "upsert" }).client;
  const user = userEvent.setup();
  render(<SaveAction signedIn article={article} />);
  await user.click(screen.getByRole("button", { name: "저장" }));
  expect(toastMock.error).toHaveBeenCalledWith("저장하지 못했습니다. 잠시 후 다시 시도하세요.");
  expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
  expect(toastMock.success).not.toHaveBeenCalled();
});

test("조회 단계에서 실패해도 실패 알림을 보이고 버튼이 남는다 (기준 11)", async () => {
  current.client = fakeSupabase({ fail: "select" }).client;
  const user = userEvent.setup();
  render(<SaveAction signedIn article={article} />);
  await user.click(screen.getByRole("button", { name: "저장" }));
  expect(toastMock.error).toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "저장" })).toBeEnabled();
});

test("로그아웃 상태에서는 저장 버튼 대신 로그인 안내와 링크가 보인다 (기준 6)", () => {
  render(<SaveAction signedIn={false} article={article} />);
  expect(screen.queryByRole("button", { name: "저장" })).toBeNull();
  expect(screen.getByText(/로그인하면 저장할 수 있습니다/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/auth/login");
});
