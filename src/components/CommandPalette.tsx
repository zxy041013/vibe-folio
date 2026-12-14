import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, Globe, Palette, Search, Terminal, Volume2, X } from 'lucide-react';
import { UI_COPY, type Locale } from '../lib/i18n';
import { ACCENT_CHANNELS, type AccentChannel } from './Navbar';
import type { SiteSettings, WorkItem } from '../types/content';

interface CommandPaletteProps {
  open: boolean;
  locale: Locale;
  settings: SiteSettings;
  works: WorkItem[];
  accent: AccentChannel;
  sfxEnabled: boolean;
  onClose: () => void;
  onNavigate: (sectionId: string) => void;
  onChangeAccent: (ch: AccentChannel) => void;
  onToggleLocale: () => void;
  onToggleSfx: () => void;
  onOpenWork: (work: WorkItem) => void;
}

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  keywords: string;
  run: () => void;
}

export function CommandPalette({
  open,
  locale,
  settings,
  works,
  accent,
  sfxEnabled,
  onClose,
  onNavigate,
  onChangeAccent,
  onToggleLocale,
  onToggleSfx,
  onOpenWork,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const ui = UI_COPY[locale];

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const navCommands: CommandItem[] = settings.navItems.map((nav, idx) => ({
      id: `nav-${nav.id}`,
      group: ui.cmdGroupNav,
      label: nav.enLabel,
      hint: ui.cmdKeyHint(idx + 1),
      keywords: `${nav.label} ${nav.enLabel} ${nav.id}`,
      run: () => {
        onNavigate(nav.id);
        onClose();
      },
    }));

    const accentCommands: CommandItem[] = ACCENT_CHANNELS.map((ch) => ({
      id: `accent-${ch.id}`,
      group: ui.cmdGroupTheme,
      label: `${ch.code} · ${ui.accentNames[ch.id]}`,
      hint: accent === ch.id ? ui.cmdActive : ui.cmdSwitch,
      keywords: `主题 配色 颜色 theme color accent ${ui.accentNames[ch.id]} ${ch.code} ${ch.id}`,
      run: () => {
        onChangeAccent(ch.id);
        onClose();
      },
    }));

    const utilCommands: CommandItem[] = [
      {
        id: 'toggle-locale',
        group: ui.cmdGroupUtil,
        label: ui.cmdSwitchLang,
        hint: locale === 'zh' ? 'ZH → EN' : 'EN → ZH',
        keywords: 'lang language english chinese 中英 双语 语言',
        run: () => {
          onToggleLocale();
          onClose();
        },
      },
      {
        id: 'toggle-sfx',
        group: ui.cmdGroupUtil,
        label: sfxEnabled ? ui.cmdMuteSfx : ui.cmdEnableSfx,
        hint: sfxEnabled ? 'ON → OFF' : 'OFF → ON',
        keywords: 'sound sfx audio mute click synth 音效 静音',
        run: () => {
          onToggleSfx();
          onClose();
        },
      },
      {
        id: 'copy-email',
        group: ui.cmdGroupUtil,
        label: `${ui.cmdCopyEmail} · ${settings.email}`,
        hint: copied ? ui.copiedToast : ui.cmdClipboard,
        keywords: `email mail contact copy 邮箱 联系 ${settings.email}`,
        run: () => {
          navigator.clipboard?.writeText(settings.email).catch(() => {});
          setCopied(true);
          window.setTimeout(() => {
            setCopied(false);
            onClose();
          }, 550);
        },
      },
    ];

    const workCommands: CommandItem[] = works.map((w) => ({
      id: `work-${w.id}`,
      group: ui.cmdGroupArchive,
      label: `${w.enTitle} — ${w.title}`,
      hint: w.year,
      keywords: `${w.title} ${w.enTitle} ${w.category} ${w.tags.join(' ')}`,
      run: () => {
        onNavigate('works');
        onOpenWork(w);
        onClose();
      },
    }));

    return [...navCommands, ...accentCommands, ...utilCommands, ...workCommands];
  }, [
    accent,
    copied,
    locale,
    onChangeAccent,
    onClose,
    onNavigate,
    onOpenWork,
    onToggleLocale,
    onToggleSfx,
    settings,
    sfxEnabled,
    ui,
    works,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filtered, onClose, open, selectedIdx]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'zh' ? '快捷指令面板' : 'Command Palette'}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/72 px-4 pt-[12vh] backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="hw-frame w-full max-w-xl overflow-hidden bg-[#0c1218] shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
      >
        <div className="flex items-center gap-3 border-b border-white/12 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ui.cmdPlaceholder}
            className="w-full bg-transparent text-xs tracking-wide text-[#f3f1e7] placeholder:text-[#f3f1e7]/40 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === 'zh' ? '关闭指令面板' : 'Close command palette'}
            className="flex h-6 w-6 cursor-pointer items-center justify-center border border-white/15 text-[#f3f1e7]/60 hover:border-white/40 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[#f3f1e7]/45">{ui.cmdEmpty}</div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIdx;
              const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
              return (
                <div key={item.id}>
                  {item.group !== prevGroup && (
                    <div className="mt-2 mb-1 px-3 font-mono text-[10px] tracking-[0.16em] text-[#f3f1e7]/42 first:mt-0">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={item.run}
                    className={`flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-[rgba(var(--accent-rgb),0.14)] text-[#f3f1e7]'
                        : 'text-[#f3f1e7]/78 hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {item.id.startsWith('accent-') ? (
                        <Palette className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      ) : item.id === 'toggle-locale' ? (
                        <Globe className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      ) : item.id === 'toggle-sfx' ? (
                        <Volume2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                      ) : item.id === 'copy-email' ? (
                        copied ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                        )
                      ) : (
                        <Terminal className="h-3.5 w-3.5 shrink-0 opacity-60" />
                      )}
                      <span className="truncate text-xs tracking-wide">{item.label}</span>
                    </div>
                    <div className="ml-3 flex shrink-0 items-center gap-2">
                      <span className="border border-white/12 px-1.5 py-0.5 font-mono text-[10px] text-[#f3f1e7]/55">
                        {item.hint}
                      </span>
                      {active && <ArrowRight className="h-3 w-3" style={{ color: 'var(--accent)' }} />}
                    </div>
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.02] px-4 py-2 font-mono text-[10px] tracking-[0.12em] text-[#f3f1e7]/45">
          <span>{ui.cmdFooterHint}</span>
          <span>VIBE.LAB // V2</span>
        </div>
      </div>
    </div>
  );
}
