"use client";

import { useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Minus, ThumbsDown, ThumbsUp } from "lucide-react";

type StanceValue = "for" | "against" | "neutral";

type Counts = Record<StanceValue, number>;

type Props = {
  lawId: string;
  userId?: string | null;
  currentStance: StanceValue | null;
  counts: Counts;
};

const OPTIONS: {
  value: StanceValue;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  {
    value: "for",
    label: "Apoio",
    description: "Sou a favor desta proposta",
    icon: ThumbsUp,
  },
  {
    value: "neutral",
    label: "Neutro",
    description: "Quero entender mais antes de decidir",
    icon: Minus,
  },
  {
    value: "against",
    label: "Contra",
    description: "Não concordo com a proposta",
    icon: ThumbsDown,
  },
];

export function StancePoll({
  lawId,
  userId,
  currentStance,
  counts,
}: Props) {
  const router = useRouter();
  const [pending, setPending] = useState<StanceValue | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalVotes = counts.for + counts.against + counts.neutral;

  const handleVote = async (value: StanceValue) => {
    if (!userId) {
      setError("Faça login para participar da enquete.");
      return;
    }

    setPending(value);
    setError(null);

    const supabase = createClient();
    try {
      if (currentStance === value) {
        await supabase
          .from("stances")
          .delete()
          .eq("law_id", lawId)
          .eq("user_id", userId);
      } else {
        await supabase.from("stances").upsert({
          law_id: lawId,
          user_id: userId,
          stance: value,
        });
      }

      router.refresh();
    } catch {
      setError("Não foi possível registrar seu voto.");
    } finally {
      setPending(null);
    }
  };

  return (
    <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold uppercase text-primary">
            Enquete rápida
          </p>
          <p className="text-xs text-muted-foreground">
            {totalVotes} voto(s) registrados
          </p>
        </div>
        {currentStance && (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            Você já votou
          </span>
        )}
      </div>

      <div className="space-y-3">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const isSelected = currentStance === option.value;
          return (
            <Button
              key={option.value}
              type="button"
              variant={isSelected ? "default" : "outline"}
              className="w-full justify-between"
              disabled={pending !== null && pending !== option.value}
              onClick={() => handleVote(option.value)}
            >
              <div className="flex items-center gap-3 text-left">
                <div
                  className={`rounded-full p-2 ${isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{option.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {option.description}
                  </p>
                </div>
              </div>
              <span className="text-sm font-semibold">
                {counts[option.value]}
              </span>
            </Button>
          );
        })}
      </div>

      <div className="space-y-2">
        {(["for", "neutral", "against"] as StanceValue[]).map((value) => {
          const percentage = totalVotes
            ? Math.round((counts[value] / totalVotes) * 100)
            : 0;
          const label =
            value === "for"
              ? "Favoráveis"
              : value === "against"
                ? "Contrários"
                : "Neutros";
          return (
            <div key={value}>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{label}</span>
                <span>{percentage}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-primary transition-all"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}
    </section>
  );
}

