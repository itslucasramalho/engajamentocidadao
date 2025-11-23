import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LawOption = {
  id: string;
  title: string;
};

type ForumTopicFiltersProps = {
  initialSearch?: string;
  initialLawId?: string | null;
  lawOptions: LawOption[];
  totalCount: number;
};

export function ForumTopicFilters({
  initialSearch,
  initialLawId,
  lawOptions,
  totalCount,
}: ForumTopicFiltersProps) {
  const selectedLaw = initialLawId ?? "all";

  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase text-primary">
            Filtrar discussões
          </p>
          <p className="text-xs text-muted-foreground">
            {totalCount} tópico(s) encontrado(s)
          </p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link href="/forum">Limpar filtros</Link>
        </Button>
      </div>
      <form className="mt-4 grid gap-4 md:grid-cols-2" method="get">
        <div className="space-y-2">
          <Label htmlFor="search">Buscar por título ou mensagem</Label>
          <Input
            id="search"
            name="search"
            placeholder="Ex.: Transporte público em Recife"
            defaultValue={initialSearch ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lawId">Relacionar a uma lei</Label>
          <select
            id="lawId"
            name="lawId"
            defaultValue={selectedLaw}
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="all">Qualquer lei</option>
            {lawOptions.map((law) => (
              <option key={law.id} value={law.id}>
                {law.title}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <Button type="submit" className="w-full md:w-auto">
            Aplicar filtros
          </Button>
        </div>
      </form>
    </section>
  );
}

