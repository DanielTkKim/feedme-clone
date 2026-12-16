import { FileQuestionIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export default function SavedArticleNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileQuestionIcon />
          </EmptyMedia>
          <EmptyTitle>글을 찾을 수 없습니다</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Link href="/saved" className={buttonVariants({ variant: "outline" })}>
            저장한 글 목록으로
          </Link>
        </EmptyContent>
      </Empty>
    </div>
  );
}
