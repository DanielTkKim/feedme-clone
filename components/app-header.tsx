"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

export function AppHeader() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  return (
    <header className="border-b">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2 font-semibold">
          <span className="grid size-7 place-items-center rounded-lg bg-primary font-mono text-xs text-primary-foreground">
            md
          </span>
          URL to Markdown
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="다크모드 전환"
          title="다크모드 전환"
          onClick={() => setTheme(dark ? "light" : "dark")}
        >
          <MoonIcon className="dark:hidden" />
          <SunIcon className="hidden dark:block" />
        </Button>
      </div>
    </header>
  );
}
