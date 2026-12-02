import categories from '../../place-categories.json' with { type: 'json' };
import { placeCategory } from './placeCategory';
import type { PlaceWithDistance } from './types';

export { categories as walkCategories };
export const WALK_STORAGE_KEY = 'mapsguide.walk.v1';

export interface WalkMark {
  id: string;
  name: string;
  category?: string;
  kind: 'saved' | 'hidden';
}

export interface WalkProfile {
  interests: string[];
  marks: WalkMark[];
}

export const emptyWalkProfile: WalkProfile = { interests: [], marks: [] };
const labels = new Map(categories.map(({ id, label }) => [id, label]));
export function walkCategory(place: PlaceWithDistance) {
  const id = placeCategory(place).id;
  return labels.has(id) ? id : undefined;
}

export function parseWalkProfile(raw: string | null): WalkProfile {
  try {
    const data = JSON.parse(raw ?? 'null');
    const interests = Array.isArray(data?.interests)
      ? [...new Set<string>(data.interests.filter((id: string) => labels.has(id)))]
      : [];
    const marks = new Map<string, WalkMark>();
    if (Array.isArray(data?.marks)) {
      for (const mark of data.marks) {
        if (typeof mark?.id !== 'string' || typeof mark.name !== 'string' ||
            (mark.kind !== 'saved' && mark.kind !== 'hidden')) continue;
        marks.set(mark.id, {
          id: mark.id, name: mark.name, kind: mark.kind,
          category: labels.has(mark.category) ? mark.category : undefined,
        });
      }
    }
    return { interests, marks: [...marks.values()] };
  } catch {
    return emptyWalkProfile;
  }
}

export function rankWalk(places: PlaceWithDistance[], profile: WalkProfile) {
  const marks = new Map(profile.marks.map((mark) => [mark.id, mark.kind]));
  const categorySignals = new Map<string, number>();
  for (const { category, kind } of profile.marks) {
    if (!category) continue;
    categorySignals.set(category, (categorySignals.get(category) ?? 0) + (kind === 'saved' ? 1 : -1));
  }

  const ranked = places.flatMap((place) => {
    const mark = marks.get(place.id);
    if (mark === 'hidden') return [];
    const category = walkCategory(place) ?? '';
    const interest = profile.interests.includes(category);
    const signal = Math.max(-2, Math.min(2, categorySignals.get(category) ?? 0));
    const reason = mark === 'saved' ? 'Вы сохранили это место'
      : interest ? `Ваш интерес — «${labels.get(category)}»`
      : signal > 0 ? `Вы сохраняли места из категории «${labels.get(category)}»`
      : 'Рядом с точкой поиска';
    // Bonuses are measured in kilometers so a distant match can still rank below a nearby place.
    const score = place.distance_km - (interest ? 2 : 0) - signal * 0.75;
    return [{ place, saved: mark === 'saved', reason, score }];
  });

  if (!profile.interests.length && !profile.marks.length) return ranked;
  return ranked.sort((a, b) => Number(b.saved) - Number(a.saved) ||
    a.score - b.score || a.place.distance_km - b.place.distance_km);
}
