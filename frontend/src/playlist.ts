import categories from '../../place-categories.json' with { type: 'json' };
import { placeCategory } from './placeCategory';
import type { PlaceWithDistance } from './types';

export const PLAYLIST_STORAGE_KEY = 'mapsguide.playlist.v1';
export const LEGACY_WALK_STORAGE_KEY = 'mapsguide.walk.v1';
export const PLAYLIST_EVENT = 'mapsguide:playlist-change';

export type PlaylistInteractionKind = 'selected' | 'saved' | 'hidden' | 'liked' | 'disliked';

export interface PlaylistInteraction {
  id: string;
  name: string;
  category?: string;
  kind: PlaylistInteractionKind;
  at: number;
}

export interface PlaylistProfile {
  interests: string[];
  dislikedInterests: string[];
  weights: Record<string, number>;
  interactions: PlaylistInteraction[];
  recommendationHistory: string[];
}

export interface PlaylistRecommendation {
  place: PlaceWithDistance;
  score: number;
  saved: boolean;
  reason: string;
  factors: string[];
}

export const emptyPlaylistProfile: PlaylistProfile = {
  interests: [],
  dislikedInterests: [],
  weights: {},
  interactions: [],
  recommendationHistory: [],
};

const labels = new Map(categories.map(({ id, label }) => [id, label]));

export function categoryId(place: PlaceWithDistance): string | undefined {
  const id = placeCategory(place).id;
  return labels.has(id) ? id : undefined;
}

export function categoryLabel(id?: string): string {
  return id ? labels.get(id) ?? 'другая тема' : 'разные темы';
}

function isInteractionKind(value: unknown): value is PlaylistInteractionKind {
  return value === 'selected' || value === 'saved' || value === 'hidden' ||
    value === 'liked' || value === 'disliked';
}

function normalizeInterests(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === 'string' && labels.has(id)))];
}

export function parsePlaylistProfile(raw: string | null, legacyRaw: string | null = null): PlaylistProfile {
  try {
    const data = JSON.parse(raw ?? 'null');
    const legacy = JSON.parse(legacyRaw ?? 'null');
    const interactions = new Map<string, PlaylistInteraction>();
    const addInteraction = (value: unknown, fallbackAt: number) => {
      if (!value || typeof value !== 'object') return;
      const item = value as Record<string, unknown>;
      if (typeof item.id !== 'string' || typeof item.name !== 'string' || !isInteractionKind(item.kind)) return;
      interactions.set(`${item.id}:${item.kind}`, {
        id: item.id,
        name: item.name,
        category: typeof item.category === 'string' && labels.has(item.category) ? item.category : undefined,
        kind: item.kind,
        at: typeof item.at === 'number' && Number.isFinite(item.at) ? item.at : fallbackAt,
      });
    };

    if (Array.isArray(data?.interactions)) data.interactions.forEach((item: unknown) => addInteraction(item, 0));
    if (Array.isArray(legacy?.marks)) {
      legacy.marks.forEach((mark: unknown) => {
        if (!mark || typeof mark !== 'object') return;
        const item = mark as Record<string, unknown>;
        addInteraction({ ...item, kind: item.kind === 'saved' ? 'saved' : 'hidden' }, 0);
      });
    }

    const history: string[] = Array.isArray(data?.recommendationHistory)
      ? Array.from(new Set<string>(data.recommendationHistory.filter((id: unknown): id is string => typeof id === 'string')))
      : [];
    const interests = normalizeInterests(data?.interests ?? legacy?.interests);
    const dislikedInterests = normalizeInterests(data?.dislikedInterests ?? legacy?.dislikedInterests).filter((id) => !interests.includes(id));
    const weights: Record<string, number> = {};
    if (data?.weights && typeof data.weights === 'object') {
      for (const [id, value] of Object.entries(data.weights)) {
        if (labels.has(id) && typeof value === 'number' && Number.isFinite(value)) {
          weights[id] = Math.max(1, Math.min(3, value));
        }
      }
    }
    return { interests, dislikedInterests, weights, interactions: [...interactions.values()], recommendationHistory: history };
  } catch {
    return emptyPlaylistProfile;
  }
}

