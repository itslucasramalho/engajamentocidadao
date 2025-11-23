import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ForumCommentForm } from "@/components/forum/forum-comment-form";
import { ForumCommentList } from "@/components/forum/forum-comment-list";
import { getForumTopicById, listForumComments } from "@/lib/forum";
import { createClient } from "@/lib/supabase/server";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ForumTopicPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const topic = await getForumTopicById(supabase, id).catch(() => null);

  if (!topic) {
    notFound();
  }

  const comments = await listForumComments(supabase, topic.id, {
    currentUserId: user?.id,
  });

  const createdAt = new Date(topic.created_at).toLocaleString("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const authorName = topic.author?.display_name ?? "Cidadão";

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <Link
          href="/forum"
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          &larr; Voltar para o fórum
        </Link>
        <div className="space-y-2">
          <p className="text-sm font-semibold uppercase text-primary">Tópico</p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {topic.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            Iniciado por {authorName} em {createdAt}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <div className="inline-flex items-center gap-1">
            <MessageCircle className="h-4 w-4" />
            {topic.commentsCount} comentário(s)
          </div>
          {topic.status && (
            <span className="inline-flex items-center rounded-full bg-muted px-3 py-1 text-xs font-medium uppercase tracking-wide">
              {topic.status}
            </span>
          )}
          {(() => {
            const related = topic.proposition ?? topic.law;
            if (!related) return null;
            return (
              <Button asChild size="sm" variant="outline">
                <Link href={`/${related.id}`}>
                  Ver proposição relacionada ({related.number ?? related.title})
                </Link>
              </Button>
            );
          })()}
        </div>
      </header>

      <section className="rounded-xl border bg-card p-6 shadow-sm">
        <p className="whitespace-pre-line text-base leading-relaxed text-foreground">
          {topic.content}
        </p>
      </section>

      <section className="space-y-6 rounded-xl border bg-card p-6 shadow-sm">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-foreground">Comentários</h2>
          <p className="text-sm text-muted-foreground">
            Construa ideias colaborativas com respeito e evidências.
          </p>
        </div>
        <ForumCommentForm topicId={topic.id} isAuthenticated={Boolean(user)} />
        <ForumCommentList
          comments={comments}
          currentUserId={user?.id ?? null}
        />
      </section>
    </div>
  );
}
