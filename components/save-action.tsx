"use client";

import { CheckIcon, SaveIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { buttonVariants, Button } from "@/components/ui/button";
import { saveArticle, type SavedInput } from "@/lib/saved-articles";
import { createClient } from "@/lib/supabase/client";

type Props = { signedIn: boolean; article: SavedInput };

/** 내보내기 영역의 저장 자리. 로그인했으면 저장 버튼, 아니면 로그인 안내. */
export function SaveAction({ signedIn, article }: Props) {
  if (!signedIn) {
    return (
      <p className="text-sm text-muted-foreground">
        로그인하면 저장할 수 있습니다.{" "}
        <Link
          href="/auth/login"
          className={buttonVariants({ variant: "link", size: "sm", className: "h-auto p-0" })}
        >
          로그인
        </Link>
      </p>
    );
  }
  return <SaveButton article={article} />;
}

function SaveButton({ article }: { article: SavedInput }) {
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    try {
      const result = await saveArticle(createClient(), article);
      toast.success(
        result === "created" ? "저장했습니다" : "이미 저장한 글을 최신 내용으로 갱신했습니다",
        { description: <Link href="/saved" className="underline underline-offset-4">저장한 글 보기</Link> },
      );
      setSaved(true);
    } catch {
      toast.error("저장하지 못했습니다. 잠시 후 다시 시도하세요.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button variant="outline" onClick={save} disabled={saved || pending}>
      {saved ? <CheckIcon data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
      {saved ? "저장됨" : "저장"}
    </Button>
  );
}
