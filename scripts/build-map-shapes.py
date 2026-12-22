"""Draws src/lib/map-shapes.json from Natural Earth (public domain).

Run it only if the map or the list of cities changes. Get ne_50m_admin_1_states_provinces.geojson
and ne_50m_lakes.geojson from https://github.com/nvkelso/natural-earth-vector/tree/master/geojson, then:

    python3 scripts/build-map-shapes.py <folder with both files>
"""
import csv, json, math, sys
from pathlib import Path

SRC, ROOT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
WIDTH, TOP, BOTTOM = 1600, 740, 1665  # map units; Canada spans the full width, cropped to the band with the cities
LAKES = ("Superior", "Huron", "Erie", "Ontario", "Michigan", "Winnipeg", "Winnipegosis", "Manitoba", "Athabasca")

# Lambert conformal conic, standard parallels 49 and 68, centred on 94 W.
p1, p2, centre = math.radians(49), math.radians(68), math.radians(-94)
half = lambda lat: math.tan(math.pi / 4 + lat / 2)
n = math.log(math.cos(p1) / math.cos(p2)) / math.log(half(p2) / half(p1))
f = math.cos(p1) * half(p1) ** n / n


def project(lon, lat):
    rho, theta = f / half(math.radians(lat)) ** n, n * (math.radians(lon) - centre)
    return rho * math.sin(theta), rho * math.cos(theta)


def polygons(feature):
    g = feature["geometry"]
    return g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]


def thin(line, tolerance):
    """Douglas-Peucker."""
    if len(line) < 3:
        return line
    (ax, ay), (bx, by) = line[0], line[-1]
    length, worst, at = math.hypot(bx - ax, by - ay), 0, 0
    for i, (x, y) in enumerate(line[1:-1], 1):
        d = abs((by - ay) * (x - ax) - (bx - ax) * (y - ay)) / length if length else math.hypot(x - ax, y - ay)
        if d > worst:
            worst, at = d, i
    return thin(line[: at + 1], tolerance)[:-1] + thin(line[at:], tolerance) if worst > tolerance else [line[0], line[-1]]


def clip(ring):
    """Sutherland-Hodgman against a box a little larger than the visible band."""
    for axis, limit, sign in ((1, TOP - 20, 1), (1, BOTTOM + 20, -1), (0, -20, 1), (0, WIDTH + 20, -1)):
        out = []
        for i, b in enumerate(ring):
            a = ring[i - 1]
            ina, inb = sign * (a[axis] - limit) >= 0, sign * (b[axis] - limit) >= 0
            if ina != inb:
                t = (limit - a[axis]) / (b[axis] - a[axis])
                out.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
            if inb:
                out.append(b)
        ring = out
        if not ring:
            return []
    return ring


def area(ring):
    return abs(sum(ring[i - 1][0] * p[1] - p[0] * ring[i - 1][1] for i, p in enumerate(ring))) / 2


def draw(features, tolerance=0.9, smallest=30):
    d = ""
    for feature in features:
        for polygon in polygons(feature):
            for i, ring in enumerate(polygon):
                pts = clip([place(*c[:2]) for c in ring[:-1]])
                if len(pts) < 3 or area(pts) < smallest:
                    continue
                pts = pts + pts[:1]
                mid = len(pts) // 2
                pts = thin(pts[: mid + 1], tolerance)[:-1] + thin(pts[mid:], tolerance)[:-1]
                d += "M" + "L".join(f"{x:.0f} {y:.0f}" for x, y in pts) + "Z"
    return d


regions = json.loads((SRC / "ne_50m_admin_1_states_provinces.geojson").read_text())["features"]
canada = [r for r in regions if r["properties"]["adm0_a3"] == "CAN"]
usa = [r for r in regions if r["properties"]["adm0_a3"] == "USA" and r["properties"]["postal"] not in ("HI",)]
raw = [project(*c[:2]) for r in canada for p in polygons(r) for ring in p for c in ring]
left, top = min(x for x, _ in raw), min(y for _, y in raw)
scale = WIDTH / (max(x for x, _ in raw) - left)


def place(lon, lat):
    x, y = project(lon, lat)
    return (x - left) * scale, (y - top) * scale


lakes = [l for l in json.loads((SRC / "ne_50m_lakes.geojson").read_text())["features"] if any(w in (l["properties"]["name"] or "") for w in LAKES)]
with open(ROOT / "data/cities.csv") as fh:
    cities = {c["city_id"]: [round(v) for v in place(float(c["lon"]), float(c["lat"]))] for c in csv.DictReader(fh)}

shapes = {"viewBox": [0, TOP, WIDTH, BOTTOM - TOP], "provinces": [draw([r]) for r in canada], "usa": draw(usa), "lakes": draw(lakes), "cities": cities}
shapes["provinces"] = [p for p in shapes["provinces"] if p]
out = ROOT / "src/lib/map-shapes.json"
out.write_text(json.dumps(shapes, separators=(",", ":")) + "\n")
print(out, out.stat().st_size, cities)
