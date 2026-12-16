"use client";

import { ArrowDownToLineIcon, Loader2Icon, TriangleAlertIcon, XIcon } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { ExportBar } from "@/components/export-bar";
import { MarkdownView } from "@/components/markdown-view";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ERROR_MESSAGES, type ConvertErrorCode } from "@/lib/convert-error";

type Result = {
  title: string;
  author: string;
  domain: string;
  sourceUrl: string;
  markdown: string;
};

type View =
  | { kind: "empty" }
  | { kind: "loading" }
  | { kind: "error"; code: ConvertErrorCode }
  | { kind: "result"; id: number; data: Result };

export function Converter() {
  const [url, setUrl] = useState("");
  const [view, setView] = useState<View>({ kind: "empty" });
  const [seq, setSeq] = useState(0);
  // 가장 최근 요청의 번호. 지우기가 번호를 올려, 이미 보낸 요청의 응답은 버린다.
  const latest = useRef(0);

  const loading = view.kind === "loading";

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = url.trim();
    if (!value || loading) return;
    const mine = ++latest.current;
    setView({ kind: "loading" });
    let next: View;
    try {
      const res = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: value }),
      });
      const json = await res.json();
      if (json.ok) {
        next = { kind: "result", id: seq + 1, data: json };
        setSeq((n) => n + 1);
      } else {
        next = { kind: "error", code: json.code in ERROR_MESSAGES ? json.code : "fetch" };
      }
    } catch {
      next = { kind: "error", code: "fetch" };
    }
    if (mine !== latest.current) return;
    setView(next);
  }

  function clear() {
    latest.current++;
    setUrl("");
    setView({ kind: "empty" });
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          웹 페이지를 Markdown으로
        </h1>
        <p className="text-muted-foreground">
          URL을 붙여넣으면 본문만 뽑아 Markdown으로 바꿔 드립니다. 그대로 Claude에 넘길 수
          있습니다.
        </p>
      </div>

      <form onSubmit={submit} autoComplete="off" className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Input
            aria-label="웹 페이지 URL"
            placeholder="https://example.com/article"
            className="h-11 pr-11 text-base"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          {url && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="지우기"
              className="absolute top-1/2 right-1.5 -translate-y-1/2"
              onClick={clear}
            >
              <XIcon />
            </Button>
          )}
        </div>
        <Button type="submit" size="lg" className="h-11" disabled={loading}>
          {loading ? (
            <>
              <Loader2Icon className="animate-spin" data-icon="inline-start" />
              변환 중
            </>
          ) : (
            "변환"
          )}
        </Button>
      </form>

      {view.kind === "empty" && (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ArrowDownToLineIcon />
            </EmptyMedia>
            <EmptyTitle>변환할 페이지의 URL을 입력하세요</EmptyTitle>
            <EmptyDescription>
              블로그 글, 뉴스 기사, 문서 페이지처럼 본문이 있는 페이지에 잘 맞습니다.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      {view.kind === "loading" && (
        <Card data-testid="loading">
          <CardHeader className="gap-3">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-2/5" />
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            <Skeleton className="h-4" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-3/5" />
          </CardContent>
        </Card>
      )}

      {view.kind === "error" && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>{ERROR_MESSAGES[view.code].title}</AlertTitle>
          <AlertDescription>{ERROR_MESSAGES[view.code].description}</AlertDescription>
        </Alert>
      )}

      {view.kind === "result" && (
        <Card className="gap-0 py-0">
          <CardHeader className="border-b px-4 py-5 sm:px-6">
            <CardTitle className="text-xl leading-snug">{view.data.title}</CardTitle>
            <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-sm text-muted-foreground">
              {view.data.author && <span>{view.data.author}</span>}
              <a
                href={view.data.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                {view.data.domain} ↗
              </a>
              <span>본문 {view.data.markdown.length.toLocaleString("ko-KR")}자</span>
            </div>
          </CardHeader>
          <ExportBar key={view.id} title={view.data.title} markdown={view.data.markdown} />
          <CardContent className="px-4 py-5 sm:px-6">
            <MarkdownView markdown={view.data.markdown} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
