"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn, canManageLaws, type UserRole } from "@/lib/utils";
import { LogoutButton } from "@/components/logout-button";
import {
  Megaphone,
  MessageSquare,
  Scale,
  ShieldPlus,
  Sparkles,
} from "lucide-react";

export type SidebarProfile = {
  id: string;
  display_name: string | null;
  state: string | null;
  role: UserRole;
};

const NAV_LINKS = [
  { href: "/", label: "Projetos de Lei", icon: Scale },
  { href: "/forum", label: "Fórum cidadão", icon: Megaphone },
  { href: "/activity", label: "Minhas contribuições", icon: MessageSquare },
];

type SidebarProps = {
  profile: SidebarProfile | null;
};

export function AppSidebar({ profile }: SidebarProps) {
  const pathname = usePathname();
  const links = [...NAV_LINKS];

  if (profile && canManageLaws(profile.role)) {
    links.push({
      href: "/admin/laws/new",
      label: "Cadastrar lei",
      icon: ShieldPlus,
    });
  }

  return (
    <aside className="hidden min-h-screen w-64 flex-col justify-between border-r bg-muted/20 p-6 md:flex lg:w-72">
      <div className="space-y-8">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Bem-vindo
          </p>
          <p className="text-lg font-semibold leading-tight">
            {profile?.display_name ?? "Cidadão"}
          </p>
          {profile?.state && (
            <p className="text-sm text-muted-foreground">{profile.state}</p>
          )}
        </div>
        <nav className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive =
              pathname === link.href || pathname.startsWith(`${link.href}/`);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="rounded-md border border-dashed p-4 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <Sparkles className="h-4 w-4 text-primary" />
            Resumo por IA
          </div>
          <p className="mt-2 text-muted-foreground">
            Utilize a inteligência artificial para entender o impacto de cada
            proposta e o sentimento geral nos comentários.
          </p>
        </div>
      </div>
      <div className="border-t pt-4">
        <LogoutButton />
      </div>
    </aside>
  );
}