export function readPlaylistProfile(): PlaylistProfile {
  if (typeof window === 'undefined') return emptyPlaylistProfile;
  try {
    return parsePlaylistProfile(
      window.localStorage.getItem(PLAYLIST_STORAGE_KEY),
      window.localStorage.getItem(LEGACY_WALK_STORAGE_KEY),
    );
  } catch {
    return emptyPlaylistProfile;
  }
}

export function writePlaylistProfile(profile: PlaylistProfile): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new CustomEvent(PLAYLIST_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function updatePlaylistProfile(update: (profile: PlaylistProfile) => PlaylistProfile): boolean {
  return writePlaylistProfile(update(readPlaylistProfile()));
}

export function recordPlaylistInteraction(place: PlaceWithDistance, kind: PlaylistInteractionKind): boolean {
  const category = categoryId(place);
  return updatePlaylistProfile((profile) => {
    const interactions = profile.interactions.filter((item) => item.id !== place.id || item.kind !== kind);
    interactions.push({ id: place.id, name: place.name, category, kind, at: Date.now() });
    const recommendationHistory = kind === 'selected' || kind === 'liked' || kind === 'disliked' || kind === 'hidden'
      ? [...new Set([...profile.recommendationHistory, place.id])].slice(-300)
      : profile.recommendationHistory;
    return { ...profile, interactions: interactions.slice(-500), recommendationHistory };
  });
}

function signalFor(kind: PlaylistInteractionKind): number {
  return { saved: 3, liked: 4, selected: 1, disliked: -4, hidden: -6 }[kind];
}

export function rankPlaylist(places: PlaceWithDistance[], profile: PlaylistProfile, radiusKm: number): PlaylistRecommendation[] {
  const interactionsByPlace = new Map<string, PlaylistInteraction[]>();
  const categorySignals = new Map<string, number>();
  for (const interaction of profile.interactions) {
    const list = interactionsByPlace.get(interaction.id) ?? [];
    list.push(interaction);
    interactionsByPlace.set(interaction.id, list);
    if (interaction.category) categorySignals.set(interaction.category, (categorySignals.get(interaction.category) ?? 0) + signalFor(interaction.kind));
  }
  const history = new Set(profile.recommendationHistory);
  const ranked = places.flatMap((place) => {
    if (place.distance_km > radiusKm) return [];
    const category = categoryId(place);
    const interactions = interactionsByPlace.get(place.id) ?? [];
    if (interactions.some(({ kind }) => kind === 'hidden' || kind === 'disliked')) return [];
    if (history.has(place.id)) return [];
    const saved = interactions.some(({ kind }) => kind === 'saved');
    const liked = interactions.some(({ kind }) => kind === 'liked');
    const signal = category ? categorySignals.get(category) ?? 0 : 0;
    const interestMatch = Boolean(category && profile.interests.includes(category));
    const dislikedMatch = Boolean(category && profile.dislikedInterests.includes(category));
    const proximity = Math.max(0, 1 - place.distance_km / Math.max(radiusKm, 0.5));
    const score = signal + (interestMatch ? 5 * (profile.weights[category ?? ''] ?? 1) : 0) - (dislikedMatch ? 8 : 0) + proximity * 2 + (liked ? 2 : 0) + (saved ? 1 : 0);
    const factors = [
      interestMatch ? `совпадает с темой «${categoryLabel(category)}»` : '',
      dislikedMatch ? `категория «${categoryLabel(category)}» отмечена как нежелательная` : '',
      signal > 0 ? 'похож на места, которые вам понравились или которые вы сохранили' : '',
      proximity > 0.65 ? 'находится близко' : '',
      !profile.interactions.length ? 'это стартовая подборка рядом с выбранной точкой' : '',
    ].filter(Boolean);
    return [{
      place,
      score,
      saved,
      factors,
      reason: factors.join(' · ') || `новое место в радиусе ${radiusKm} км`,
    }];
  });
  return ranked.sort((a, b) => b.score - a.score || a.place.distance_km - b.place.distance_km).slice(0, 12);
}
