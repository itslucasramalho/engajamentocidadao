import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SeedDemoButton } from "@/components/seed-demo-button";

export default async function SeedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.is_admin) {
    redirect("/laws");
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase text-primary">
          Administração
        </p>
        <h1 className="text-3xl font-bold tracking-tight">
          Gerar dados de demonstração
        </h1>
        <p className="text-sm text-muted-foreground">
          Cria automaticamente leis, comentários e enquetes para ilustrar o
          produto durante o Hackathon.
        </p>
      </div>
      <SeedDemoButton />
    </div>
  );
}

