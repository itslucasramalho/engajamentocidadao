import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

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

  const { data: profile } = await supabaseAuth
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_admin) {
    return NextResponse.json({ error: "Apenas admins podem atualizar o resumo" }, { status: 403 });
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
    const adminClient = createAdminClient();
    const { data: law, error } = await adminClient
      .from("laws")
      .select("title, content_text")
      .eq("id", lawId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!law) {
      return NextResponse.json({ error: "Lei não encontrada" }, { status: 404 });
    }

    const baseText =
      law.content_text ??
      "Ainda não há texto oficial carregado; resumo gerado a partir dos metadados disponíveis.";

    const summary = `Resumo automático (placeholder) do projeto "${law.title}": ${baseText.slice(
      0,
      500,
    )}${baseText.length > 500 ? "..." : ""}`;

    const { error: updateError } = await adminClient
      .from("laws")
      .update({
        ai_summary: summary,
        ai_summary_updated_at: new Date().toISOString(),
      })
      .eq("id", lawId);

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json({ message: "Resumo atualizado com sucesso" });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro ao gerar resumo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

