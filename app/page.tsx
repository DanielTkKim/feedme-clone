import { Converter } from "@/components/converter";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return <Converter signedIn={Boolean(data?.claims)} />;
}
