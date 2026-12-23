function Key({ children }: { children: string }) {
  return (
    <kbd className="rounded border border-border px-1.5 py-px font-mono text-[10px] font-normal text-muted-foreground">
      {children}
    </kbd>
  );
}

/** Keyboard-shortcut hints. */
export default function Footer() {
  return (
    <footer className="w-full py-6">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 text-[11px] text-muted-foreground/70">
        <span className="flex items-center gap-1.5">
          <Key>tab</Key> + <Key>enter</Key> restart
        </span>
        <span className="flex items-center gap-1.5">
          <Key>esc</Key> reset
        </span>
      </div>
    </footer>
  );
}
