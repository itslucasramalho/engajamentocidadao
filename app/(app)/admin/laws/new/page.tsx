import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLawForm } from "@/components/admin-law-form";
import { createClient } from "@/lib/supabase/server";
import { canManageLaws } from "@/lib/utils";

export default async function AdminNewLawPage() {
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

  if (!canManageLaws(profile?.role)) {
    redirect("/");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold uppercase text-primary">
            Administração
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            Cadastrar novo projeto
          </h1>
          <p className="text-sm text-muted-foreground">
            Preencha os dados principais e envie o arquivo oficial para gerar os
            resumos com IA.
          </p>
        </div>
        <Link href="/laws" className="text-sm text-primary hover:underline">
          &larr; Voltar para lista
        </Link>
      </div>
      <AdminLawForm />
    </div>
  );
}

