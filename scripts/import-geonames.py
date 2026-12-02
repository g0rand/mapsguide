"""Build the bundled GeoNames points-of-interest catalogue from allCountries.zip."""
import argparse
import gzip
import json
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    args = parser.parse_args()
    output = ROOT / "data" / "world-places.json.gz"
    temporary = output.with_suffix(".tmp")
    countries = set()
    count = 0

    with ZipFile(args.archive) as archive, archive.open("allCountries.txt") as source:
        with gzip.open(temporary, "wt", encoding="utf-8", compresslevel=6) as target:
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
                target.write(json.dumps(
                    [int(identifier), name.decode(), float(latitude), float(longitude), category, country],
                    ensure_ascii=False, separators=(",", ":"),
                ))
                if country:
                    countries.add(country)
                count += 1
            target.write("]")
    temporary.replace(output)
    print(f"{count:,} places across {len(countries)} country and territory codes")


if __name__ == "__main__":
    main()
