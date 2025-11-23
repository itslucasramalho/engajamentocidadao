import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getCategoryLabel, getStateLabel, getStatusLabel } from "@/lib/filters";
import { ArrowRight, MessageSquare, ThumbsUp } from "lucide-react";

const STATUS_VARIANTS: Record<
  string,
  { variant: "default" | "secondary" | "outline" | "destructive" }
> = {
  draft: { variant: "outline" },
  discussion: { variant: "secondary" },
  approved: { variant: "default" },
  rejected: { variant: "destructive" },
};

export type LawCardData = {
  id: string;
  title: string;
  number: string | null;
  category: string | null;
  status: string;
  state: string | null;
  summary: string | null;
  commentsCount: number;
  stancesCount: number;
  created_at: string;
};

export function LawCard({ law }: { law: LawCardData }) {
  const statusMeta = STATUS_VARIANTS[law.status] ?? {
    variant: "outline",
  };

  const summary =
    law.summary ??
    "Resumo simplificado indisponível no momento. Aguardando processamento da IA.";

  return (
    <Card className="flex flex-col gap-4 border border-border/60 p-5 shadow-sm transition hover:border-primary/50">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant={statusMeta.variant}>{getStatusLabel(law.status)}</Badge>
        {law.category && (
          <Badge variant="outline">{getCategoryLabel(law.category)}</Badge>
        )}
        {law.state && <span>{getStateLabel(law.state)}</span>}
        <span className="ml-auto text-muted-foreground">
          Atualizado em {new Date(law.created_at).toLocaleDateString("pt-BR")}
        </span>
      </div>

      <div>
        <h3 className="text-xl font-semibold text-foreground">{law.title}</h3>
        {law.number && (
          <p className="text-sm text-muted-foreground">
            Projeto nº {law.number}
          </p>
        )}
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">{summary}</p>

      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1">
          <MessageSquare className="h-4 w-4" />
          {law.commentsCount} comentários
        </span>
        <span className="flex items-center gap-1">
          <ThumbsUp className="h-4 w-4" />
          {law.stancesCount} respostas na enquete
        </span>
        <div className="ml-auto flex items-center gap-3 text-sm font-medium">
          <Link
            href={`/forum?lawId=${law.id}`}
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            Discussões
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href={`/${law.id}`}
            className="inline-flex items-center gap-1 text-primary hover:underline"
          >
            Ver detalhes
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
