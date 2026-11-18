/**
 * Minimal ambient types for the jsdom devDependency.
 *
 * jsdom ships no TypeScript declarations and this repository deliberately adds
 * no new package for a harness-only concern. Only the surface the release-guard
 * scripts use is declared; replace this shim with `@types/jsdom` if that
 * dependency is ever approved.
 */
declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string, options?: { url?: string; contentType?: string });
    readonly window: Window & typeof globalThis;
  }
}
