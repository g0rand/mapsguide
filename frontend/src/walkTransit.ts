import { planCityJourney, type CityJourney, type Timetable } from './cityJourney';
import { transitFare, type Boarding } from './transitFare';
import { STOP_MINUTES } from './walkPlanner';
import type { UserCoords } from './hooks/useUserLocation';

function itinerary(schedule: Timetable, start: UserCoords, stops: (UserCoords & { name: string })[], now: number, rideAt = -1) {
  const sections: { name: string; trip: CityJourney }[] = [];
  const boardings: Boarding[] = [];
  let origin = start, elapsed = 0;
  for (const stop of stops) {
    const departure = now + elapsed * 1000;
    const trip = planCityJourney(schedule, origin, stop, departure, { requireRide: sections.length === rideAt });
    if (!trip) return;
    const daySecond = (Math.floor(departure / 1000) + 10800) % 86400;
    for (const leg of trip.legs) {
      if (leg.paid) boardings.push({ kind: leg.paid,
        minute: (elapsed + leg.depart - daySecond - (leg.paid === 'metro' ? leg.wait : 0)) / 60 });
    }
    sections.push({ name: stop.name, trip });
    elapsed += trip.legs[trip.legs.length - 1].arrive - daySecond + STOP_MINUTES * 60;
    origin = stop;
  }
  return { sections, minutes: Math.ceil(elapsed / 60), fare: transitFare(boardings), usedTransport: boardings.length > 0 };
}

export function planWalkTransit(schedule: Timetable, start: UserCoords, stops: (UserCoords & { name: string })[], now: number) {
  const fastest = itinerary(schedule, start, stops, now);
  if (!fastest) throw new Error('По расписанию Москвы не найден путь через все выбранные места.');
  if (fastest.usedTransport) return fastest;
  let alternative: typeof fastest | undefined;
  for (let i = 0; i < stops.length; i++) {
    const candidate = itinerary(schedule, start, stops, now, i);
    if (candidate?.usedTransport && (!alternative || candidate.minutes < alternative.minutes)) alternative = candidate;
  }
  return alternative ?? fastest;
}
