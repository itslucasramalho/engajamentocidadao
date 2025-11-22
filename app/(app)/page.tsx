import { LawCard, type LawCardData } from "@/components/law-card";
import { LawFilters } from "@/components/law-filters";
import {
  parseLawFilters,
  type LawFilters as LawFiltersType,
} from "@/lib/filters";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  searchParams?: Promise<
    Record<string, string | string[] | undefined> | undefined
  >;
};

type LawRow = {
  id: string;
  title: string;
  number: string | null;
  status: string;
  state: string | null;
  category: string | null;
  ai_summary: string | null;
  created_at: string;
  comments: { count: number | null }[] | null;
  stances: { count: number | null }[] | null;
};

const toURLSearchParams = (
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

export default async function LawsPage({ searchParams }: PageProps) {
  const resolvedSearchParams = (await searchParams) ?? {};

  const filters: LawFiltersType = parseLawFilters(
    toURLSearchParams(resolvedSearchParams)
  );

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const userState = user?.user_metadata?.state as string | undefined;
  const shouldApplyUserState =
    !("state" in resolvedSearchParams) &&
    userState &&
    (filters.state === "all" || !filters.state);
  const appliedFilters: LawFiltersType = shouldApplyUserState
    ? { ...filters, state: userState }
    : filters;

  let query = supabase
    .from("laws")
    .select(
      `
        id,
        title,
        number,
        status,
        state,
        category,
        ai_summary,
        created_at,
        comments:comments(count),
        stances:stances(count)
      `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (appliedFilters.state !== "all") {
    query = query.eq("state", appliedFilters.state);
  }
  if (appliedFilters.category !== "all") {
    query = query.eq("category", appliedFilters.category);
  }
  if (appliedFilters.status !== "all") {
    query = query.eq("status", appliedFilters.status);
  }
  if (appliedFilters.search) {
    const likePattern = `%${appliedFilters.search.trim()}%`;
    query = query.or(`title.ilike.${likePattern},number.ilike.${likePattern}`);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error(error);
    throw new Error("Não foi possível carregar os projetos de lei.");
  }

  const lawsData = (data ?? []) as LawRow[];

  const laws: LawCardData[] = lawsData.map((law) => ({
    id: law.id,
    title: law.title,
    number: law.number,
    category: law.category,
    status: law.status,
    state: law.state,
    summary: law.ai_summary,
    commentsCount: law.comments?.[0]?.count ?? 0,
    stancesCount: law.stances?.[0]?.count ?? 0,
    created_at: law.created_at,
  }));

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold uppercase text-primary">
            Engajamento Cidadão
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            Projetos de lei em destaque
          </h1>
        </div>
        <p className="text-base text-muted-foreground">
          Acompanhe propostas legislativas, entenda seus impactos e compartilhe
          sua opinião com outros cidadãos.
        </p>
        <p className="text-sm text-muted-foreground">
          {count ?? 0} projeto(s) encontrado(s)
        </p>
      </header>

      <LawFilters initialFilters={appliedFilters} />

      <section className="space-y-4">
        {laws.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center">
            <p className="text-lg font-medium text-foreground">
              Nenhum projeto encontrado
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Ajuste os filtros ou limpe a busca para visualizar outras
              propostas.
            </p>
          </div>
        ) : (
          laws.map((law) => <LawCard key={law.id} law={law} />)
        )}
      </section>
    </div>
  );
}
