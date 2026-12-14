import { siteConfig } from '../config/site';
import { localResume } from '../data/resume';
import { localWorks } from '../data/works';
import type { ResumeData, SiteSettings, WorkItem } from '../types/content';

/**
 * Unified Data Layer (Local-First + Optional Sanity CMS)
 * ---------------------------------------------------------------------------
 * Pages & components only call these functions and never couple directly to
 * any CMS SDK. If `VITE_SANITY_PROJECT_ID` is not set or the network fails,
 * everything seamlessly falls back to local static data with zero errors.
 */

const SANITY_PROJECT_ID = import.meta.env.VITE_SANITY_PROJECT_ID as string | undefined;
const SANITY_DATASET = (import.meta.env.VITE_SANITY_DATASET as string | undefined) || 'production';
const SANITY_API_VERSION =
  (import.meta.env.VITE_SANITY_API_VERSION as string | undefined) || '2025-01-01';

async function querySanity<T>(groq: string): Promise<T | null> {
  if (!SANITY_PROJECT_ID) return null;

  const endpoint = `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(
    groq
  )}`;

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4500);
    const res = await fetch(endpoint, { signal: controller.signal });
    window.clearTimeout(timeout);
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: T };
    return json.result ?? null;
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn('[VibeFolio CMS] Sanity fetch failed, using local fallback:', err);
    }
    return null;
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const remote = await querySanity<Partial<SiteSettings>>(
    `*[_type == "siteSettings"][0]{ brandName, brandSubtitle, roleTagline, heroHeadline, heroSubheadline, email, location }`
  );
  if (!remote) return siteConfig;
  return { ...siteConfig, ...remote };
}

export async function getResume(): Promise<ResumeData> {
  const remote = await querySanity<Partial<ResumeData>>(
    `*[_type == "resume"][0]{ name, headline, badges, bioIntro, skills, clients, timeline }`
  );
  if (!remote || !remote.timeline?.length) return localResume;
  return { ...localResume, ...remote };
}

export async function getProjects(): Promise<WorkItem[]> {
  const remote = await querySanity<WorkItem[]>(
    `*[_type == "project" && status == "published"] | order(sortOrder asc) {
      "id": _id,
      "slug": slug.current,
      title,
      enTitle,
      category,
      year,
      summary,
      description,
      tags,
      cover,
      gallery,
      featured,
      sortOrder
    }`
  );
  if (!remote || !remote.length) {
    return [...localWorks].sort((a, b) => a.sortOrder - b.sortOrder);
  }
  return remote;
}

export async function getProjectBySlug(slug: string): Promise<WorkItem | undefined> {
  const all = await getProjects();
  return all.find((item) => item.slug === slug);
}
