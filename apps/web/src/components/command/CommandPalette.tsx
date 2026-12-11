import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Search } from 'lucide-react';

export interface Command {
  id: string;
  label: string;
  group?: string; // "Navigate", "Actions"
  keywords?: string[];
  shortcut?: string;
  run: () => void;
}

/**
 * Ctrl/⌘ + K quick actions: "Import CSV", "Go to signals", "Toggle theme"…
 * Mount once near the root and pass the commands for the current user.
 */
export function CommandPalette({ commands }: { commands: Command[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) =>
      [c.label, c.group ?? '', ...(c.keywords ?? [])].join(' ').toLowerCase().includes(q),
    );
  }, [commands, query]);

  if (!open) return null;

  const run = (cmd: Command | undefined) => {
    if (!cmd) return;
    setOpen(false);
    cmd.run();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 px-4 pt-[15vh] backdrop-blur-sm"
      onMouseDown={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 dark:border-slate-800">
          <Search className="size-4 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter') {
                run(results[active]);
              } else if (e.key === 'Escape') {
                setOpen(false);
              }
            }}
            placeholder="Type a command or search…"
            aria-controls="command-results"
            aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
          />
          <kbd className="rounded border border-slate-200 px-1.5 text-[10px] text-slate-400 dark:border-slate-700">
            Esc
          </kbd>
        </div>
        <ul id="command-results" role="listbox" className="max-h-80 overflow-auto p-2">
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-slate-500">No matches</li>
          )}
          {results.map((cmd, i) => (
            <li
              key={cmd.id}
              id={`cmd-${cmd.id}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => run(cmd)}
              className={clsx(
                'flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm',
                i === active && 'bg-slate-100 dark:bg-slate-800',
              )}
            >
              <span>
                {cmd.group && <span className="mr-2 text-xs text-slate-400">{cmd.group}</span>}
                {cmd.label}
              </span>
              {cmd.shortcut && <kbd className="text-xs text-slate-400">{cmd.shortcut}</kbd>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
