"""Build the browser timetable from a Moscow GTFS zip (Mobility Database mdb-3226).

Usage: python scripts/import-surface.py feed.zip YYYY-MM-DD
The date identifies the source snapshot and filters out expired services.
"""
import csv
import gzip
import io
import json
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

source_date = sys.argv[2]
archive = zipfile.ZipFile(sys.argv[1])


def rows(table):
    with archive.open(table + ".txt") as raw:
        yield from csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig"))


def seconds(clock):
    h, m, s = map(int, clock.split(":"))
    return h * 3600 + m * 60 + s


stops, stop_ids = [], {}
for stop in rows("stops"):
    stop_ids[stop["stop_id"]] = len(stops)
    stops.append([stop["stop_name"], round(float(stop["stop_lat"]), 6), round(float(stop["stop_lon"]), 6)])

routes = {r["route_id"]: (r["route_short_name"], "tram" if r["route_type"] == "0" else "bus")
          for r in rows("routes") if r["route_type"] in ("0", "3")}
services, service_ids = [], {}
days = "monday tuesday wednesday thursday friday saturday sunday".split()
for row in rows("calendar"):
    if row["end_date"] < source_date.replace("-", ""):
        continue
    service_ids[row["service_id"]] = len(services)
    services.append([int(row["start_date"]), int(row["end_date"]), "".join(row[d] for d in days)])

trips = {t["trip_id"]: (t["route_id"], service_ids[t["service_id"]]) for t in rows("trips")
         if t["route_id"] in routes and t["service_id"] in service_ids}
times = defaultdict(list)
for row in rows("stop_times"):
    if row["trip_id"] in trips and row["stop_id"] in stop_ids:
        times[row["trip_id"]].append((int(row["stop_sequence"]), stop_ids[row["stop_id"]],
                                      seconds(row["arrival_time"]), seconds(row["departure_time"])))

# Share stop sequences and timing profiles. Every trip retains its scheduled departure.
patterns = defaultdict(lambda: defaultdict(list))
for trip_id, timetable in times.items():
    if len(timetable) < 2:
        continue
    timetable.sort()
    route, service = trips[trip_id]
    start = timetable[0][2]
    offsets = []
    previous = start
    for _, _, arrival, departure in timetable:
        if arrival < previous - 43200:  # feeds can roll over at midnight
            arrival += 86400
        if departure < arrival - 43200:
            departure += 86400
        if not previous <= arrival <= departure:
            break
        offsets.extend((arrival - start, departure - start))
        previous = departure
    else:
        stops_key = tuple(item[1] for item in timetable)
        patterns[route, stops_key][service, tuple(offsets)].append(start)

data = dict(updated=source_date, stops=stops, services=services, patterns=[
    [*routes[route], seq, [[service, offsets, sorted(set(starts))] for (service, offsets), starts in profiles.items()]]
    for (route, seq), profiles in patterns.items()
])
output = Path(__file__).resolve().parents[1] / "frontend/src/surface-timetable.json.gz"
output.write_bytes(gzip.compress(json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode(), mtime=0))
print(len(patterns), "directional patterns,", len({route for route, seq in patterns}), "routes,", output.stat().st_size, "bytes")
