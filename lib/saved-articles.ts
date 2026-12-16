import type { SupabaseClient } from "@supabase/supabase-js";

export type SavedInput = {
  title: string;
  author: string;
  sourceUrl: string;
  domain: string;
  markdown: string;
};

/** 같은 원본 주소는 사용자당 한 건이다. 이미 있으면 덮어쓰고 "updated"를 돌려준다. */
export async function saveArticle(
  supabase: SupabaseClient,
  article: SavedInput,
): Promise<"created" | "updated"> {
  const { data: existing, error: lookupError } = await supabase
    .from("saved_articles")
    .select("id")
    .eq("source_url", article.sourceUrl)
    .maybeSingle();
  if (lookupError) throw lookupError;

  const { error } = await supabase.from("saved_articles").upsert(
    {
      title: article.title,
      author: article.author,
      source_url: article.sourceUrl,
      domain: article.domain,
      markdown: article.markdown,
      saved_at: new Date().toISOString(),
    },
    { onConflict: "user_id,source_url" },
  );
  if (error) throw error;
  return existing ? "updated" : "created";
}

/** 저장한 날짜를 한국 시간 기준 "2026. 12. 16."으로 보여 준다. */
export function formatSavedDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
}
