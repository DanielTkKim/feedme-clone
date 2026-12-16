import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { Readable } from "node:stream";
import zlib from "node:zlib";

import { ConvertError } from "@/lib/convert-error";
import { assertPublicHost, isBlockedIp, parseTargetUrl } from "@/lib/url-guard";

const TIMEOUT_MS = 10_000;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;

/**
 * DNS 응답이 내부 주소를 포함하면 연결 자체를 거부한다.
 * 검사와 연결에 같은 lookup 결과를 쓰므로 DNS rebinding으로 우회할 수 없다.
 */
const safeLookup: typeof dns.lookup = ((
  hostname: string,
  options: dns.LookupOptions,
  callback: (...args: unknown[]) => void,
) => {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err);
    const list = addresses as dns.LookupAddress[];
    if (list.length === 0 || list.some((a) => isBlockedIp(a.address))) {
      return callback(new ConvertError("internal"));
    }
    if (options.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
}) as typeof dns.lookup;

type Page = { html: string; finalUrl: URL };

function requestOnce(
  url: URL,
  signal: AbortSignal,
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.request(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        signal,
        headers: {
          "user-agent":
            "Mozilla/5.0 (compatible; url-to-markdown/1.0; +https://example.com)",
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-encoding": "gzip, deflate, br",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, headers: res.headers, body: Buffer.alloc(0) });
        }
        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        let stream: Readable = res;
        if (enc === "gzip") stream = res.pipe(zlib.createGunzip());
        else if (enc === "deflate") stream = res.pipe(zlib.createInflate());
        else if (enc === "br") stream = res.pipe(zlib.createBrotliDecompress());
        const chunks: Buffer[] = [];
        let size = 0;
        stream.on("data", (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) {
            req.destroy();
            reject(new ConvertError("fetch", `응답이 ${MAX_BYTES}바이트를 넘음`));
            return;
          }
          chunks.push(c);
        });
        stream.on("end", () =>
          resolve({ status, headers: res.headers, body: Buffer.concat(chunks) }),
        );
        stream.on("error", reject);
      },
    );
    req.on("error", reject);
    req.end();
  });
}

function decode(body: Buffer, contentType: string): string {
  const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  const head = body.subarray(0, 2048).toString("latin1");
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  const label = fromHeader ?? fromMeta ?? "utf-8";
  try {
    return new TextDecoder(label).decode(body);
  } catch {
    return new TextDecoder("utf-8").decode(body);
  }
}

/** 공개 주소의 HTML 페이지를 가져온다. 리디렉션은 한 단계씩 따라가며 매번 검사한다. */
export async function fetchPage(input: string): Promise<Page> {
  let url = parseTargetUrl(input);
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const res = await requestOnce(url, signal);
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.location;
        if (!location) {
          throw new ConvertError("fetch", `리디렉션 ${res.status}에 Location 없음`);
        }
        let next: URL;
        try {
          next = new URL(location, url);
        } catch {
          throw new ConvertError("fetch", `잘못된 Location: ${location}`);
        }
        if (next.protocol !== "http:" && next.protocol !== "https:") {
          throw new ConvertError("fetch", `지원하지 않는 리디렉션 프로토콜: ${next.protocol}`);
        }
        assertPublicHost(next);
        url = next;
        continue;
      }
      if (res.status < 200 || res.status >= 300) {
        throw new ConvertError("fetch", `HTTP ${res.status} (${url.hostname})`);
      }
      const contentType = String(res.headers["content-type"] ?? "");
      if (contentType && !/html|xml|text\/plain/i.test(contentType)) {
        throw new ConvertError("fetch", `HTML이 아닌 응답: ${contentType}`);
      }
      return { html: decode(res.body, contentType), finalUrl: url };
    }
    throw new ConvertError("fetch", `리디렉션이 ${MAX_REDIRECTS}회를 넘음`);
  } catch (e) {
    throw normalize(e);
  }
}

function normalize(e: unknown): ConvertError {
  if (e instanceof ConvertError) return e;
  // lookup 콜백에 넘긴 ConvertError는 소켓 오류로 감싸여 나오지 않고 그대로 전달된다.
  const cause = (e as { cause?: unknown })?.cause;
  if (cause instanceof ConvertError) return cause;
  const err = e as { name?: string; code?: string; message?: string };
  return new ConvertError(
    "fetch",
    `요청 실패: ${err?.name ?? "Error"} ${err?.code ?? ""} ${err?.message ?? ""}`.trim(),
  );
}
