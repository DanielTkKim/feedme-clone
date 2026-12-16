// @vitest-environment node
import { describe, expect, test } from "vitest";

import { ConvertError } from "@/lib/convert-error";
import { isBlockedIp, parseTargetUrl } from "@/lib/url-guard";

describe("isBlockedIp", () => {
  test.each([
    "127.0.0.1",
    "10.1.2.3",
    "192.168.0.10",
    "169.254.169.254",
    "172.16.0.1",
    "172.31.255.255",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "fe80::1",
    "fd00::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "64:ff9b::7f00:1",
  ])("%s는 내부 주소로 막는다", (ip) => {
    expect(isBlockedIp(ip)).toBe(true);
  });

  test.each(["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700:4700::1111"])(
    "%s는 공개 주소로 허용한다",
    (ip) => {
      expect(isBlockedIp(ip)).toBe(false);
    },
  );
});

describe("parseTargetUrl", () => {
  test.each(["", "example.com", "ftp://example.com", "javascript:alert(1)"])(
    "형식이 틀린 %j는 invalid",
    (input) => {
      expect(() => parseTargetUrl(input)).toThrow(
        expect.objectContaining({ code: "invalid" }),
      );
    },
  );

  test.each([
    "http://localhost",
    "http://localhost:3000/x",
    "http://foo.localhost",
    "http://127.0.0.1",
    "http://2130706433",
    "http://0x7f.1",
    "http://10.0.0.1",
    "http://192.168.1.1",
    "http://169.254.169.254/latest",
    "http://[::1]/",
    "http://[::ffff:127.0.0.1]/",
    "http://printer.local",
  ])("내부 주소 %s는 internal", (input) => {
    expect(() => parseTargetUrl(input)).toThrow(
      expect.objectContaining({ code: "internal" }),
    );
  });

  test("공개 주소는 URL로 돌려준다", () => {
    expect(parseTargetUrl(" https://example.com/a ").href).toBe(
      "https://example.com/a",
    );
    expect(ConvertError).toBeDefined();
  });
});
