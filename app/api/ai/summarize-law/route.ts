import { NextResponse } from "next/server";
import { extname } from "node:path";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { summarizeLongText } from "@/lib/openai";

export const runtime = "nodejs";

type RequestBody = {
  lawId?: string;
};

const MAX_CORPUS_LENGTH = 60_000; // char limit to keep prompts manageable
// Atualize este prompt para calibrar o tom/lenguagem do resumo da lei.
const SYSTEM_PROMPT = `Você é um analista legislativo que reescreve projetos de lei em português claro, acessível a qualquer cidadão. Explique o que o texto muda na prática, quem é impactado e destaque pontos de atenção. Evite juridiquês e não invente informações.`;
const CHUNK_PROMPT = `Transforme o trecho abaixo em linguagem simples, com foco em impacto para a população. Use frases curtas e objetivas.`;
const COMBINE_PROMPT = `Una os resumos em até 5 parágrafos curtos. Traga:
- Contexto geral da proposta
- Principais mudanças previstas
- Quem é beneficiado ou afetado
- Alertas ou dúvidas que merecem acompanhamento`;

async function extractTextFromStorage(
  filePath: string,
  adminClient: ReturnType<typeof createAdminClient>
) {
  const { data, error } = await adminClient.storage
    .from("laws")
    .download(filePath);

  if (error || !data) {
    throw new Error("Não foi possível baixar o arquivo salvo no Supabase.");
  }

  const fileBuffer = Buffer.from(await data.arrayBuffer());
  const extension = extname(filePath).toLowerCase();

  if (extension === ".pdf") {
    const parsed = await parsePdfBuffer(fileBuffer);
    if (!parsed?.text?.trim()) {
      throw new Error(
        "O PDF foi encontrado, mas não conseguimos extrair o texto. Envie uma versão pesquisável."
      );
    }
    return parsed.text;
  }

  if (extension === ".html" || extension === ".htm") {
    const raw = fileBuffer.toString("utf-8");
    return raw.replace(/<[^>]+>/g, " ");
  }

  return fileBuffer.toString("utf-8");
}

type PdfParseFn = (data: Buffer) => Promise<{ text?: string }>;

async function parsePdfBuffer(buffer: Buffer) {
  const pdfModule = (await import("pdf-parse")) as unknown as PdfParseFn;
  return pdfModule(buffer).catch(() => null);
}

function buildCorpus({
  lawTitle,
  contentText,
  fileText,
}: {
  lawTitle: string;
  contentText?: string | null;
  fileText?: string | null;
}) {
  const parts = [
    `Título: ${lawTitle}`,
    contentText?.trim(),
    fileText?.trim(),
  ].filter(Boolean) as string[];

  const corpus = parts.join("\n\n");
  return corpus.length > MAX_CORPUS_LENGTH
    ? corpus.slice(0, MAX_CORPUS_LENGTH)
    : corpus;
}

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
    return NextResponse.json(
      { error: "Apenas admins podem atualizar o resumo" },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => null)) as RequestBody | null;
  const lawId = body?.lawId;

  if (!lawId) {
    return NextResponse.json({ error: "lawId é obrigatório" }, { status: 400 });
  }

  try {
    const adminClient = createAdminClient();
    const { data: law, error } = await adminClient
      .from("laws")
      .select("id, title, content_text, file_path")
      .eq("id", lawId)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!law) {
      return NextResponse.json(
        { error: "Lei não encontrada" },
        { status: 404 }
      );
    }

    let fileText: string | null = null;
    if (law.file_path) {
      try {
        fileText = await extractTextFromStorage(law.file_path, adminClient);
      } catch (fileError) {
        console.warn(fileError);
      }
    }

    const corpus = buildCorpus({
      lawTitle: law.title,
      contentText: law.content_text,
      fileText,
    });

    if (!corpus.trim()) {
      return NextResponse.json(
        {
          error:
            "Não há texto suficiente para gerar o resumo. Carregue o conteúdo da lei ou faça upload de um arquivo.",
        },
        { status: 400 }
      );
    }

    const summary = await summarizeLongText({
      text: corpus,
      detail: 0.7,
      systemPrompt: SYSTEM_PROMPT,
      chunkInstruction: CHUNK_PROMPT,
      combineInstruction: COMBINE_PROMPT,
    });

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

    return NextResponse.json({
      message: "Resumo atualizado com sucesso",
      summary,
    });
  } catch (err) {
    console.error(err);
    const message =
      err instanceof Error ? err.message : "Erro ao gerar resumo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
