"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BRAZIL_STATE_OPTIONS,
  LAW_CATEGORY_OPTIONS,
  LAW_STATUS_OPTIONS,
} from "@/lib/filters";

const CATEGORY_OPTIONS = LAW_CATEGORY_OPTIONS.filter(
  (option) => option.value !== "all",
);
const STATUS_OPTIONS = LAW_STATUS_OPTIONS.filter(
  (option) => option.value !== "all",
);

export function AdminLawForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [number, setNumber] = useState("");
  const [origin, setOrigin] = useState("");
  const [stateUf, setStateUf] = useState("");
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0]?.value ?? "");
  const [status, setStatus] = useState(STATUS_OPTIONS[0]?.value ?? "draft");
  const [sourceUrl, setSourceUrl] = useState("");
  const [contentText, setContentText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const supabase = createClient();
    let uploadedPath: string | null = null;

    try {
      if (file) {
        const path = `drafts/${Date.now()}-${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from("laws")
          .upload(path, file, {
            cacheControl: "3600",
            upsert: true,
          });
        if (uploadError) {
          throw uploadError;
        }
        uploadedPath = path;
      }

      const { error: insertError, data } = await supabase
        .from("laws")
        .insert({
          title,
          number: number || null,
          origin: origin || null,
          state: stateUf || null,
          category,
          status,
          source_url: sourceUrl || null,
          file_path: uploadedPath,
          content_text: contentText || null,
        })
        .select("id")
        .single();

      if (insertError) {
        throw insertError;
      }

      try {
        await fetch("/api/ai/summarize-law", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lawId: data.id }),
        });
      } catch {
        // Se falhar, o admin pode gerar manualmente pela tela de detalhes.
      }

      router.push(`/laws/${data.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao criar projeto de lei",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="title">Título</Label>
          <Input
            id="title"
            required
            placeholder="Nome do projeto ou lei"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="number">Número</Label>
          <Input
            id="number"
            placeholder="PL 123/2024"
            value={number}
            onChange={(event) => setNumber(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="origin">Autor / Origem</Label>
          <Input
            id="origin"
            placeholder="Ex: Câmara dos Deputados"
            value={origin}
            onChange={(event) => setOrigin(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="state">Abrangência (UF)</Label>
          <select
            id="state"
            className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={stateUf}
            onChange={(event) => setStateUf(event.target.value)}
          >
            <option value="">Nacional</option>
            {BRAZIL_STATE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Categoria</Label>
          <select
            id="category"
            className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="source">Link oficial (opcional)</Label>
          <Input
            id="source"
            type="url"
            placeholder="https://..."
            value={sourceUrl}
            onChange={(event) => setSourceUrl(event.target.value)}
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="content">Resumo do conteúdo (opcional)</Label>
          <textarea
            id="content"
            className="min-h-[160px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            placeholder="Inclua um resumo rápido ou cola dos principais artigos."
            value={contentText}
            onChange={(event) => setContentText(event.target.value)}
          />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="file">Arquivo do projeto (PDF/HTML)</Label>
          <Input
            id="file"
            type="file"
            accept=".pdf,.html,.htm,.txt"
            onChange={(event) => {
              const selected = event.target.files?.[0];
              setFile(selected ?? null);
            }}
          />
          <p className="text-xs text-muted-foreground">
            O arquivo será armazenado no bucket <code>laws</code> para futuras
            análises por IA.
          </p>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Cadastrar lei"}
        </Button>
      </div>
    </form>
  );
}

