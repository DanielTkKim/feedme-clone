import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import { SavedArticleList, type SavedItem } from "@/components/saved-article-list";
import { fakeSupabase } from "@/test/fake-supabase";

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMock }));
const current = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => current.client }));

const items: SavedItem[] = [
  { id: "1", title: "첫 글", author: "김지훈", domain: "a.example.com", saved_at: "2026-12-16T05:00:00Z" },
  { id: "2", title: "", author: "", domain: "b.example.com", saved_at: "2026-12-15T05:00:00Z" },
];

beforeEach(() => {
  toastMock.success.mockClear();
  toastMock.error.mockClear();
});

test("제목, 저자, 도메인, 저장한 날짜를 보이고 저자가 없으면 생략하며 제목이 없으면 도메인을 쓴다 (기준 2)", () => {
  current.client = fakeSupabase().client;
  render(<SavedArticleList items={items} />);
  const [first, second] = screen.getAllByRole("listitem");
  expect(within(first).getByRole("link", { name: /첫 글/ })).toHaveAttribute("href", "/saved/1");
  expect(within(first).getByText("김지훈")).toBeInTheDocument();
  expect(within(first).getByText("a.example.com")).toBeInTheDocument();
  expect(within(first).getByText("2026. 12. 16.")).toBeInTheDocument();
  expect(within(second).getByRole("link", { name: /b\.example\.com/ })).toHaveAttribute("href", "/saved/2");
  expect(second).toHaveTextContent(/^b\.example\.comb\.example\.com2026\. 12\. 15\.삭제$/);
});

test("저장한 글이 없으면 빈 상태 안내와 변환 화면 링크를 보인다 (기준 8)", () => {
  current.client = fakeSupabase().client;
  render(<SavedArticleList items={[]} />);
  expect(screen.getByText("아직 저장한 글이 없습니다")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /변환/ })).toHaveAttribute("href", "/");
});

test("삭제는 확인 창에서 취소하면 아무것도 지워지지 않는다 (기준 9)", async () => {
  const fake = fakeSupabase({ rows: [{ id: "1" }, { id: "2" }] });
  current.client = fake.client;
  const user = userEvent.setup();
  render(<SavedArticleList items={items} />);
  await user.click(screen.getAllByRole("button", { name: "삭제" })[0]);
  expect(await screen.findByText("이 글을 삭제할까요? 되돌릴 수 없습니다.")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "취소" }));
  expect(fake.calls.deletedIds).toEqual([]);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

test("삭제를 확인하면 지워지고 목록에서 사라지며 삭제 알림이 뜬다 (기준 9)", async () => {
  const fake = fakeSupabase({ rows: [{ id: "1" }, { id: "2" }] });
  current.client = fake.client;
  const user = userEvent.setup();
  render(<SavedArticleList items={items} />);
  await user.click(screen.getAllByRole("button", { name: "삭제" })[0]);
  await user.click(await screen.findByRole("button", { name: "삭제하기" }));
  expect(fake.calls.deletedIds).toEqual(["1"]);
  expect(await screen.findAllByRole("listitem")).toHaveLength(1);
  expect(screen.queryByText("첫 글")).toBeNull();
  expect(toastMock.success).toHaveBeenCalledWith("삭제했습니다");
});

test("삭제에 실패하면 항목이 남고 실패 알림이 뜬다", async () => {
  current.client = fakeSupabase({ fail: "delete" }).client;
  const user = userEvent.setup();
  render(<SavedArticleList items={items} />);
  await user.click(screen.getAllByRole("button", { name: "삭제" })[0]);
  await user.click(await screen.findByRole("button", { name: "삭제하기" }));
  expect(await screen.findAllByRole("listitem")).toHaveLength(2);
  expect(toastMock.error).toHaveBeenCalledWith("삭제하지 못했습니다. 잠시 후 다시 시도하세요.");
});
