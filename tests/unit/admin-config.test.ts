import { afterEach, describe, expect, it } from "vitest";
import {
  ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_SECONDS, adminOrigin, cookieIsSecure,
  isAllowedAdminOrigin, parseAdminOrigin,
} from "../../src/lib/admin/config";

const originalOrigin = process.env.ADMIN_ORIGIN;

afterEach(() => {
  if (originalOrigin === undefined) delete process.env.ADMIN_ORIGIN;
  else process.env.ADMIN_ORIGIN = originalOrigin;
});

describe("admin origin and cookie configuration", () => {
  it("accepts exact HTTPS origins and loopback HTTP only", () => {
    expect(parseAdminOrigin("https://admin.example.com")).toBe("https://admin.example.com");
    expect(parseAdminOrigin("  https://admin.example.com:8443  ")).toBe("https://admin.example.com:8443");
    for (const loopback of ["http://127.0.0.1:3000", "http://localhost:3000", "http://[::1]:3000"]) {
      expect(parseAdminOrigin(loopback), loopback).toBe(loopback);
    }
    for (const rejected of [
      undefined, null, "", "   ", "admin.example.com", "http://admin.example.com",
      "javascript:alert(1)", "https://admin.example.com/", "https://admin.example.com/path",
      "https://admin.example.com?x=1", "https://admin.example.com#frag",
      "https://user:pass@admin.example.com", "http://192.168.1.10:3000", "http://0.0.0.0:3000",
      "ftp://admin.example.com",
    ]) {
      expect(parseAdminOrigin(rejected), String(rejected)).toBeNull();
    }
  });

  it("requires a configured origin and exact Origin header", () => {
    delete process.env.ADMIN_ORIGIN;
    expect(() => adminOrigin()).toThrow();
    process.env.ADMIN_ORIGIN = "http://127.0.0.1:3000";
    expect(adminOrigin()).toBe("http://127.0.0.1:3000");
    const expected = "https://admin.example.com";
    const request = (headers: Record<string, string>) => new Request("https://admin.example.com/admin/api/team", { headers });
    expect(isAllowedAdminOrigin(request({ origin: expected }))).toBe(false);
    expect(isAllowedAdminOrigin(request({ origin: expected }), expected)).toBe(true);
    expect(isAllowedAdminOrigin(request({ origin: expected, "sec-fetch-site": "same-origin" }), expected)).toBe(true);
    expect(isAllowedAdminOrigin(request({ origin: expected, "sec-fetch-site": "same-site" }), expected)).toBe(true);
    expect(isAllowedAdminOrigin(request({ origin: expected, "sec-fetch-site": "none" }), expected)).toBe(true);
    expect(isAllowedAdminOrigin(request({ origin: expected, "sec-fetch-site": "cross-site" }), expected)).toBe(false);
    expect(isAllowedAdminOrigin(request({ origin: "https://admin.example.com.evil.test" }), expected)).toBe(false);
    expect(isAllowedAdminOrigin(request({ origin: `${expected}/` }), expected)).toBe(false);
    expect(isAllowedAdminOrigin(request({}), expected)).toBe(false);
  });

  it("uses a secure cookie for HTTPS and names the cookie/path constants", () => {
    expect(ADMIN_SESSION_COOKIE).toBe("echo_admin_session");
    expect(ADMIN_SESSION_TTL_SECONDS).toBe(8 * 60 * 60);
    expect(cookieIsSecure("https://admin.example.com")).toBe(true);
    expect(cookieIsSecure("http://127.0.0.1:3000")).toBe(false);
  });
});
