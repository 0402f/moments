"use client";

// iOS 风格开关 (51×31, 圆角 thumb)
export default function Switch({
  on,
  disabled,
  onClick,
  label,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={on}
      aria-label={label}
      className="flex items-center gap-2 disabled:opacity-50"
    >
      <span
        className={`relative inline-flex h-[31px] w-[51px] items-center rounded-full transition-colors duration-300 ${
          on ? "bg-[var(--brand)]" : "bg-[var(--surface-2)] border border-[var(--border)]"
        }`}
      >
        <span
          className={`absolute h-[27px] w-[27px] rounded-full bg-white shadow transition-transform duration-300 ${
            on ? "translate-x-[21px]" : "translate-x-[2px]"
          }`}
        />
      </span>
      {label && <span className="text-xs text-[var(--muted)]">{label}</span>}
    </button>
  );
}
