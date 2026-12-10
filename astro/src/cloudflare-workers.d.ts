// The Worker's bindings and variables; the adapter provides this module at runtime.
declare module "cloudflare:workers" {
  export const env: Record<string, unknown>;
}
