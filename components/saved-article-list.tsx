"use client";

import { ArrowDownToLineIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DeleteArticleButton } from "@/components/delete-article-button";
import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { formatSavedDate } from "@/lib/saved-articles";

export type SavedItem = {
  id: string;
  title: string;
  author: string;
  domain: string;
  saved_at: string;
};

export function SavedArticleList({ items }: { items: SavedItem[] }) {
  const [list, setList] = useState(items);

  if (list.length === 0) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ArrowDownToLineIcon />
          </EmptyMedia>
          <EmptyTitle>아직 저장한 글이 없습니다</EmptyTitle>
          <EmptyDescription>변환한 글을 저장하면 여기에 모입니다.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/" className={buttonVariants()}>
            변환하러 가기
          </Link>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <ul className="flex flex-col divide-y rounded-xl border">
      {list.map((item) => (
        <li key={item.id} className="flex items-center gap-3 px-4 py-3 sm:px-6">
          <Link href={`/saved/${item.id}`} className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate font-medium">{item.title || item.domain}</span>
            <span className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
              {item.author && <span>{item.author}</span>}
              <span>{item.domain}</span>
              <span>{formatSavedDate(item.saved_at)}</span>
            </span>
          </Link>
          <DeleteArticleButton
            id={item.id}
            onDeleted={() => setList((l) => l.filter((x) => x.id !== item.id))}
          />
        </li>
      ))}
    </ul>
  );
}
