// ============================================================================
// Ambient type definitions for Supabase Edge Functions (Deno Runtime)
// Provides TypeScript definitions for editor diagnostics and language server
// ============================================================================

declare namespace Deno {
  export interface Env {
    get(key: string): string | undefined;
    set(key: string, value: string): void;
    delete(key: string): void;
    toObject(): Record<string, string>;
  }
}

declare var Deno: {
  env: Deno.Env;
  serve(
    handler: (req: Request) => Response | Promise<Response>,
    options?: { port?: number }
  ): void;
};

// URL Module Declarations for Deno / Supabase Edge Functions
declare module "https://deno.land/std@0.168.0/http/server.ts" {
  export function serve(
    handler: (req: Request) => Response | Promise<Response>,
    options?: { port?: number }
  ): void;
}

declare module "https://esm.sh/@supabase/supabase-js@2.39.0" {
  export * from "@supabase/supabase-js";
}

declare module "https://deno.land/*" {
  const content: any;
  export default content;
  export const serve: any;
}

declare module "https://esm.sh/*" {
  const content: any;
  export default content;
  export const createClient: any;
}
