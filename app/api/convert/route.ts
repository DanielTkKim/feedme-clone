import { convertUrl } from "@/lib/convert";
import { ConvertError } from "@/lib/convert-error";

export const runtime = "nodejs";

/** 화면에는 안내 문구만 보이므로, 원인은 서버 로그(Vercel Functions 로그)에서 본다. */
function logFailure(input: string, e: unknown, code: string) {
  let host = "(알 수 없음)";
  try {
    host = new URL(input).hostname;
  } catch {}
  const detail =
    e instanceof ConvertError
      ? e.detail
      : e instanceof Error
        ? `${e.name}: ${e.message}\n${e.stack ?? ""}`
        : String(e);
  console.error(`[convert] 실패 code=${code} host=${host} detail=${detail ?? "-"}`);
}

export async function POST(request: Request) {
  let url = "";
  try {
    const body = await request.json();
    if (typeof body?.url === "string") url = body.url;
  } catch {
    // 본문이 JSON이 아니면 빈 URL로 처리되어 invalid 오류가 된다.
  }
  try {
    return Response.json({ ok: true, ...(await convertUrl(url)) });
  } catch (e) {
    const code = e instanceof ConvertError ? e.code : "fetch";
    logFailure(url, e, code);
    return Response.json({ ok: false, code }, { status: code === "fetch" ? 502 : 422 });
  }
}
