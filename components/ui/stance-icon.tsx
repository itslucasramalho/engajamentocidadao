import { type ComponentType } from "react";
import { cn } from "@/lib/utils";

type StanceVariant = "for" | "neutral" | "against";

export const STANCE_STYLES: Record<
  StanceVariant,
  { icon: string; iconBg: string; underline: string; bar: string }
> = {
  for: {
    icon: "text-emerald-600",
    iconBg: "bg-emerald-100",
    underline: "bg-emerald-500",
    bar: "bg-emerald-500",
  },
  neutral: {
    icon: "text-amber-600",
    iconBg: "bg-amber-50",
    underline: "bg-amber-500",
    bar: "bg-amber-500",
  },
  against: {
    icon: "text-rose-600",
    iconBg: "bg-rose-100",
    underline: "bg-rose-500",
    bar: "bg-rose-500",
  },
};

type StanceIconProps = {
  variant: StanceVariant;
  active?: boolean;
  icon: ComponentType<{ className?: string }>;
  className?: string;
};

export const StanceIcon = ({
  variant,
  active,
  icon: Icon,
  className,
}: StanceIconProps) => {
  const theme = STANCE_STYLES[variant];

  return (
    <div
      className={cn(
        "relative flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200",
        active ? `${theme.iconBg} ${theme.icon}` : "bg-muted text-muted-foreground",
        className,
      )}
    >
      <Icon className="h-4 w-4" />
      <span
        className={cn(
          "absolute -bottom-1 left-2 right-2 h-0.5 rounded-full transition-all duration-200",
          active ? `scale-100 opacity-100 ${theme.underline}` : "scale-75 opacity-0",
        )}
      />
    </div>
  );
};

