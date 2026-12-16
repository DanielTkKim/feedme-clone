import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export async function AppHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims);

  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid size-7 place-items-center rounded-lg bg-primary font-mono text-xs text-primary-foreground">
            md
          </span>
          URL to Markdown
        </Link>
        <nav className="flex items-center gap-2">
          {isSignedIn ? (
            <>
              <Link href="/saved" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                저장한 글
              </Link>
              <Link href="/settings" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                설정
              </Link>
              <LogoutButton />
            </>
          ) : (
            <Link href="/auth/login" className={buttonVariants({ size: "sm" })}>
              로그인
            </Link>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
