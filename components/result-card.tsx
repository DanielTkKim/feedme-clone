import type { ReactNode } from "react";

import { ExportBar } from "@/components/export-bar";
import { MarkdownView } from "@/components/markdown-view";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Props = {
  title: string;
  author: string;
  domain: string;
  sourceUrl: string;
  markdown: string;
  /** 내보내기 영역의 저장/삭제 자리. */
  action?: ReactNode;
  /** 변환 결과의 헤더 아래에 덧붙일 정보(예: 저장한 날짜). */
  meta?: ReactNode;
};

/** 변환 결과와 저장한 글 상세가 함께 쓰는 카드. */
export function ResultCard({ title, author, domain, sourceUrl, markdown, action, meta }: Props) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b px-4 py-5 sm:px-6">
        <CardTitle className="text-xl leading-snug">{title}</CardTitle>
        <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-sm text-muted-foreground">
          {author && <span>{author}</span>}
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4"
          >
            {domain} ↗
          </a>
          <span>본문 {markdown.length.toLocaleString("ko-KR")}자</span>
          {meta}
        </div>
      </CardHeader>
      <ExportBar title={title} markdown={markdown} action={action} />
      <CardContent className="px-4 py-5 sm:px-6">
        <MarkdownView markdown={markdown} />
      </CardContent>
    </Card>
  );
}
