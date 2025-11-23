import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole } from "@/lib/utils";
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
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!isAdminRole(profile?.role)) {
    redirect("/");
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

