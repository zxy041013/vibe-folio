import { Command, Globe, Volume2, VolumeX } from 'lucide-react';
import { UI_COPY, type Locale } from '../lib/i18n';
import type { SiteSettings } from '../types/content';

export type AccentChannel = 'signal' | 'phosphor' | 'cobalt';

export const ACCENT_CHANNELS: Array<{
  id: AccentChannel;
  code: string;
  hex: string;
}> = [
  { id: 'signal', code: 'CH-01', hex: '#ea6d2f' },
  { id: 'phosphor', code: 'CH-02', hex: '#2dd4bf' },
  { id: 'cobalt', code: 'CH-03', hex: '#38bdf8' },
];

interface NavbarProps {
  settings: SiteSettings;
  locale: Locale;
  activeSection: string;
  accent: AccentChannel;
  sfxEnabled: boolean;
  onToggleLocale: () => void;
  onChangeAccent: (ch: AccentChannel) => void;
  onToggleSfx: () => void;
  onOpenCommand: () => void;
  onNavigate: (sectionId: string) => void;
}

export function Navbar({
  settings,
  locale,
  activeSection,
  accent,
  sfxEnabled,
  onToggleLocale,
  onChangeAccent,
  onToggleSfx,
  onOpenCommand,
  onNavigate,
}: NavbarProps) {
  const ui = UI_COPY[locale];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 border-b border-white/12 bg-[#0b1116]/82 backdrop-blur-md">
        <div className="mx-auto flex h-13 max-w-[1440px] items-center justify-between px-4 md:px-8">
          {/* Left Industrial Model Plate */}
          <button
            type="button"
            onClick={() => onNavigate('hero')}
            className="group flex cursor-pointer items-center gap-2.5 text-left"
          >
            <span
              className="h-2.5 w-2.5 rounded-[1px] transition-transform group-hover:scale-110"
              style={{
                backgroundColor: 'var(--accent)',
                boxShadow: '0 0 10px rgba(var(--accent-rgb), 0.7)',
              }}
            />
            <span className="font-display text-sm font-bold tracking-[0.14em] text-[#f3f1e7]">
              {settings.brandName}
            </span>
            <span className="hidden border-l border-white/15 pl-2.5 font-mono text-[10px] tracking-[0.16em] text-[#f3f1e7]/50 sm:inline">
              UNIT-01
            </span>
          </button>

          {/* Desktop Center Segmented Index */}
          <nav
            aria-label={locale === 'zh' ? '主导航' : 'Primary Navigation'}
            className="hidden h-full items-stretch border-x border-white/10 md:flex"
          >
            {settings.navItems.map((item, idx) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative flex cursor-pointer items-center gap-1.5 border-r border-white/10 px-4 text-xs font-medium tracking-[0.12em] transition-colors last:border-r-0 ${
                    isActive
                      ? 'bg-white/[0.06] text-[#f3f1e7]'
                      : 'text-[#f3f1e7]/60 hover:bg-white/[0.03] hover:text-[#f3f1e7]/95'
                  }`}
                >
                  <span
                    className="font-mono text-[10px] tabular-nums"
                    style={{ color: isActive ? 'var(--accent)' : 'rgba(243,241,231,0.35)' }}
                  >
                    {String(idx).padStart(2, '0')}
                  </span>
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      className="absolute right-0 bottom-0 left-0 h-[2px]"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Hardware Controls: Accent + Lang + SFX + Command */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Accent Channel Swatches */}
            <div
              role="group"
              aria-label={locale === 'zh' ? '切换硬件信号主题色' : 'Switch hardware accent color'}
              className="flex items-center gap-1.5 border border-white/12 bg-white/[0.03] px-2 py-1"
            >
              <span className="hidden text-[10px] tracking-wider text-[#f3f1e7]/50 lg:inline">
                {ui.accentLabel}
              </span>
              {ACCENT_CHANNELS.map((ch) => {
                const selected = accent === ch.id;
                const chName = ui.accentNames[ch.id];
                return (
                  <button
                    key={ch.id}
                    type="button"
                    title={`${ch.code} ${chName}`}
                    aria-label={`${ch.code} ${chName}`}
                    onClick={() => onChangeAccent(ch.id)}
                    className={`flex h-4 w-4 cursor-pointer items-center justify-center rounded-[1px] transition-all ${
                      selected
                        ? 'ring-1 ring-[#f3f1e7] ring-offset-1 ring-offset-[#0b1116]'
                        : 'opacity-55 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: ch.hex }}
                  />
                );
              })}
            </div>

            {/* Bilingual Toggle (中 / EN) */}
            <button
              type="button"
              onClick={onToggleLocale}
              aria-label={locale === 'zh' ? '切换为英文' : 'Switch to Chinese'}
              title={locale === 'zh' ? 'Switch to English' : '切换为简体中文'}
              className="flex h-7 cursor-pointer items-center gap-1 border border-white/12 bg-white/[0.03] px-2 font-mono text-[10px] tracking-[0.1em] text-[#f3f1e7]/80 transition-colors hover:border-[var(--accent)] hover:text-white"
            >
              <Globe className="h-3 w-3" style={{ color: 'var(--accent)' }} />
              <span>{locale === 'zh' ? 'EN' : '中'}</span>
            </button>

            {/* Hardware SFX Toggle */}
            <button
              type="button"
              onClick={onToggleSfx}
              aria-label={sfxEnabled ? ui.cmdMuteSfx : ui.cmdEnableSfx}
              title={sfxEnabled ? ui.sfxOn : ui.sfxOff}
              className={`flex h-7 cursor-pointer items-center gap-1 border px-2 text-[11px] transition-colors ${
                sfxEnabled
                  ? 'border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.14)] text-[#f3f1e7]'
                  : 'border-white/12 bg-white/[0.03] text-[#f3f1e7]/60 hover:border-white/30 hover:text-[#f3f1e7]'
              }`}
            >
              {sfxEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
              <span className="hidden lg:inline">{sfxEnabled ? ui.sfxOn : ui.sfxOff}</span>
            </button>

            {/* Command Palette Button */}
            <button
              type="button"
              onClick={onOpenCommand}
              aria-label="⌘K"
              className="flex h-7 cursor-pointer items-center gap-1 border border-white/15 bg-white/[0.05] px-2 font-mono text-[10px] tracking-[0.1em] text-[#f3f1e7]/85 transition-colors hover:border-[var(--accent)] hover:text-white"
            >
              <Command className="h-3 w-3" style={{ color: 'var(--accent)' }} />
              <span>K</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Industrial Quick-Jump Dock */}
      <nav
        aria-label={locale === 'zh' ? '移动端章节快捷导航' : 'Mobile Section Dock'}
        className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 border-t border-white/14 bg-[#0b1116]/92 backdrop-blur-md md:hidden"
      >
        {settings.navItems.map((item, idx) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={`mob-${item.id}`}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative flex cursor-pointer flex-col items-center justify-center border-r border-white/10 py-2 transition-colors last:border-r-0 ${
                isActive ? 'bg-white/[0.06] text-[#f3f1e7]' : 'text-[#f3f1e7]/52'
              }`}
            >
              {isActive && (
                <span
                  className="absolute top-0 right-0 left-0 h-[2px]"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
              )}
              <span
                className="font-mono text-[9px] tabular-nums"
                style={{ color: isActive ? 'var(--accent)' : 'rgba(243,241,231,0.4)' }}
              >
                {String(idx).padStart(2, '0')}
              </span>
              <span className="mt-0.5 text-[10px] font-medium tracking-wide">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
