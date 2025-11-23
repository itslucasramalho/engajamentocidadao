import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ForumTopicForm } from "@/components/forum/forum-topic-form";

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

export default async function NewForumTopicPage({ searchParams }: PageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const resolved = (await searchParams) ?? {};
  const propositionIdParam = getParamValue(resolved, "propositionId");
  const presetPropositionId =
    propositionIdParam && propositionIdParam !== "all"
      ? propositionIdParam
      : undefined;

  const { data: propositionOptions } = await supabase
    .from("propositions")
    .select("id, title")
    .order("presentation_date", { ascending: false })
    .limit(PROPOSITION_FILTER_LIMIT);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Link
          href="/forum"
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          &larr; Voltar para o fórum
        </Link>
        <div>
          <p className="text-sm font-semibold uppercase text-primary">
            Novo tópico
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Conte sua ideia para autoridades e cidadãos
          </h1>
          <p className="text-sm text-muted-foreground">
            Títulos claros ajudam outras pessoas a encontrarem sua discussão. Se
            fizer sentido, relacione à proposição que motivou o debate.
          </p>
        </div>
      </header>

      <ForumTopicForm
        propositionOptions={propositionOptions ?? []}
        presetPropositionId={presetPropositionId}
      />
    </div>
  );
}
