// 브라우저 Supabase 클라이언트의 경계만 흉내 내는 메모리 구현. saved_articles 질의 모양만 지원한다.
type Row = Record<string, unknown>;
type Fail = "select" | "upsert" | "delete" | undefined;

export function fakeSupabase(opts: { rows?: Row[]; fail?: Fail } = {}) {
  const rows = opts.rows ?? [];
  const calls = { upserts: [] as Row[], deletedIds: [] as string[] };
  const boom = { message: "boom" };

  const client = {
    from(table: string) {
      if (table !== "saved_articles") throw new Error(`unexpected table ${table}`);
      return {
        select: () => ({
          eq: (col: string, val: unknown) => ({
            maybeSingle: async () =>
              opts.fail === "select"
                ? { data: null, error: boom }
                : { data: rows.find((r) => r[col] === val) ?? null, error: null },
          }),
        }),
        upsert: async (row: Row) => {
          if (opts.fail === "upsert") return { error: boom };
          calls.upserts.push(row);
          const i = rows.findIndex((r) => r.source_url === row.source_url);
          if (i >= 0) rows[i] = { ...rows[i], ...row };
          else rows.push({ id: `id-${rows.length + 1}`, ...row });
          return { error: null };
        },
        delete: () => ({
          eq: async (_col: string, id: string) => {
            if (opts.fail === "delete") return { error: boom };
            calls.deletedIds.push(id);
            const i = rows.findIndex((r) => r.id === id);
            if (i >= 0) rows.splice(i, 1);
            return { error: null };
          },
        }),
      };
    },
  };
  return { client, rows, calls };
}
