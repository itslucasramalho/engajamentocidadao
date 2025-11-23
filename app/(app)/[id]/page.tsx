import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LawSummary } from "@/components/law-summary";
import { CommentForm } from "@/components/comment-form";
import { CommentList, type CommentItem } from "@/components/comment-list";
import { CommentSummaryCard } from "@/components/comment-summary-card";
import { StancePoll } from "@/components/stance-poll";
import { getCategoryLabel, getStateLabel, getStatusLabel } from "@/lib/filters";
import { isAdminRole, type UserRole } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";

type LawDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<
    Record<string, string | string[] | undefined> | undefined
  >;
};

type LawDetail = {
  id: string;
  title: string;
  number: string | null;
  status: string;
  state: string | null;
  category: string | null;
  origin: string | null;
  content_text: string | null;
  source_url: string | null;
  file_path: string | null;
  ai_summary: string | null;
  ai_summary_updated_at: string | null;
  created_at: string;
};

// type CommentRow = {
//   id: string;
//   content: string;
//   created_at: string;
//   user_id: string;
//   profiles: {
//     display_name: string | null;
//     state: string | null;
//   } | null;
// };

type CommentSummaryRow = {
  summary_text: string | null;
  updated_at: string | null;
  total_comments: number;
  sentiment: Record<string, number> | null;
};

type StanceRow = {
  user_id: string;
  stance: "for" | "against" | "neutral";
};

const COMMENTS_PER_PAGE = 10;

const toSearchParams = (
  params: Record<string, string | string[] | undefined> = {}
) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (!value) return;
    if (Array.isArray(value)) {
      value.forEach((item) => search.append(key, item));
    } else {
      search.set(key, value);
    }
  });
  return search;
};

