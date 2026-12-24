export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  ERROR_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
}
