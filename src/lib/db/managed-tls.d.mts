import type { ClientConfig } from "pg";
export function managedTlsOptions(
  value: string,
  config: { host?: string; caFile?: string },
): ClientConfig;
