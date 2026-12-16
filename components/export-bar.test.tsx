import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { ExportBar } from "@/components/export-bar";
import { LLM_SERVICES } from "@/lib/llm-links";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const openSpy = vi.fn();
beforeEach(() => {
  vi.stubGlobal("open", openSpy);
});
afterEach(() => {
  openSpy.mockClear();
  vi.unstubAllGlobals();
});

function queryOf(call: unknown[]) {
  return new URL(String(call[0])).searchParams.get("q");
}

test("프롬프트를 고르지 않으면 Markdown만 채워 연다 (수용 기준 7)", async () => {
  const user = userEvent.setup();
  render(<ExportBar title="글" markdown="# 본문" />);
  await user.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  expect(String(openSpy.mock.calls[0][0])).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
  expect(queryOf(openSpy.mock.calls[0])).toBe("# 본문");
});

test("선택한 프롬프트, 빈 줄, Markdown 순으로 채운다", async () => {
  const user = userEvent.setup();
  render(<ExportBar title="글" markdown="# 본문" />);
  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  expect(String(openSpy.mock.calls[0][0])).toMatch(/^https:\/\/claude\.ai\/new\?q=/);
  expect(queryOf(openSpy.mock.calls[0])).toBe("요약해줘\n\n# 본문");
});

test("칩은 하나만 선택되고 다시 누르면 해제된다 (수용 기준 6)", async () => {
  const user = userEvent.setup();
  render(<ExportBar title="글" markdown="x" />);
  const a = screen.getByRole("button", { name: "요약해줘" });
  const b = screen.getByRole("button", { name: "쉽게 설명해줘" });
  await user.click(a);
  expect(a).toHaveAttribute("aria-pressed", "true");
  await user.click(b);
  expect(a).toHaveAttribute("aria-pressed", "false");
  expect(b).toHaveAttribute("aria-pressed", "true");
  await user.click(b);
  expect(b).toHaveAttribute("aria-pressed", "false");
});

test("직접 입력을 고르면 입력 필드가 나타나고 그 값이 프롬프트가 된다", async () => {
  const user = userEvent.setup();
  render(<ExportBar title="글" markdown="x" />);
  expect(screen.queryByLabelText("직접 입력 프롬프트")).toBeNull();
  await user.click(screen.getByRole("button", { name: "직접 입력" }));
  await user.type(screen.getByLabelText("직접 입력 프롬프트"), "핵심만");
  await user.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  expect(queryOf(openSpy.mock.calls[0])).toBe("핵심만\n\nx");
});

test("긴 글은 열기 버튼을 막고 안내를 보이며 복사·다운로드는 그대로다 (수용 기준 8)", () => {
  const long = "a".repeat(LLM_SERVICES.claude.maxUrlLength + 10);
  render(<ExportBar title="글" markdown={long} />);
  expect(screen.getByRole("button", { name: /Claude로 열기/ })).toBeDisabled();
  expect(screen.getByText(/글이 길어 바로 열 수 없습니다/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /복사하기/ })).toBeEnabled();
  expect(screen.getByRole("button", { name: /\.md 다운로드/ })).toBeEnabled();
});

test("프롬프트 길이 때문에 한계를 넘으면 버튼이 막혔다가 해제하면 풀린다", async () => {
  const user = userEvent.setup();
  const room =
    LLM_SERVICES.claude.maxUrlLength - LLM_SERVICES.claude.base.length;
  const markdown = "a".repeat(room - 20);
  render(<ExportBar title="글" markdown={markdown} />);
  const open = screen.getByRole("button", { name: /Claude로 열기/ });
  expect(open).toBeEnabled();
  await user.click(screen.getByRole("button", { name: "한국어로 번역해줘" }));
  expect(open).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "한국어로 번역해줘" }));
  expect(open).toBeEnabled();
});

test("복사하기는 프롬프트 없이 Markdown만 클립보드에 넣는다 (수용 기준 4)", async () => {
  const user = userEvent.setup();
  render(<ExportBar title="글" markdown="# 본문" />);
  await user.click(screen.getByRole("button", { name: "요약해줘" }));
  await user.click(screen.getByRole("button", { name: /복사하기/ }));
  expect(await navigator.clipboard.readText()).toBe("# 본문");
});

test("action 자리의 내용은 복사하기와 같은 줄의 내보내기 영역 안에 놓인다 (저장 버튼 자리)", () => {
  render(<ExportBar title="글" markdown="x" action={<button>저장</button>} />);
  const bar = screen.getByTestId("export-bar");
  const save = screen.getByRole("button", { name: "저장" });
  expect(bar).toContainElement(save);
  expect(save.parentElement).toBe(screen.getByRole("button", { name: /복사하기/ }).parentElement);
});
