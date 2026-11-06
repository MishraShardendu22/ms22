// Helpers for the jsdom analytics tests.

export function writeCookie(value: string): void {
  // biome-ignore lint/suspicious/noDocumentCookie: the tests set cookies the way a browser does
  document.cookie = value;
}

/** Deletes every cookie, host-only and on the site's shared domain. */
export function clearCookies(): void {
  for (const part of document.cookie.split(";")) {
    const name = part.trim().split("=")[0];
    if (!name) continue;
    writeCookie(`${name}=; Path=/; Max-Age=0`);
    writeCookie(
      `${name}=; Path=/; Domain=mishrashardendu22.is-a.dev; Max-Age=0`,
    );
  }
}

export function setGlobalPrivacyControl(value: boolean | undefined): void {
  Object.defineProperty(navigator, "globalPrivacyControl", {
    value,
    configurable: true,
  });
}
