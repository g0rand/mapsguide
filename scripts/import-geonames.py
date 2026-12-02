"""Build the bundled GeoNames points-of-interest catalogue from allCountries.zip."""
import argparse
import gzip
import json
import re
from pathlib import Path
from zipfile import ZipFile

CATEGORIES = {
    "Музей": "S.MUS",
    "Культурный центр": "S.CTRCM",
    "Театр": "S.THTR",
    "Библиотека": "S.LIBR",
    "Историческое место": "S.HSTS S.ANS S.RUIN S.RECG",
    "Памятник": "S.MNMT S.PYR S.PYRS",
    "Замок или дворец": "S.CSTL S.PAL S.FT",
    "Религиозный объект": "S.CH S.MSQE S.TMPL S.MSTY S.SYG S.PGDA",
    "Парк или сад": "L.PRK S.GDN",
    "Природная территория": "L.RESN L.RESW L.RESF",
    "Парк развлечений": "L.AMUS",
    "Зоопарк": "S.ZOO",
    "Площадь": "S.SQR",
    "Башня": "S.TOWR",
    "Маяк": "S.LTHSE",
    "Водопад": "H.FLLS H.FLLSX",
    "Пещера": "S.CAVE",
    "Вулкан": "T.VOL",
    "Источник": "H.SPNG H.SPNGH",
    "Горная вершина": "T.PK T.PKS",
}
CODES = {code.encode(): category for category, codes in CATEGORIES.items() for code in codes.split()}
ROOT = Path(__file__).resolve().parents[1]


def russian_names(archive_path, identifiers):
    """Select current full names explicitly tagged ru, joined by GeoNames ID."""
    selected = {}
    with ZipFile(archive_path) as archive, archive.open("alternateNamesV2.txt") as source:
        for line in source:
            alternate_id, identifier, language, rest = line.rstrip(b"\r\n").split(b"\t", 3)
            if language != b"ru" or identifier not in identifiers:
                continue
            name, preferred, short, colloquial, historic, _, end = rest.split(b"\t")
            if short == b"1" or colloquial == b"1" or historic == b"1" or end:
                continue
            name = name.decode().strip()
            if not re.search(r"[А-Яа-яЁё]", name):
                continue
            rank = (preferred != b"1", int(alternate_id))
            if identifier not in selected or rank < selected[identifier][0]:
                selected[identifier] = (rank, name)
    return {
        int(identifier): [name, rank[1]]
        for identifier, (rank, name) in selected.items()
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", nargs="?", type=Path)
    parser.add_argument("--alternate-names", required=True, type=Path, help="GeoNames alternateNamesV2.zip")
    parser.add_argument("--bundled-names", action="store_true", help="Update the name index for the existing catalog")
    args = parser.parse_args()
    output = ROOT / "data" / "world-places.json.gz"
    if args.bundled_names:
        if args.archive:
            parser.error("--bundled-names uses the existing catalog")
        with gzip.open(output, "rt", encoding="utf-8") as source:
            identifiers = {str(row[0]).encode() for row in json.load(source) if row[5] == "RU"}
        names = russian_names(args.alternate_names, identifiers)
        index = ROOT / "data" / "geonames-ru.json"
        temporary = index.with_suffix(".tmp")
        with temporary.open("w", encoding="utf-8", newline="\n") as target:
            json.dump(names, target, ensure_ascii=False, sort_keys=True, indent=2)
            target.write("\n")
        temporary.replace(index)
        print(f"GeoNames ru names: {len(names):,}/{len(identifiers):,}")
        return
    if not args.archive:
        parser.error("allCountries.zip is required for a full import")
    temporary = output.with_suffix(".tmp")
    countries = set()
    count = 0

    with ZipFile(args.archive) as archive:
        with archive.open("allCountries.txt") as source:
            identifiers = set()
            for line in source:
                fields = line.rstrip(b"\r\n").split(b"\t", 9)
                if fields[8] == b"RU" and fields[6] + b"." + fields[7] in CODES:
                    identifiers.add(fields[0])
        names = russian_names(args.alternate_names, identifiers)

        with archive.open("allCountries.txt") as source, gzip.open(
            temporary, "wt", encoding="utf-8", compresslevel=6
        ) as target:
            target.write("[")
            for line in source:
                fields = line.rstrip(b"\r\n").split(b"\t", 10)
                category = CODES.get(fields[6] + b"." + fields[7])
                if category is None:
                    continue
                identifier, name, _, _, latitude, longitude = fields[:6]
                if not name.strip():
                    continue
                country = fields[8].decode()
                if count:
                    target.write(",")
                row = [int(identifier), name.decode(), float(latitude), float(longitude), category, country]
                if country == "RU":
                    row.append(names.get(row[0], []))
                target.write(json.dumps(row, ensure_ascii=False, separators=(",", ":")))
                if country:
                    countries.add(country)
                count += 1
            target.write("]")
    temporary.replace(output)
    print(f"{count:,} places across {len(countries)} country and territory codes")


if __name__ == "__main__":
    main()
