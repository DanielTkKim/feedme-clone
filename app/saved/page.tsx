import { redirect } from "next/navigation";

import { SavedArticleList } from "@/components/saved-article-list";
import { createClient } from "@/lib/supabase/server";

export default async function SavedPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) redirect("/auth/login?next=/saved");

  const { data: items } = await supabase
    .from("saved_articles")
    .select("id, title, author, domain, saved_at")
    .order("saved_at", { ascending: false });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">저장한 글</h1>
      <SavedArticleList items={items ?? []} />
    </div>
  );
}
