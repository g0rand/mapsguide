import timetableUrl from './surface-timetable.json.gz?url';
import { journeyOptions, type Timetable } from './cityJourney';
import { planWalkTransit } from './walkTransit';

self.onmessage = async ({ data: { origin, destination, stops, now } }) => {
  try {
    const response = await fetch(timetableUrl);
    if (!response.ok) throw new Error();
    const blob = await response.blob();
    const signature = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
    const stream = signature[0] === 31 && signature[1] === 139
      ? blob.stream().pipeThrough(new DecompressionStream('gzip')) : blob.stream();
    const schedule: Timetable = await new Response(stream).json();
    if (stops) {
      try { self.postMessage({ walk: planWalkTransit(schedule, origin, stops, now) }); }
      catch (err) { self.postMessage({ error: err instanceof Error ? err.message : 'Маршрут недоступен.' }); }
      return;
    }
    const options = journeyOptions(schedule, origin, destination, now);
    self.postMessage({ trip: options[0] ?? null, options, updated: schedule.updated });
  } catch {
    self.postMessage({ error: 'Не удалось прочитать расписание. Попробуйте ещё раз.' });
  }
};
