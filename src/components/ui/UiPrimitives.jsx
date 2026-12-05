import { X } from "lucide-react";

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-text-primary">
          {title}
        </h1>
        {description && <p className="mt-1 text-sm text-text-secondary">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>
      {children}
    </div>
  );
}

const BADGE_STYLES = {
  neutral: "border-border bg-surface-soft text-text-secondary",
  info: "border-info/30 bg-info/15 text-info",
  success: "border-success/30 bg-success/15 text-success",
  warning: "border-warning/30 bg-warning/15 text-warning",
  danger: "border-danger/30 bg-danger/15 text-danger",
};

export function Badge({ children, tone = "neutral" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
        BADGE_STYLES[tone] || BADGE_STYLES.neutral
      }`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  type = "button",
  ...props
}) {
  const base =
    "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";
  const variants = {
    primary: "bg-accent text-white hover:bg-accent-hover active:bg-accent-pressed",
    secondary:
      "border border-border bg-bg-elevated text-text-primary hover:border-border-strong hover:bg-surface-raised",
    danger: "border border-danger/40 bg-danger/15 text-danger hover:bg-danger/25",
    ghost: "text-text-secondary hover:bg-surface-raised hover:text-text-primary",
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({ label, id, className = "", ...props }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-text-secondary">
          {label}
        </label>
      )}
      <input
        id={id}
        className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
        {...props}
      />
    </div>
  );
}

export function Select({ label, id, children, className = "", ...props }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-text-secondary">
          {label}
        </label>
      )}
      <select
        id={id}
        className="min-h-[44px] w-full rounded-xl border border-border bg-bg-elevated px-3.5 text-sm text-text-primary focus:border-accent focus:outline-none"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

export function Textarea({ label, id, className = "", ...props }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-text-secondary">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className="w-full rounded-xl border border-border bg-bg-elevated p-3.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
        {...props}
      />
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = "max-w-2xl" }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`max-h-[90vh] w-full ${maxWidth} overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl`}
      >
        <div className="mb-5 flex items-center justify-between border-b border-border pb-3">
          <h2 className="font-display text-lg font-bold text-text-primary">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-raised hover:text-text-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-bg-elevated px-6 py-12 text-center">
      {Icon && <Icon className="mb-3 h-10 w-10 text-text-muted" aria-hidden="true" />}
      <h3 className="text-base font-semibold text-text-primary">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-text-secondary">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
