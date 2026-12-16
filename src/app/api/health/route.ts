import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { isGeminiConfigured } from "@/lib/gemini";

export async function GET() {
  const supabaseConfigured = isSupabaseConfigured();
  const geminiConfigured = isGeminiConfigured();

  let regulationChunksCount = 0;
  let dbConnected = false;
  let dbError: string | null = null;

  if (supabaseConfigured) {
    try {
      const supabase = getSupabaseAdmin();
      const { count, error } = await supabase
        .from("regulation_chunks")
        .select("*", { count: "exact", head: true });

      if (error) {
        dbError = error.message;
      } else {
        dbConnected = true;
        regulationChunksCount = count ?? 0;
      }
    } catch (err) {
      dbError = err instanceof Error ? err.message : "Database connection error";
    }
  }

  return NextResponse.json({
    supabaseConfigured,
    geminiConfigured,
    dbConnected,
    regulationChunksCount,
    dbError,
  });
}
