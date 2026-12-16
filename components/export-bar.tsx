"use client";

import { CopyIcon, DownloadIcon, InfoIcon, ArrowUpRightIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  LLM_SERVICES,
  buildOpenUrl,
  canOpen,
  toFileName,
  type LlmService,
} from "@/lib/llm-links";

const PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"] as const;
const CUSTOM = "custom";
const SERVICES: LlmService[] = ["claude"];

type Props = { title: string; markdown: string; action?: ReactNode };

export function ExportBar({ title, markdown, action }: Props) {
  // 선택된 칩 하나(또는 없음). 이 컴포넌트는 변환 결과마다 key로 새로 만들어져 선택이 초기화된다.
  const [selected, setSelected] = useState<string | null>(null);
  const [custom, setCustom] = useState("");

  const prompt = selected === CUSTOM ? custom : (selected ?? "");
  const openable = Object.fromEntries(
    SERVICES.map((s) => [s, canOpen(s, prompt, markdown)]),
  ) as Record<LlmService, boolean>;
  const tooLong = SERVICES.some((s) => !openable[s]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      toast.success("Markdown을 클립보드에 복사했습니다");
    } catch {
      toast.error("복사하지 못했습니다. 브라우저 권한을 확인하세요.");
    }
  }

  function download() {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const name = toFileName(title);
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success(`${name} 파일을 내려받았습니다`);
  }

  function open(service: LlmService) {
    window.open(buildOpenUrl(service, prompt, markdown), "_blank", "noopener,noreferrer");
  }

  return (
    <div
      data-testid="export-bar"
      className="flex flex-col gap-3.5 border-b bg-muted/50 px-4 py-4 sm:px-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={copy}>
          <CopyIcon data-icon="inline-start" />
          복사하기
        </Button>
        <Button variant="outline" onClick={download}>
          <DownloadIcon data-icon="inline-start" />
          .md 다운로드
        </Button>
        {action}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="프롬프트">
        <span className="mr-1 text-sm font-medium text-muted-foreground">프롬프트</span>
        <ToggleGroup
          variant="outline"
          size="sm"
          spacing={2}
          className="flex-wrap"
          value={selected ? [selected] : []}
          onValueChange={(v: string[]) => setSelected(v[0] ?? null)}
        >
          {PRESETS.map((p) => (
            <ToggleGroupItem key={p} value={p} className="rounded-full">
              {p}
            </ToggleGroupItem>
          ))}
          <ToggleGroupItem value={CUSTOM} className="rounded-full">
            직접 입력
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {selected === CUSTOM && (
        <Input
          autoFocus
          aria-label="직접 입력 프롬프트"
          placeholder="예: 이 글의 핵심 주장 세 가지를 뽑아줘"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
      )}

      <div className="flex flex-wrap items-center gap-2">
        {SERVICES.map((s) => (
          <Button
            key={s}
            className="max-sm:flex-1"
            disabled={!openable[s]}
            onClick={() => open(s)}
          >
            {LLM_SERVICES[s].label}로 열기
            <ArrowUpRightIcon data-icon="inline-end" />
          </Button>
        ))}
      </div>

      {tooLong && (
        <Alert>
          <InfoIcon />
          <AlertDescription>
            글이 길어 바로 열 수 없습니다. 복사하기나 .md 다운로드를 이용하세요.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
