import { supabase } from "./lib/supabase";
export type Row = { id: string; [k: string]: any };
export type Data = Record<string, Row[]>;
export const types: Record<string, string> = {
  subprojects: "subproject",
  researches: "research",
  work_experience: "experience",
  desmen_projects: "desmen_project",
  projects: "project",
  certifications: "certification",
  leadership: "leadership",
  gallery_categories: "gallery",
  gallery_items: "gallery_item",
};
export const tables = [...Object.keys(types), "site_settings", "entity_media"];
export function settings(data: Data): Record<string, string> {
  return Object.fromEntries(data.site_settings.map((x) => [x.key, x.value]));
}
export function media(d: Data, x: Row): Row[] {
  const list = d.entity_media
    .filter((m) => m.entity_id === x.id)
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover));
  return list.length
    ? list
    : x.image_url
      ? [{ id: x.id, media_url: x.image_url, media_type: "image" }]
      : [];
}
export const safe = (s?: string) =>
  s && /^https?:\/\//i.test(s) ? s : undefined;
export async function loadData() {
  const db: Data = {},
    failed: string[] = [];
  await Promise.all(
    tables.map(async (t) => {
      let query = supabase.from(t).select("*");
      if (t !== "site_settings") query = query.order("sort_order");
      const { data, error } = await query.order("id");
      if (error) failed.push(t);
      db[t] = data || [];
    }),
  );
  return { db, failed };
}
export const defaults = {
  education:
    "BSc (Hons) in Science and Technology, Mechatronics specialization\nUva Wellassa University of Sri Lanka · Final results pending\n\nMy first two years combined biology, chemistry, statistics and engineering. In mechatronics, I focused on CAD and manufacturing, embedded systems, digital image processing and signal processing.",
  manuscripts:
    "Two conference manuscripts have been submitted. Decisions are pending.\n\n• Design and Development of a Modular Smart Electric Skateboard with Multi-Mode Riding\n• Neural network obstacle detection and testing for small last-mile electric vehicles\n\nIn preparation — A critical review of vanilla curing methods and a review of multi-crop processing chambers.",
};
