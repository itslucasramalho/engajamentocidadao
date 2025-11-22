import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type RequestBody = {
  lawId?: string;
};

export async function POST(request: Request) {
  const supabaseAuth = await createClient();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as RequestBody | null;
  const lawId = body?.lawId;

  if (!lawId) {
    return NextResponse.json(
      { error: "lawId é obrigatório" },
      { status: 400 },
    );
  }

  try {
    const supabase = createAdminClient();

    const { data: comments, error, count } = await supabase
      .from("comments")
      .select("id, content", { count: "exact" })
      .eq("law_id", lawId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      throw error;
    }

    const list =
      comments
        ?.slice(0, 3)
        .map((comment) => {
          const text = comment.content.trim();
          return text.length > 140 ? `${text.slice(0, 140)}...` : text;
        })
        .filter(Boolean) ?? [];

    const summaryText =
      count && count > 0
        ? `Resumo automático (placeholder): analisamos ${
            count ?? 0
          } comentário(s). Principais pontos:\n- ${list.join("\n- ")}`
        : "Ainda não há comentários suficientes para gerar um resumo.";

    const sentiment = {
      positive: Math.max(0, Math.round((count ?? 0) * 0.4)),
      neutral: Math.max(0, Math.round((count ?? 0) * 0.3)),
      negative: Math.max(0, Math.round((count ?? 0) * 0.3)),
    };

    const { error: upsertError } = await supabase
      .from("comment_summaries")
      .upsert({
        law_id: lawId,
        total_comments: count ?? 0,
        summary_text: summaryText,
        sentiment,
        updated_at: new Date().toISOString(),
        last_comment_id: comments?.[0]?.id ?? null,
      });

    if (upsertError) {
      throw upsertError;
    }

    return NextResponse.json({
      message: "Resumo atualizado (placeholder).",
      totalComments: count ?? 0,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao processar resumo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

