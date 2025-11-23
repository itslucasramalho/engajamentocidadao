import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ForumTopicFilters } from "@/components/forum/forum-topic-filters";
import { ForumTopicList } from "@/components/forum/forum-topic-list";
import { listForumTopics } from "@/lib/forum";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  searchParams?: Promise<
    Record<string, string | string[] | undefined> | undefined
  >;
};

const PROPOSITION_FILTER_LIMIT = 100;

const getParamValue = (
  params: Record<string, string | string[] | undefined>,
  key: string
) => {
  const value = params[key];
  if (!value) return undefined;
  return Array.isArray(value) ? value[0] : value;
};

const buildPageLink = ({
  page,
  search,
  propositionId,
}: {
  page: number;
  search?: string;
  propositionId?: string;
}) => {
  const query = new URLSearchParams();
  if (search) query.set("search", search);
  if (propositionId && propositionId !== "all") {
    query.set("propositionId", propositionId);
  }
  if (page > 1) query.set("page", page.toString());
  const qs = query.toString();
  return qs ? `/forum?${qs}` : "/forum";
};

export default async function ForumPage({ searchParams }: PageProps) {
  const resolved = (await searchParams) ?? {};
  const search = getParamValue(resolved, "search") ?? "";
  const fallbackLawId = getParamValue(resolved, "lawId");
  const selectedProposition =
    getParamValue(resolved, "propositionId") ?? fallbackLawId ?? "all";
  const pageParam = Number(getParamValue(resolved, "page") ?? "1");
  const currentPage = Number.isNaN(pageParam) ? 1 : Math.max(1, pageParam);

  const supabase = await createClient();

  const [{ topics, count, pageSize }, propositionOptionsResult] = await Promise.all([
    listForumTopics(supabase, {
      search: search || undefined,
      propositionId:
        selectedProposition === "all" ? undefined : selectedProposition,
      page: currentPage,
    }),
    supabase
      .from("propositions")
      .select("id, title")
      .order("presentation_date", { ascending: false })
      .limit(PROPOSITION_FILTER_LIMIT),
  ]);

  const propositionOptions = propositionOptionsResult.data ?? [];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / pageSize));
  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="text-sm font-semibold uppercase text-primary">
          Fórum cidadão
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Converse sobre proposições e prioridades locais
            </h1>
            <p className="text-sm text-muted-foreground">
              Crie tópicos, conte como cada proposta impacta sua realidade e
              ajude a priorizar ações.
            </p>
          </div>
          <Button asChild>
            <Link href="/forum/new">Novo tópico</Link>
          </Button>
        </div>
      </header>

      <ForumTopicFilters
        initialSearch={search}
        initialPropositionId={
          selectedProposition !== "all" ? selectedProposition : null
        }
        propositionOptions={propositionOptions}
        totalCount={count ?? topics.length}
      />

      <ForumTopicList topics={topics} />

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <Link
            href={
              hasPrevious
                ? buildPageLink({
                    page: currentPage - 1,
                    search: search || undefined,
                    propositionId: selectedProposition,
                  })
                : "/forum"
            }
            className={
              hasPrevious ? "text-primary hover:underline" : "opacity-50"
            }
            aria-disabled={!hasPrevious}
          >
            Página anterior
          </Link>
          <span>
            Página {currentPage} de {totalPages}
          </span>
          <Link
            href={
              hasNext
                ? buildPageLink({
                    page: currentPage + 1,
                    search: search || undefined,
                    propositionId: selectedProposition,
                  })
                : "/forum"
            }
            className={hasNext ? "text-primary hover:underline" : "opacity-50"}
            aria-disabled={!hasNext}
          >
            Próxima página
          </Link>
        </div>
      )}
    </div>
  );
}
