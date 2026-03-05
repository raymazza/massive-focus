"use client";

type BadgeVariant = "default" | "success" | "warning" | "danger" | "info";

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  default:
    "bg-surface-raised text-text-secondary border border-border",
  success:
    "bg-success-muted text-success border border-success/20",
  warning:
    "bg-accent-warm-muted text-accent-warm border border-accent-warm/20",
  danger:
    "bg-danger-muted text-danger border border-danger/20",
  info:
    "bg-accent-muted text-accent border border-accent/20",
};

export function Badge({ variant = "default", children, className = "" }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center rounded-full px-2.5 py-0.5
        text-xs font-medium leading-tight
        ${variantStyles[variant]}
        ${className}
      `}
    >
      {children}
    </span>
  );
}
