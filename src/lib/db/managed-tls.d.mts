import type { ClientConfig } from "pg";
export function managedTlsOptions(
  value: string,
  config: { host?: string; caFile?: string },
): ClientConfig;
export function contentDbOptions(
  value: string,
  config?: { mode?: string; host?: string; caFile?: string },
): ClientConfig;
