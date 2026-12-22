import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export interface AuthGuardOptions {
  /** Whether this request mutates or deletes data */
  isMutation?: boolean;
  /** Whether this request deletes a workspace or document */
  isDestructive?: boolean;
}

/**
 * Request-level security guard for API routes.
 *
 * - When `DEMO_READ_ONLY=true`: blocks destructive DELETEs (and optionally writes)
 *   so public visitors cannot wipe the demo workspace.
 * - When `REQUIRE_AUTH=true`: requires either a valid Supabase Bearer JWT
 *   (`Authorization: Bearer <token>`) or a matching `x-api-key` (`LEXGUARD_API_KEY`).
 */
export async function enforceApiAccess(
  req: Request,
  options: AuthGuardOptions = {}
): Promise<NextResponse | null> {
  if (
    process.env.DEMO_READ_ONLY === "true" &&
    options.isDestructive
  ) {
    return NextResponse.json(
      {
        error:
          "This public demo workspace is read-only for destructive actions. Clone or sign in to manage your own workspaces.",
      },
      { status: 403 }
    );
  }

  if (process.env.REQUIRE_AUTH !== "true") {
    return null;
  }

  const configuredApiKey = process.env.LEXGUARD_API_KEY;
  const providedApiKey = req.headers.get("x-api-key");
  if (configuredApiKey && providedApiKey === configuredApiKey) {
    return null;
  }

  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    return NextResponse.json(
      { error: "Authentication required. Provide a valid Bearer token." },
      { status: 401 }
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey) {
    return NextResponse.json(
      { error: "Auth verification is not configured on the server." },
      { status: 500 }
    );
  }

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return NextResponse.json(
      { error: "Invalid or expired authentication token." },
      { status: 401 }
    );
  }

  return null;
}
