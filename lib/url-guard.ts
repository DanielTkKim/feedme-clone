import { BlockList, isIP } from "node:net";

import { ConvertError } from "@/lib/convert-error";

const blocked = new BlockList();
const v4: [string, number][] = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3], // 멀티캐스트와 예약 영역(224.0.0.0 이상 전부)
];
for (const [net, prefix] of v4) blocked.addSubnet(net, prefix, "ipv4");
const v6: [string, number][] = [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96], // NAT64: 안에 IPv4 주소가 들어간다
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
];
for (const [net, prefix] of v6) blocked.addSubnet(net, prefix, "ipv6");

/** IPv4-mapped(::ffff:a.b.c.d, ::ffff:a00:1) 주소에서 IPv4 부분을 꺼낸다. */
function mappedV4(ip: string): string | null {
  const m = /^::ffff:(.+)$/i.exec(ip);
  if (!m) return null;
  if (isIP(m[1]) === 4) return m[1];
  const hex = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(m[1]);
  if (!hex) return null;
  const hi = parseInt(hex[1], 16);
  const lo = parseInt(hex[2], 16);
  return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
}

/** 내부(비공개) 주소이면 true. IP 문자열이 아니면 true(안전 쪽). */
export function isBlockedIp(ip: string): boolean {
  const family = isIP(ip);
  if (family === 0) return true;
  if (family === 6) {
    const mapped = mappedV4(ip);
    if (mapped) return blocked.check(mapped, "ipv4");
    return blocked.check(ip, "ipv6");
  }
  return blocked.check(ip, "ipv4");
}

const BLOCKED_HOST = /(^|\.)(localhost|local|internal|localdomain|home\.arpa)$/i;

/**
 * 사용자가 넣은 문자열을 http/https URL로 해석한다.
 * 형식이 틀리면 invalid, 호스트가 내부 주소 리터럴이면 internal.
 * 호스트 이름이 가리키는 IP는 연결 시점의 lookup에서 다시 검사한다.
 */
export function parseTargetUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new ConvertError("invalid");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ConvertError("invalid");
  }
  if (!url.hostname) throw new ConvertError("invalid");
  assertPublicHost(url);
  return url;
}

export function assertPublicHost(url: URL): void {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) {
    if (isBlockedIp(host)) throw new ConvertError("internal");
    return;
  }
  if (BLOCKED_HOST.test(host.replace(/\.$/, ""))) {
    throw new ConvertError("internal");
  }
}
