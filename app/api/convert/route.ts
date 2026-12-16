import { convertUrl } from "@/lib/convert";
import { ConvertError } from "@/lib/convert-error";

export const runtime = "nodejs";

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
    return Response.json({ ok: false, code }, { status: code === "fetch" ? 502 : 422 });
  }
}
