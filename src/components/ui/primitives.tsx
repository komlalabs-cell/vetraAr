import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "bronze";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-obsidian text-stone-surface hover:bg-obsidian-soft active:bg-obsidian-muted border border-obsidian",
  secondary:
    "bg-stone-surface text-obsidian hover:bg-stone-muted border border-stone-line-strong",
  ghost:
    "bg-transparent text-ink-secondary hover:text-obsidian hover:bg-stone-muted border border-transparent",
  danger:
    "bg-status-alert-soft text-status-alert hover:bg-[#f9dcd8] border border-[#f2c4be]",
  bronze:
    "bg-accent-bronze text-stone-surface hover:bg-[#824c29] border border-accent-bronze",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs font-medium tracking-[0.01em]",
  md: "h-10 px-4 text-sm font-medium",
  lg: "h-11 px-5 text-sm font-medium",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-obsidian focus-visible:ring-offset-2 focus-visible:ring-offset-stone-canvas",
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

type BadgeTone = "neutral" | "obsidian" | "sample" | "verified" | "alert" | "bronze";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "bg-stone-muted text-ink-secondary border-stone-line",
  obsidian: "bg-obsidian text-stone-surface border-obsidian",
  sample: "bg-accent-bronze-soft text-accent-bronze border-[#e4cab8]",
  verified: "bg-status-verified-soft text-status-verified border-[#bddbcc]",
  alert: "bg-status-alert-soft text-status-alert border-[#f2c4be]",
  bronze: "bg-accent-bronze-soft text-accent-bronze border-[#e4cab8]",
};

export function Badge({
  children,
  tone = "neutral",
  mono = false,
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  mono?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11px] font-medium leading-4 tracking-[0.02em] whitespace-nowrap",
        mono && "font-mono tracking-normal",
        badgeTones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Panel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-sm border border-stone-line bg-stone-surface",
        className
      )}
    >
      {children}
    </div>
  );
}

export function SampleDataPill({ className }: { className?: string }) {
  return (
    <Badge tone="sample" mono className={cn("uppercase tracking-[0.06em]", className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-accent-bronze" aria-hidden="true" />
      Sample Data
    </Badge>
  );
}
