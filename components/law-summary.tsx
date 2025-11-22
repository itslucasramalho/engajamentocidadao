"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

type LawSummaryProps = {
  lawId: string;
  summary: string | null;
  updatedAt: string | null;
  isAdmin: boolean;
};

export function LawSummary({
  lawId,
  summary,
  updatedAt,
  isAdmin,
}: LawSummaryProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateSummary = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/summarize-law", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lawId }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || "Erro ao gerar resumo.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase text-primary">
            Resumo simplificado
          </p>
          <p className="text-xs text-muted-foreground">
            {updatedAt
              ? `Atualizado em ${new Date(updatedAt).toLocaleString("pt-BR")}`
              : "Gere um resumo com linguagem acessível a qualquer cidadão."}
          </p>
        </div>
        {isAdmin && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="inline-flex items-center gap-2"
            onClick={generateSummary}
            disabled={isLoading}
          >
            <Sparkles className="h-4 w-4" />
            {isLoading
              ? "Gerando..."
              : summary
                ? "Atualizar resumo"
                : "Gerar resumo"}
          </Button>
        )}
      </div>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        {summary ??
          "Ainda não processamos este projeto com IA. Assim que o arquivo for carregado ou o admin solicitar, exibiremos uma versão em linguagem simples."}
      </p>
      {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
    </section>
  );
}

