"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PropositionOption = {
  id: string;
  title: string;
};

type ForumTopicFormProps = {
  propositionOptions: PropositionOption[];
  presetPropositionId?: string | null;
};

export function ForumTopicForm({
  propositionOptions,
  presetPropositionId,
}: ForumTopicFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [propositionId, setPropositionId] = useState(
    presetPropositionId ?? "none",
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const supabase = createClient();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle || !trimmedContent) {
      setError("Preencha título e mensagem antes de publicar.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/auth/login");
      setIsSubmitting(false);
      return;
    }

    const { data, error } = await supabase
      .from("forum_topics")
      .insert({
        title: trimmedTitle,
        content: trimmedContent,
        proposition_id: propositionId === "none" ? null : propositionId,
        user_id: user.id,
      })
      .select("id")
      .single();

    if (error) {
      setError(error.message);
      setIsSubmitting(false);
      return;
    }

    setTitle("");
    setContent("");
    setPropositionId("none");
    router.push(`/forum/${data?.id}`);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="title">Título</Label>
        <Input
          id="title"
          placeholder="Resumir o tema do tópico"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="propositionId">
          Relacionar a uma proposição (opcional)
        </Label>
        <select
          id="propositionId"
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={propositionId}
          onChange={(event) => setPropositionId(event.target.value)}
        >
          <option value="none">Discussão geral</option>
          {propositionOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.title}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="content">Mensagem</Label>
        <textarea
          id="content"
          className="min-h-[150px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="Explique sua ideia, contexto ou problema que deseja debater."
          value={content}
          onChange={(event) => setContent(event.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Evite compartilhar dados pessoais sensíveis. Seja respeitoso.
        </p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={isSubmitting} className="w-full md:w-auto">
        {isSubmitting ? "Publicando..." : "Publicar tópico"}
      </Button>
    </form>
  );
}

