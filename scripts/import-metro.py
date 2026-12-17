"""Refresh the Moscow subway graph used by the local route planner."""
import json
import sys
from datetime import date
from pathlib import Path
from urllib.request import urlopen

SOURCE = "https://prodapp.mosmetro.ru/api/schema/v1.0"
OUTPUT = Path(__file__).resolve().parents[1] / "frontend/src/moscowMetro.json"

with (Path(sys.argv[1]).open("rb") if len(sys.argv) > 1 else urlopen(SOURCE, timeout=30)) as response:
    schema = json.load(response)["data"]

lines = {line["id"]: line for line in schema["lines"]
         if not line["perspective"] and line["name"]["ru"].endswith("линия")}
stations = {s["id"]: s for s in schema["stations"]
            if not s["perspective"] and s["lineId"] in lines}
edges = []
for kind in ("connections", "transitions"):
    for edge in schema[kind]:
        a, b = edge["stationFromId"], edge["stationToId"]
        if edge["perspective"] or a not in stations or b not in stations:
            continue
        travel = "ride" if kind == "connections" else "street" if edge["ground"] else "transfer"
        edges.append(dict(a=a, b=b, seconds=edge["pathLength"], kind=travel,
                          both=bool(edge["bi"] and not edge.get("closedBackward"))))

graph = dict(
    source=SOURCE, updated=date.today().isoformat(),
    lines=[dict(id=l["id"], name=l["name"]["ru"], color=l["color"]) for l in lines.values()],
    stations=[dict(id=s["id"], name=s["name"]["ru"], line=s["lineId"],
                   lat=s["location"]["lat"], lng=s["location"]["lon"]) for s in stations.values()],
    edges=edges,
)

# One record per line keeps updates to the snapshot reviewable.
def encode(value):
    return json.dumps(value, ensure_ascii=False)


fields = []
for key, value in graph.items():
    encoded = "[\n    " + ",\n    ".join(map(encode, value)) + "\n  ]" if isinstance(value, list) else encode(value)
    fields.append(f"  {encode(key)}: {encoded}")
OUTPUT.write_text("{\n" + ",\n".join(fields) + "\n}\n", encoding="utf-8")