export default async function LawDetailPage({
  params,
  searchParams,
}: LawDetailPageProps) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("laws")
    .select(
      `
        id,
        title,
        number,
        status,
        state,
        category,
        origin,
        content_text,
        source_url,
        file_path,
        ai_summary,
        ai_summary_updated_at,
        created_at
      `
    )
    .eq("id", (await params).id)
    .single<LawDetail>();

  if (error || !data) {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: { role: UserRole } | null = null;
  if (user?.id) {
    const { data: profileRow } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    profile = profileRow;
  }
  const isAdmin = isAdminRole(profile?.role);

  const parsedSearchParams = toSearchParams(await searchParams);
  const pageParam = Number(parsedSearchParams.get("commentsPage"));
  const currentPage = Number.isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;
  const rangeStart = (currentPage - 1) * COMMENTS_PER_PAGE;
  const rangeEnd = rangeStart + COMMENTS_PER_PAGE - 1;

  const {
    data: commentsData,
    error: commentsError,
    count: commentsCount,
  } = await supabase
    .from("comments")
    .select(
      `
        id,
        content,
        created_at,
        user_id,
        profiles:profiles (
          display_name,
          state,
          role
        )
      `,
      { count: "exact" }
    )
    .eq("law_id", data.id)
    .order("created_at", { ascending: false })
    .range(rangeStart, rangeEnd);

  if (commentsError) {
    console.error(commentsError);
  }

  const { data: commentSummary } = await supabase
    .from("comment_summaries")
    .select("summary_text, updated_at, total_comments, sentiment")
    .eq("law_id", data.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle<CommentSummaryRow>();

  const { data: stanceRows } = await supabase
    .from("stances")
    .select("user_id, stance")
    .eq("law_id", data.id);

  const stanceCounts = stanceRows?.reduce(
    (acc, row: StanceRow) => {
      acc[row.stance] = (acc[row.stance] ?? 0) + 1;
      return acc;
    },
    { for: 0, against: 0, neutral: 0 } as Record<StanceRow["stance"], number>
  ) ?? { for: 0, against: 0, neutral: 0 };

  const currentUserStance =
    stanceRows?.find((row) => row.user_id === user?.id)?.stance ?? null;

  const comments: CommentItem[] =
    commentsData?.map((comment) => {
      const profile = Array.isArray(comment.profiles)
        ? comment.profiles[0]
        : comment.profiles;

      return {
        id: comment.id,
        content: comment.content,
        created_at: comment.created_at,
        user_id: comment.user_id,
        author: profile
          ? {
              display_name: profile.display_name,
              state: profile.state ?? null,
              role: profile.role ?? null,
            }
          : null,
      };
    }) ?? ([] as CommentItem[]);

  const totalComments = commentsCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalComments / COMMENTS_PER_PAGE));
  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < totalPages;

  const buildPageLink = (page: number) => {
    const params = new URLSearchParams(parsedSearchParams.toString());
    if (page <= 1) {
      params.delete("commentsPage");
    } else {
      params.set("commentsPage", page.toString());
    }
    const query = params.toString();
    return query ? `/${data.id}?${query}` : `/${data.id}`;
  };

  const metadata = [
    { label: "Status", value: getStatusLabel(data.status) ?? data.status },
    {
      label: "Categoria",
      value: data.category ? getCategoryLabel(data.category) : "Não definida",
    },
    {
      label: "Abrangência",
      value: data.state ? getStateLabel(data.state) : "Nacional",
    },
    { label: "Origem", value: data.origin ?? "Não informada" },
    {
      label: "Publicado em",
      value: new Date(data.created_at).toLocaleDateString("pt-BR"),
    },
  ];

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para a listagem
      </Link>

      <section className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="secondary">{getStatusLabel(data.status)}</Badge>
          {data.category && (
            <Badge variant="outline">
              {getCategoryLabel(data.category) ?? data.category}
            </Badge>
          )}
          {data.number && (
            <span className="text-muted-foreground">
              Projeto nº {data.number}
            </span>
          )}
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {data.title}
          </h1>
          {data.origin && (
            <p className="mt-1 text-sm text-muted-foreground">
              Proposto por {data.origin}
            </p>
          )}
        </div>
        <dl className="grid gap-4 text-sm text-muted-foreground md:grid-cols-2 lg:grid-cols-3">
          {metadata.map((item) => (
            <div key={item.label}>
              <dt className="font-medium text-foreground">{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <div className="space-y-6">
          <LawSummary
            lawId={data.id}
            summary={data.ai_summary}
            updatedAt={data.ai_summary_updated_at}
            isAdmin={isAdmin}
          />

          <section className="rounded-xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Texto do projeto
                </h2>
                <p className="text-sm text-muted-foreground">
                  Versão resumida do documento original.
                </p>
              </div>
              {data.source_url && (
                <Button asChild variant="outline" size="sm" className="gap-2">
                  <a href={data.source_url} target="_blank" rel="noreferrer">
                    <Download className="h-4 w-4" />
                    Fonte oficial
                  </a>
                </Button>
              )}
            </div>
            {data.content_text ? (
              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {data.content_text}
              </p>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Ainda não há uma transcrição disponível para este projeto. Faça
                o download do arquivo ou aguarde o processamento.
              </p>
            )}
            {data.file_path && (
              <p className="mt-4 text-xs text-muted-foreground">
                Arquivo salvo em:{" "}
                <span className="font-mono">{data.file_path}</span>
              </p>
            )}
          </section>

          <section className="space-y-6 rounded-xl border bg-card p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Comentários da comunidade
                </h2>
                <p className="text-sm text-muted-foreground">
                  {totalComments} comentário(s)
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href={`/forum?lawId=${data.id}`}>
                  Ver tópicos no fórum
                </Link>
              </Button>
            </div>
            <CommentForm lawId={data.id} />
            <CommentList comments={comments} currentUserId={user?.id} />
            {totalPages > 1 && (
              <div className="flex items-center justify-between text-sm">
                <Link
                  href={hasPrevious ? buildPageLink(currentPage - 1) : "#"}
                  className={`text-primary ${
                    hasPrevious
                      ? "hover:underline"
                      : "pointer-events-none opacity-50"
                  }`}
                >
                  Página anterior
                </Link>
                <span className="text-muted-foreground">
                  Página {currentPage} de {totalPages}
                </span>
                <Link
                  href={hasNext ? buildPageLink(currentPage + 1) : "#"}
                  className={`text-primary ${
                    hasNext
                      ? "hover:underline"
                      : "pointer-events-none opacity-50"
                  }`}
                >
                  Próxima página
                </Link>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <StancePoll
            lawId={data.id}
            userId={user?.id}
            currentStance={currentUserStance}
            counts={stanceCounts}
          />
          <CommentSummaryCard
            lawId={data.id}
            summary={commentSummary ?? null}
            totalComments={totalComments}
            isAdmin={isAdmin}
          />
        </aside>
      </div>
    </div>
  );
}
