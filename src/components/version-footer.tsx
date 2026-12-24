import { APP_VERSION, APP_RELEASE_NOTE } from "@/lib/version";

export function VersionFooter() {
  return (
    <footer className="border-t border-stone-line bg-stone-surface px-4 py-2.5 text-center text-[11px] text-ink-tertiary">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
        <span className="inline-flex items-center rounded-sm bg-obsidian px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-surface">
          {APP_VERSION}
        </span>
        <span className="font-medium text-ink-secondary">{APP_RELEASE_NOTE}</span>
        <span className="hidden sm:inline text-stone-line-strong">·</span>
        <span className="hidden sm:inline font-mono text-[10px]">
          Vetra &amp; Spatia AR
        </span>
      </div>
    </footer>
  );
}
