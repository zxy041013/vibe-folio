import { useEffect, useMemo, useRef, useState } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { Navbar, type AccentChannel } from './components/Navbar';
import { OneShotStage } from './components/OneShotStage';
import { siteConfig } from './config/site';
import { localResume } from './data/resume';
import { localWorks } from './data/works';
import { getProjects, getResume, getSiteSettings } from './lib/cms';
import { getLocalizedData, type Locale } from './lib/i18n';
import { playHardwareClick } from './lib/synthSound';
import type { ResumeData, SiteSettings, WorkItem } from './types/content';

function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'zh';
  try {
    const saved = window.localStorage.getItem('vibelab_lang');
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // ignore
  }
  return 'zh';
}

export function App() {
  const [cmsSettings, setCmsSettings] = useState<SiteSettings>(siteConfig);
  const [cmsResume, setCmsResume] = useState<ResumeData>(localResume);
  const [cmsWorks, setCmsWorks] = useState<WorkItem[]>(localWorks);

  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [accent, setAccent] = useState<AccentChannel>('signal');
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(false);
  const [commandOpen, setCommandOpen] = useState<boolean>(false);
  const [externalWorkToOpen, setExternalWorkToOpen] = useState<WorkItem | null>(null);
  const jumpTargetRef = useRef<((sectionId: string) => void) | null>(null);

  const { settings, resume, works } = useMemo(
    () => getLocalizedData(locale, cmsSettings, cmsResume, cmsWorks),
    [cmsResume, cmsSettings, cmsWorks, locale]
  );

  // Sync accent & document lang/title
  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    document.title =
      locale === 'zh'
        ? 'VIBE.LAB // UNIT-01 — 工业硬件实验室风个人作品集'
        : 'VIBE.LAB // UNIT-01 — Interactive Hardware Lab Portfolio';
    try {
      window.localStorage.setItem('vibelab_lang', locale);
    } catch {
      // ignore
    }
  }, [locale]);

  // Hydrate from Sanity CMS if configured, seamlessly keeping local fallback otherwise
  useEffect(() => {
    let mounted = true;
    Promise.all([getSiteSettings(), getResume(), getProjects()]).then(([s, r, w]) => {
      if (!mounted) return;
      setCmsSettings(s);
      setCmsResume(r);
      setCmsWorks(w);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Global keyboard shortcuts: ⌘K / Ctrl+K for Command Palette, 1-5 to jump modules
  useEffect(() => {
    const sectionOrder = ['hero', 'biography', 'lab', 'works', 'outro'];
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((open) => !open);
        return;
      }
      if (commandOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= 5 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        jumpTargetRef.current?.(sectionOrder[num - 1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen]);

  const handleChangeAccent = (ch: AccentChannel) => {
    setAccent(ch);
    if (sfxEnabled) {
      const freqs: Record<AccentChannel, number> = { signal: 640, phosphor: 740, cobalt: 840 };
      playHardwareClick(freqs[ch], 0.028);
    }
  };

  const handleToggleLocale = () => {
    setLocale((prev) => (prev === 'zh' ? 'en' : 'zh'));
    if (sfxEnabled) playHardwareClick(700, 0.024);
  };

  const handleToggleSfx = () => {
    setSfxEnabled((prev) => {
      const next = !prev;
      if (next) playHardwareClick(760, 0.03);
      return next;
    });
  };

  return (
    <div className="relative min-h-screen bg-[#10171d] text-[#f3f1e7]">
      <Navbar
        settings={settings}
        locale={locale}
        activeSection={activeSection}
        accent={accent}
        sfxEnabled={sfxEnabled}
        onToggleLocale={handleToggleLocale}
        onChangeAccent={handleChangeAccent}
        onToggleSfx={handleToggleSfx}
        onOpenCommand={() => setCommandOpen(true)}
        onNavigate={(id) => jumpTargetRef.current?.(id)}
      />

      <main>
        <OneShotStage
          settings={settings}
          resume={resume}
          works={works}
          locale={locale}
          sfxEnabled={sfxEnabled}
          externalWorkToOpen={externalWorkToOpen}
          onClearExternalWork={() => setExternalWorkToOpen(null)}
          onOpenCommand={() => setCommandOpen(true)}
          onActiveSectionChange={setActiveSection}
          jumpTargetRef={jumpTargetRef}
        />
      </main>

      <CommandPalette
        open={commandOpen}
        locale={locale}
        settings={settings}
        works={works}
        accent={accent}
        sfxEnabled={sfxEnabled}
        onClose={() => setCommandOpen(false)}
        onNavigate={(id) => jumpTargetRef.current?.(id)}
        onChangeAccent={handleChangeAccent}
        onToggleLocale={handleToggleLocale}
        onToggleSfx={handleToggleSfx}
        onOpenWork={(w) => setExternalWorkToOpen(w)}
      />
    </div>
  );
}

export default App;
