"""Read-only source audit. Run with Python 3 from any directory.

Usage: python audit_dataset.py [path-to-original-zip]
Writes derived audit files and a byte-for-byte source snapshot beside this script.
"""
import csv
import json
import re
import sys
import zipfile
from collections import Counter, defaultdict, deque
from datetime import date
from pathlib import Path, PurePosixPath

OUT = Path(__file__).resolve().parent
ZIP = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT.parent / "CommutePlus_Karachi_Intercity_Complete_JSON_Pack.zip"

def populated(value):
    return value is not None and value != "" and value != [] and value != {}

def write_csv(name, columns, rows):
    with (OUT / name).open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=columns)
        w.writeheader()
        w.writerows(rows)

def write_json(name, obj):
    (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

with zipfile.ZipFile(ZIP) as archive:
    data = {}
    for info in archive.infolist():
        path = PurePosixPath(info.filename)
        if path.is_absolute() or ".." in path.parts:
            raise ValueError("Unexpected archive path")
        dest = OUT / "source_snapshot" / Path(*path.parts)
        if info.is_dir():
            dest.mkdir(parents=True, exist_ok=True)
            continue
        raw = archive.read(info)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(raw)
        if path.suffix.lower() == ".json":
            data[info.filename] = json.loads(raw.decode("utf-8-sig"))

def get(name):
    return data["data/" + name + ".json"]

routes = get("karachi/routes")
local = get("karachi/local_bus_routes")
stops = get("karachi/stops")
links = get("karachi/route_stops")
connections = get("karachi/route_connections")
qingqi = get("karachi/chingchi_routes")
fares = get("karachi/fares")
operators = get("karachi/operators")
inter = get("intercity/routes")
inter_ops = get("intercity/operators")
terminals = get("intercity/terminals")
prov = get("sindh/provincial_routes")
sources = get("metadata/sources")
meta = get("metadata/metadata")

descriptions = {
    "README.md": ("1 document", "Package description and status definitions", "Pack-wide", "Narrative only; no license grant found", "Read provenance and limitations"),
    "data/metadata/metadata.json": ("1 object", "version, generated_at, counts, critical_gaps", "Pack-wide", "Summary populated; not independent validation", "Version and scope display"),
    "data/metadata/sources.json": ("source entries", "name, url, source_type, accessed_on, notes", "Pakistan / Karachi / Sindh", "26 entries; some have no URL; no explicit license field", "Provenance register"),
    "data/sindh/provincial_routes.json": ("route records", "route_id, city, origin, destination, via, distance_km, status, sources", "Seven Sindh city areas", "Names and via lists; no coordinates, trips or schedules", "Provincial route directory, separate from Karachi intercity"),
    "data/karachi/local_bus_routes.json": ("route records", "route_id, short_name, start_stop, end_stop, status, timings, sources", "Karachi", "51 records also in routes.json; 47 listed, 4 legacy; no usable times", "Unverified local directory"),
    "data/karachi/fares.json": ("fare references", "fare_id, route_id, fare_type, min_pkr, max_pkr, confidence, sources", "Karachi / intercity reference", "All low confidence; only two route-specific references", "Labelled estimates or historical context only"),
    "data/karachi/stops.json": ("stop records", "stop_id, name, lat, lng, geocode_status, route_ids", "Karachi", "392 names; no coordinates; 65 not referenced by route_stops", "Searchable names after reconciliation"),
    "data/karachi/routes.json": ("route records", "route_id, short_name, mode, start_stop, end_stop, via, status, sources", "Karachi", "22 formal and 51 local records; no geometry or trip schedules", "Route directory with status labels"),
    "data/karachi/operators.json": ("operator entries", "operator_id, name, modes, service_area, website, notes", "Karachi / Pakistan", "16 entries include authorities and placeholders", "Operator and authority lookup"),
    "data/karachi/route_connections.json": ("overlap records", "connection_id, mode, route_a, route_b, qingqi_route_ids, overlap_percent", "Karachi", "45 bus overlaps and 3 Qingqi overlaps; no boarding transfer edges", "Research context only"),
    "data/karachi/route_stops.json": ("sequence rows", "route_id, stop_id, sequence, direction", "Karachi", "469 outbound rows for 31 routes; backlinks incomplete", "Ordered candidate stops, subject to validation"),
    "data/karachi/chingchi_routes.json": ("route label records", "route_id, route_code, mapped_landmarks, operational_status, sources", "Karachi", "11 labels; no ordered stops or confirmed current operations", "Research label and overlap discovery"),
    "data/intercity/routes.json": ("destination / route records", "route_id, origin_city, destination_city, operator_ids, terminal IDs, departures, sources", "Karachi to 18 listed destinations", "One operator route page, two other specific listings, 15 directory entries; no departures", "Destination discovery with evidence labels"),
    "data/intercity/operators.json": ("operator entries", "operator_id, name, modes, website, phone, notes", "Pakistan / Sindh", "10 entries including unassigned placeholder; not a service list", "Operator directory"),
    "data/intercity/terminals.json": ("terminal entries", "terminal_id, name, city, address, phone, operator_ids, sources", "Karachi and Hyderabad", "4 entries; no coordinates; 3 Karachi, 1 Hyderabad", "Terminal contact directory"),
}
inventory = []
with zipfile.ZipFile(ZIP) as archive:
    names = [i.filename for i in archive.infolist()]
    dirs = set()
    for n in names:
        p = PurePosixPath(n)
        dirs.update(str(x) for x in p.parents if str(x) != ".")
    for d in sorted(dirs):
        inventory.append(dict(path=d + "/", type="directory (inferred)", records="", unit="", important_fields="", coverage="", completeness="Implicit archive directory", potential_use=""))
    for n in names:
        if n.endswith("/"):
            continue
        unit, fields, coverage, completeness, use = descriptions.get(n, ("unknown", "", "", "Not profiled", "Inspect manually"))
        obj = data.get(n)
        count = (1 if n == "data/metadata/metadata.json" else len(obj)) if isinstance(obj, (list, dict)) else 1
        inventory.append(dict(path=n, type=PurePosixPath(n).suffix.lstrip("."), records=count, unit=unit, important_fields=fields, coverage=coverage, completeness=completeness, potential_use=use))
write_csv("dataset_inventory.csv", ["path", "type", "records", "unit", "important_fields", "coverage", "completeness", "potential_use"], inventory)

# Raw top-level field occupancy is descriptive only. It is not verification.
profile = []
for name, obj in data.items():
    if isinstance(obj, list):
        records = obj
    elif name == "data/metadata/sources.json":
        records = list(obj.values())
    else:
        records = [obj]
    for field in sorted(set().union(*(r.keys() for r in records))):
        count = sum(populated(r.get(field)) for r in records)
        profile.append(dict(file=name, field=field, populated=count, records=len(records), percent=round(100*count/len(records), 2)))
write_csv("field_coverage.csv", ["file", "field", "populated", "records", "percent"], profile)

quality = []
def check(code, scope, severity, tested, bad, finding, examples, action):
    quality.append(dict(check_id=code, scope=scope, severity=severity, tested=tested, affected=bad, finding=finding, examples=" | ".join(str(x) for x in list(examples)[:8]), recommendation=action))

id_sets = {}
for name, rows, key in [
    ("karachi routes",routes,"route_id"),("local routes",local,"route_id"),
    ("stops",stops,"stop_id"),("operators",operators,"operator_id"),
    ("fares",fares,"fare_id"),("Qingqi",qingqi,"route_id"),
    ("connections",connections,"connection_id"),("intercity routes",inter,"route_id"),
    ("intercity operators",inter_ops,"operator_id"),("terminals",terminals,"terminal_id"),
    ("provincial routes",prov,"route_id")]:
    counts = Counter(r.get(key) for r in rows)
    bad = [k for k,v in counts.items() if not populated(k) or v > 1]
    check("id_" + name.replace(" ","_"), name, "error", len(rows), sum(counts[k] for k in bad), "Missing or duplicate primary ID", bad, "Resolve IDs before import.")
    id_sets[name] = set(counts)
R=id_sets["karachi routes"]; S=id_sets["stops"]; O=id_sets["operators"]; F=id_sets["fares"]
Q=id_sets["Qingqi"]; I=id_sets["intercity operators"]; T=id_sets["terminals"]
def refcheck(code, pairs, valid, action):
    bad = [(owner, value) for owner,value in pairs if value not in valid]
    check(code, code, "error", len(pairs), len(bad), "Unresolved nonempty references", bad, action)
refcheck("sequence_route", [(x["stop_id"],x["route_id"]) for x in links], R, "Reconcile route IDs.")
refcheck("sequence_stop", [(x["route_id"],x["stop_id"]) for x in links], S, "Reconcile stop IDs.")
refcheck("stop_route", [(x["stop_id"],v) for x in stops for v in x.get("route_ids",[])], R, "Reconcile stop backlinks.")
refcheck("route_operator", [(x["route_id"],x["operator_id"]) for x in routes if populated(x.get("operator_id"))], O, "Resolve operator IDs.")
refcheck("route_fare", [(x["route_id"],x["fare_id"]) for x in routes if populated(x.get("fare_id"))], F, "Resolve fare IDs.")
refcheck("fare_route", [(x["fare_id"],x["route_id"]) for x in fares if populated(x.get("route_id"))], R, "Resolve fare route IDs.")
refcheck("qingqi_overlap", [(x["connection_id"],v) for x in connections for v in x.get("qingqi_route_ids",[])], Q, "Resolve Qingqi IDs.")
refcheck("intercity_operator", [(x["route_id"],v) for x in inter for v in x["operator_ids"]], I, "Resolve operator IDs.")
refcheck("intercity_terminal", [(x["route_id"],v) for x in inter for k in ("origin_terminal_ids","destination_terminal_ids") for v in x[k]], T, "Resolve terminal IDs.")
refcheck("terminal_operator", [(x["terminal_id"],v) for x in terminals for v in x["operator_ids"]], I, "Resolve operator IDs.")
source_rows = routes + local + qingqi + connections + fares + operators + inter + inter_ops + terminals + prov
refcheck("source_ids", [(str(x.get("route_id",x.get("fare_id",x.get("connection_id",x.get("terminal_id","entry"))))),v) for x in source_rows for v in x.get("sources",[])], set(sources), "Preserve and resolve source references.")
by_stop=defaultdict(set); by_route=defaultdict(list)
for x in links:
    by_stop[x["stop_id"]].add(x["route_id"])
    by_route[x["route_id"]].append(x)
bad=[x["stop_id"] for x in stops if set(x.get("route_ids",[])) != by_stop[x["stop_id"]]]
check("stop_backlinks","stops","warning",len(stops),len(bad),"Stored route_ids differ from sequence-derived memberships",bad,"Rebuild inverse memberships from validated sequence rows in a derived database.")
bad=[x["stop_id"] for x in stops if not by_stop[x["stop_id"]]]
check("unlinked_stops","stops","warning",len(stops),len(bad),"No route_stops membership",bad,"Identify source and route membership before routing.")
seq=Counter((x["route_id"],x["direction"],x["sequence"]) for x in links)
check("sequence_key","route_stops","error",len(links),sum(v-1 for v in seq.values() if v>1),"Duplicate route/direction/sequence keys",[k for k,v in seq.items() if v>1],"Resolve duplicate sequence keys.")
groups=defaultdict(list)
for x in links: groups[(x["route_id"],x["direction"])].append(x["sequence"])
bad=[k for k,v in groups.items() if sorted(v)!=list(range(1,len(v)+1))]
check("sequence_gaps","route/direction groups","warning",len(groups),len(bad),"Sequences not contiguous from 1",bad,"Review sequence ordering.")
repeat=Counter((x["route_id"],x["direction"],x["stop_id"]) for x in links)
bad=[k for k,v in repeat.items() if v>1]
check("repeated_stop","route_stops","warning",len(links),sum(v-1 for v in repeat.values() if v>1),"Repeated stop within one direction",bad,"Check whether repetition is a real loop or transcription error.")
bad=[x["stop_id"] for x in stops if x.get("lat") is None or x.get("lng") is None]
check("missing_coordinates","stops","critical",len(stops),len(bad),"Missing coordinate pair",bad,"Collect and verify coordinates; never invent them.")
def valid_num(v, lo, hi):
    return isinstance(v,(int,float)) and not isinstance(v,bool) and lo<=v<=hi
bad=[x["stop_id"] for x in stops if (x.get("lat") is not None and not valid_num(x["lat"],-90,90)) or (x.get("lng") is not None and not valid_num(x["lng"],-180,180))]
check("invalid_coordinates","stops","error",len(stops),len(bad),"Present coordinates outside numeric WGS84 bounds",bad,"Validate coordinates when collected; missing values counted separately.")
bad=[x["fare_id"] for x in fares if any(x.get(k) is not None and not valid_num(x[k],0,float("inf")) for k in ("min_pkr","max_pkr","flat_pkr")) or (x.get("min_pkr") is not None and x.get("max_pkr") is not None and x["min_pkr"]>x["max_pkr"])]
check("fare_bounds","fare references","error",len(fares),len(bad),"Negative, nonnumeric or reversed fare bounds",bad,"Check amount and currency against a dated source.")
bad=[x["route_id"] for x in inter if any(x.get(k) is not None and not valid_num(x[k],0,float("inf")) for k in ("fare_min_pkr","fare_max_pkr")) or (x.get("fare_min_pkr") is not None and x.get("fare_max_pkr") is not None and x["fare_min_pkr"]>x["fare_max_pkr"])]
check("intercity_fare_bounds","intercity routes","error",len(inter),len(bad),"Invalid numeric fare bounds",bad,"Verify price by date and service.")
dates=[("metadata.generated_at",meta.get("generated_at"))]+[(k,v.get("accessed_on")) for k,v in sources.items()]
bad=[]
for k,v in dates:
    try:
        if not isinstance(v,str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}",v): raise ValueError()
        date.fromisoformat(v)
    except ValueError: bad.append(k)
check("date_format","metadata and source access dates","error",len(dates),len(bad),"Invalid ISO calendar dates",bad,"Record valid dates and separate service validity dates.")
bad=[x["connection_id"] for x in connections if not valid_num(x.get("overlap_percent"),0,100)]
check("overlap_bounds","route_connections","error",len(connections),len(bad),"Overlap outside 0–100",bad,"Verify research values.")
byid={x["route_id"]:x for x in routes}
bad=[x["route_id"] for x in local if byid.get(x["route_id"]) != x]
check("local_mirror","local_bus_routes vs routes","error",len(local),len(bad),"Local record differs from routes.json copy",bad,"Use one canonical route table.")
bad=[x["route_id"] for x in local if x.get("fare_type")=="not_published" and populated(x.get("fare_id"))]
check("fare_semantics","local routes","warning",len(local),len(bad),"Unpublished fare type nevertheless links to a generic estimate",bad,"Keep the estimate as context only; remove the link in a derived model unless its applicability is confirmed.")
bad=[k for k in meta.get("source_ids",[]) if k not in sources]
check("metadata_source_ids","metadata","error",len(meta.get("source_ids",[])),len(bad),"Unresolved metadata source IDs",bad,"Resolve source references.")
for name,obj in data.items():
    if not isinstance(obj,list): continue
    counts=Counter(json.dumps(x,sort_keys=True,ensure_ascii=False) for x in obj)
    duplicates=sum(v-1 for v in counts.values() if v>1)
    check("exact_duplicates_" + name.replace("/","_").replace(".json",""),name,"warning",len(obj),duplicates,"Exact duplicate rows within file",[],"Review duplicate rows before import.")
bad=[x["route_id"] for x in local if x.get("listed_stop_count") is not None and len(by_route[x["route_id"]]) != x["listed_stop_count"]]
check("local_stop_count","local routes with listed counts","warning",sum(x.get("listed_stop_count") is not None for x in local),len(bad),"Listed stop count differs from available sequence rows, including routes without sequences",bad,"Do not interpret directory counts as complete sequences.")
bad=[x["route_id"] for x in routes if x.get("status") in ("operational","inactive") and len(by_route[x["route_id"]])!=x.get("stop_count")]
check("formal_stop_count","formal routes","warning",sum(x.get("status") in ("operational","inactive") for x in routes),len(bad),"Declared stop count differs from sequence rows",bad,"Verify against original stop-level source.")
names=Counter(x["name"].strip().casefold() for x in stops)
bad=[k for k,v in names.items() if v>1]
check("duplicate_stop_name","stops","warning",len(stops),len(bad),"Repeated case-folded names (groups, not necessarily duplicate places)",bad,"Disambiguate using coordinates and source IDs before merging.")
write_csv("data_quality_report.csv", ["check_id","scope","severity","tested","affected","finding","examples","recommendation"], quality)

# Planning-field rubric. Each true predicate earns one populated slot.
# These are structural field slots, not proof of verified service.
local_rules = {
    "route_id":lambda x:populated(x.get("route_id")),
    "display_code":lambda x:populated(x.get("short_name") or x.get("route_code")),
    "mode":lambda x:populated(x.get("mode")),
    "identified_operator":lambda x: x.get("operator_id") in O-{"private_local_operators","qingqi_independent","smta"},
    "origin_name":lambda x:populated(x.get("start_stop")),
    "destination_name":lambda x:populated(x.get("end_stop")),
    "ordered_stop_sequence":lambda x:len(by_route[x["route_id"]])>=2 and all(y["stop_id"] in S for y in by_route[x["route_id"]]),
    "route_geometry":lambda x:False,
    "published_trip_timetable":lambda x:False,
    "verified_route_fare":lambda x:False,
    "documented_formal_status":lambda x:x.get("status") in ("operational","inactive") and x.get("data_quality") in ("official","reported"),
}
stop_rules={
    "stop_id":lambda x:populated(x.get("stop_id")),"name":lambda x:populated(x.get("name")),
    "latitude":lambda x:valid_num(x.get("lat"),-90,90),"longitude":lambda x:valid_num(x.get("lng"),-180,180),
}
inter_rules={
    "route_id":lambda x:populated(x.get("route_id")),"origin_city":lambda x:populated(x.get("origin_city")),
    "destination_city":lambda x:populated(x.get("destination_city")),
    "named_operator":lambda x:any(v in I-{"unassigned_terminal_services"} for v in x["operator_ids"]),
    "origin_terminal":lambda x:bool(x["origin_terminal_ids"]) and all(v in T for v in x["origin_terminal_ids"]),
    "destination_terminal":lambda x:bool(x["destination_terminal_ids"]) and all(v in T for v in x["destination_terminal_ids"]),
    "service_calendar":lambda x:False,"departure_time":lambda x:False,"arrival_time":lambda x:False,
    "verified_current_fare":lambda x:False,"journey_duration_text":lambda x:populated(x.get("journey_time")),
}
rubric=[]
for group, rows, rules in [("karachi_route",routes,local_rules),("qingqi_route",qingqi,local_rules),("karachi_stop",stops,stop_rules),("intercity_route",inter,inter_rules)]:
    for field, predicate in rules.items():
        count=sum(bool(predicate(x)) for x in rows)
        rubric.append(dict(group=group,field=field,populated=count,records=len(rows),percent=round(100*count/len(rows),2)))
write_csv("planning_field_coverage.csv",["group","field","populated","records","percent"],rubric)
for group in ("karachi_route","qingqi_route","karachi_stop","intercity_route"):
    subset=[x for x in rubric if x["group"]==group]
    a=sum(x["populated"] for x in subset); b=sum(x["records"] for x in subset)
    print(group, a, "/", b, f"= {100*a/b:.2f}%")
print("Total",sum(x["populated"] for x in rubric),"/",sum(x["records"] for x in rubric))

# Probe only the recorded outbound sequence edges. Shared IDs permit a
# hypothetical transfer in this graph; they do not establish a usable transfer.
adj=defaultdict(list)
for (rid,direction), group in __import__("itertools").groupby(sorted(links,key=lambda x:(x["route_id"],x["direction"],x["sequence"])),key=lambda x:(x["route_id"],x["direction"])):
    ordered=list(group)
    if byid[rid]["status"]!="operational": continue
    for a,b in zip(ordered,ordered[1:]):
        adj[a["stop_id"]].append((b["stop_id"],rid))
origin="stop_north_nazimabad"
prev={origin:None}; queue=deque([origin])
while queue:
    u=queue.popleft()
    for v,rid in adj[u]:
        if v not in prev:
            prev[v]=(u,rid)
            queue.append(v)
target="stop_sadar_lucky_star"
path=[]; u=target
while u in prev and prev[u] is not None:
    v,rid=prev[u]
    path.append(dict(from_stop=v,to_stop=u,route_id=rid))
    u=v
path.reverse()
write_json("journey_probe.json",dict(
    method="Directed breadth-first search on consecutive outbound stop IDs for routes marked operational. Shared IDs allow hypothetical transfers. No walking, reverse trips, timing, or geographic equivalence is inferred.",
    origin=origin,reachable_exact_ids={k:k in prev for k in ["stop_sadar","stop_saddar",target]},
    candidate_to_sadar_lucky_star=path,
    limitation="Sadar Lucky Star is a separate stop ID from Sadar and Saddar. The path is unverified and is not a travel recommendation."
))
