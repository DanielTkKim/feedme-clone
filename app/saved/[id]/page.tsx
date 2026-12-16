import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { DeleteAndLeave } from "@/components/delete-and-leave";
import { ResultCard } from "@/components/result-card";
import { buttonVariants } from "@/components/ui/button";
import { formatSavedDate } from "@/lib/saved-articles";
import { createClient } from "@/lib/supabase/server";

export default async function SavedArticlePage({ params }: PageProps<"/saved/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect(`/auth/login?next=/saved/${encodeURIComponent(id)}`);

  // 없는 글, 남의 글, 형식이 틀린 id는 모두 같은 "찾을 수 없음"으로 처리한다.
  const { data: article } = await supabase
    .from("saved_articles")
    .select("id, title, author, source_url, domain, markdown, saved_at")
    .eq("id", id)
    .maybeSingle();
  if (!article) notFound();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <Link
        href="/saved"
        className={buttonVariants({ variant: "ghost", size: "sm", className: "self-start" })}
      >
        <ArrowLeftIcon data-icon="inline-start" />
        저장한 글 목록
      </Link>
      <ResultCard
        title={article.title || article.domain}
        author={article.author}
        domain={article.domain}
        sourceUrl={article.source_url}
        markdown={article.markdown}
        meta={<span>{formatSavedDate(article.saved_at)} 저장</span>}
        action={<DeleteAndLeave id={article.id} />}
      />
    </div>
  );
}
