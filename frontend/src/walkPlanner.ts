import { rankWalk, walkCategory } from './walk';
import type { WalkProfile } from './walk';
import type { PlaceWithDistance } from './types';
import type { UserCoords } from './hooks/useUserLocation';

export type WalkStop = Pick<ReturnType<typeof rankWalk>[number], 'place' | 'reason'>;
export interface WalkPlan { theme: string; stops: WalkStop[] }
export interface WalkRating { key: string; theme: string; liked: boolean }
export const WALK_RATINGS_KEY = 'mapsguide.walk.ratings.v1';
export const WALK_BUDGETS = [30, 60, 90, 120];
export const STOP_MINUTES = 5;

export function validPoint(point: UserCoords) {
  return Number.isFinite(point.lat) && Number.isFinite(point.lng) &&
    Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180;
}

export function stopPoint(place: PlaceWithDistance): UserCoords {
  return { lat: place.latitude, lng: place.longitude };
}

export function distance(from: UserCoords, to: UserCoords) {
  const radians = Math.PI / 180;
  const a = Math.sin((to.lat - from.lat) * radians / 2) ** 2 +
    Math.cos(from.lat * radians) * Math.cos(to.lat * radians) *
    Math.sin((to.lng - from.lng) * radians / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function planKey(plan: WalkPlan) {
  return JSON.stringify([plan.theme, ...plan.stops.map(stop => stop.place.id).sort()]);
}

export function orderedPlanKey(plan: WalkPlan) {
  return JSON.stringify([plan.theme, ...plan.stops.map(stop => stop.place.id)]);
}

export function parseWalkRatings(raw: string | null): WalkRating[] {
  try {
    const data: unknown = JSON.parse(raw ?? 'null');
    if (!Array.isArray(data)) return [];
    const unique = new Map<string, WalkRating>();
    for (const rating of data) {
      if (typeof rating?.key === 'string' && typeof rating.theme === 'string' && typeof rating.liked === 'boolean') {
        unique.set(rating.key, { key: rating.key, theme: rating.theme, liked: rating.liked });
      }
    }
    return [...unique.values()];
  } catch {
    return [];
  }
}

export function moveStop(stops: WalkStop[], from: number, to: number) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || !stops[from] || !stops[to] || from === to) return stops;
  const next = [...stops];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function suggestWalk(
  places: PlaceWithDistance[], profile: WalkProfile, start: UserCoords, radius: number,
  minutes: number, ratings: WalkRating[], seen: ReadonlySet<string>, random = Math.random,
): WalkPlan | undefined {
  if (!validPoint(start) || !Number.isFinite(radius) || radius <= 0 || radius > 50 ||
      !WALK_BUDGETS.includes(minutes)) return;
  const nearby = places.flatMap(place => {
    const point = stopPoint(place);
    if (!validPoint(point)) return [];
    const km = distance(start, point);
    return km <= radius ? [{ ...place, distance_km: km }] : [];
  });
  const ranked = rankWalk(nearby, profile);
  const rated = new Map(ratings.map(rating => [rating.key, rating.liked]));
  const candidates = new Map<string, { plan: WalkPlan; score: number }>();
  const eligibleThemes = new Map<string, typeof ranked>();
  const maxStops = Math.min(5, Math.floor(minutes / 15));
  // Use a conservative straight-line budget for selection. Only routing supplies a displayed walk time.
  const minutesPerKm = 20;
  const fits = (km: number, stops: number) => km * minutesPerKm + stops * STOP_MINUTES <= minutes;

  function addCandidate(theme: string, stops: typeof ranked, km: number, variety: number, feedback: number) {
    const plan = { theme, stops: [...stops] };
    const key = orderedPlanKey(plan);
    if (seen.has(key) || rated.get(planKey(plan)) === false) return;
    const score = stops.length * 2 + variety * 0.3 - km +
      stops.filter(stop => stop.saved).length * 0.35 + feedback;
    if (score > (candidates.get(key)?.score ?? -Infinity)) candidates.set(key, { plan, score });
  }

  const themeFeedback = new Map<string, number>();
  for (const theme of new Set(profile.interests)) {
    const eligible = ranked.filter(({ place }) => (theme === "mixed" || walkCategory(place) === theme) && fits(place.distance_km, 2));
    eligibleThemes.set(theme, eligible);
    const matching = eligible.slice(0, 40);
    const themeVotes = ratings.filter(rating => rating.theme === theme);
    const themeScore = themeVotes.reduce((sum, vote) => sum + (vote.liked ? 1 : -1), 0);
    const feedback = Math.max(-3, Math.min(3, themeScore)) * 1.5;
    themeFeedback.set(theme, feedback);
    for (const first of matching) {
      const stops = [first];
      const types = new Set([first.place.category]);
      let km = first.place.distance_km;
      while (stops.length < maxStops) {
        const last = stopPoint(stops[stops.length - 1].place);
        const options = matching.flatMap(candidate => {
          const point = stopPoint(candidate.place);
          if (stops.some(stop => stop.place.id === candidate.place.id ||
            distance(stopPoint(stop.place), point) < 0.02)) return [];
          const leg = distance(last, point);
          if (!fits(km + leg, stops.length + 1)) return [];
          const score = leg - (candidate.saved ? 0.2 : 0) - (types.has(candidate.place.category) ? 0 : 0.2);
          return [{ candidate, leg, score }];
        }).sort((a, b) => a.score - b.score);
        const next = options[0];
        if (!next) break;
        stops.push(next.candidate);
        types.add(next.candidate.place.category);
        km += next.leg;
        addCandidate(theme, stops, km, types.size, feedback);
      }
    }
  }
  // When the compact greedy routes are exhausted, check the remaining pairs for a real alternative.
  if (!candidates.size) {
    for (const [theme, eligible] of eligibleThemes) {
      for (const first of eligible) {
        for (const next of eligible) {
          if (first.place.id === next.place.id) continue;
          const leg = distance(stopPoint(first.place), stopPoint(next.place));
          const km = first.place.distance_km + leg;
          if (leg < 0.02 || !fits(km, 2)) continue;
          addCandidate(theme, [first, next], km, first.place.category === next.place.category ? 1 : 2,
            themeFeedback.get(theme) ?? 0);
        }
      }
    }
  }
  const options = [...candidates.values()];
  if (!options.length) return;
  const best = options.reduce((score, option) => Math.max(score, option.score), -Infinity);
  const usedSets = new Set([...seen].map(key => {
    const [theme, ...ids] = JSON.parse(key) as string[];
    return JSON.stringify([theme, ...ids.sort()]);
  }));
  const themeCounts = new Map<string, number>();
  for (const { plan } of options) themeCounts.set(plan.theme, (themeCounts.get(plan.theme) ?? 0) + 1);
  const weights = options.map(({ plan, score }) =>
    Math.exp((score - best) / 2) * (usedSets.has(planKey(plan)) ? 0.3 : 1) / (themeCounts.get(plan.theme) ?? 1));
  let draw = random() * weights.reduce((sum, weight) => sum + weight, 0);
  for (const [index, option] of options.entries()) {
    draw -= weights[index];
    if (draw < 0) return option.plan;
  }
  return options[options.length - 1].plan;
}
