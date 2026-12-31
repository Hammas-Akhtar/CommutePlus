# CommutePlus transport dataset audit

**Audit date** 30 December 2026
**Input** `CommutePlus_Karachi_Intercity_Complete_JSON_Pack.zip`
**Scope** Supplied archive contents, including Karachi, intercity and provincial records. The audit does not independently confirm service operations or commercial reuse rights.

## 1. Executive summary

The pack supports a **labelled route and destination directory** and a limited sequence demonstration. It cannot support a reliable, time-aware Karachi journey planner or date-specific intercity booking. The main obstacles are missing stop coordinates, trips and calendars, verified transfer paths, current fares and operator inventory.

The archive contains 15 files, of which 14 are JSON and one is a Markdown README. Its five directory paths are implicit. There are no CSV, GeoJSON, GTFS text, XML, database, schema or standalone licence files. The JSON contains 73 Karachi route records, 11 additional Qingqi labels, 392 stops, 469 outbound sequence rows, 48 overlap records, nine fare references, 18 intercity destination records, four intercity terminals and 10 provincial routes. The 51 records in the local bus file are identical copies of records in the main Karachi route file.

The defined planning-field rubric has **1,324 populated slots out of 2,690, or 49.22%**. This measures field presence and limited structural checks. It does not measure verified service coverage or app readiness. In particular, identifiers and names can be populated while essential journey data is absent. See section 5 for the denominator and criteria.

## 2. ZIP inventory

The original archive was read without modification. A byte-for-byte extracted copy is in `source_snapshot/`. The full machine-readable inventory, including inferred directories, is in [dataset_inventory.csv](dataset_inventory.csv). Counts below refer to records unless stated otherwise.

| File | Count | Coverage and important fields | Completeness and use |
|---|---:|---|---|
| README.md | 1 document | Pack scope, status definitions, source links | Describes limitations; no explicit reuse licence |
| data/metadata/metadata.json | 1 object | Version, generation date, counts, gaps | Pack summary; counts checked against data |
| data/metadata/sources.json | 26 | Source names, URLs, types, access dates | Provenance register; two user-provided entries lack URLs |
| data/sindh/provincial_routes.json | 10 | Seven Sindh city areas, endpoints, via, distance, status | Nine operational labels and one inactive; provincial routes, not Karachi intercity services |
| data/karachi/local_bus_routes.json | 51 | Karachi local names, endpoints, status, listed stop counts | 47 directory and four legacy records; no usable timings |
| data/karachi/fares.json | 9 | Fare type, range, conditions, source and confidence | All low confidence; only two explicitly name a Karachi route |
| data/karachi/stops.json | 392 | Stop ID, name, coordinates and route IDs | Names present, coordinates absent; inverse memberships incomplete |
| data/karachi/routes.json | 73 | Formal and local routes, endpoints, via, status, sources | 22 formal and 51 local; useful for labelled discovery |
| data/karachi/operators.json | 16 | Names, modes, service areas, some contacts | Includes authorities and generic placeholders; directory use |
| data/karachi/route_connections.json | 48 | 45 bus overlaps and three Qingqi overlaps | Research context, no usable transfer edges |
| data/karachi/route_stops.json | 469 | Route ID, stop ID, sequence and direction | 31 routes, outbound only; no trip or time information |
| data/karachi/chingchi_routes.json | 11 | Qingqi codes, mapped landmarks, overlap clusters | Labels only; no verified stop sequences, endpoints or times |
| data/intercity/routes.json | 18 | Karachi and destination, operator and terminal references, service status | One operator route listing, one corridor listing, one third-party operator listing and 15 destination-only listings |
| data/intercity/operators.json | 10 | Names, modes, some contacts | Includes one unassigned placeholder; not a schedule |
| data/intercity/terminals.json | 4 | Addresses, phones, city, operator IDs, sources | Three Karachi and one Hyderabad entry; no coordinates |

The implicit directories are `data/`, `data/metadata/`, `data/sindh/`, `data/karachi/` and `data/intercity/`. The archive includes no separate schema or licence grant. [field_coverage.csv](field_coverage.csv) lists nonempty top-level fields per file. A populated note or status is not proof of an operational service.

## 3. Karachi transport analysis

### Route coverage and evidence

The main route table has 19 `operational`, three `inactive`, 47 `listed_unverified` and four `legacy_unverified` records. Of the 22 formal records, 20 are labelled official and two reported. The two reported records are Green and Orange Line, whose stop details draw on the supplied research excerpt. The operational labels reflect the pack's sources, with no per-route validity dates. They should not be treated as live status.

All 73 records have IDs, display names and modes. Sixty-nine have origin and destination names. The four legacy records lack those endpoint fields. Twenty-one have an identified organisation reference under the rubric, which includes infrastructure organisations and does not establish a verified operating company. Generic private operators and the authority are excluded from that count.

The 22 formal routes have sequence rows. Five of the 47 listed local routes and all four legacy routes also have rows. The other 42 listed routes have no sequence. The five listed routes with rows have fewer rows than their directory's listed stop count. No reverse direction is supplied. A `via` name or a list of landmarks is not necessarily a complete set of boarding stops.

The 11 separate Qingqi codes are field-mapped research labels with current operation unverified. Their mapped landmarks describe overlap clusters, not ordered stops for each code. Do not convert those landmarks into route patterns.

### Stops, trips and transfers

All 392 stops have names and IDs. Every latitude and longitude is null. No route shapes, trip records, stop times, service calendars, boarding permissions or walking links are supplied. Consequently, the names cannot yet support nearest-stop search, map placement, spatial distance or reliable walking directions.

All nonempty route and stop references in the sequence table resolve, and sequence numbers are contiguous within each of the 31 route/direction groups. Nevertheless, 191 linked stops lack the corresponding `route_ids` backlinks and 65 stops have no sequence membership at all. Build inverse memberships from reconciled sequences in a derived model. The source has 17 repeated case-folded stop-name groups. These may be different places or duplicate representations and require identification before merging.

The 48 connection rows describe route overlaps. They provide no validated platform-to-platform path, transfer time or boarding rule. The 45 bus overlap rows use route labels rather than stable route references. The three Qingqi overlap rows reference valid Qingqi IDs. An overlap percentage cannot establish a transfer.

### North Nazimabad to Saddar test

An exact-ID graph was built from consecutive outbound rows for routes marked operational. Shared stop IDs were allowed as hypothetical transfers. From `stop_north_nazimabad`, neither `stop_sadar` nor `stop_saddar` is reachable in that directed graph. A different ID, `stop_sadar_lucky_star`, is reachable. Its relationship to the requested Saddar destination is unverified.

One graph path uses Green Line to North Karachi, Pink Route 03 to Karsaz, Double Decker 01 to FTC, then People Bus 12 to Sadar Lucky Star. This is a **candidate for field checking only**. The graph assumes each shared ID allows a transfer and does not validate walking distance, boarding permission, direction in operation, waiting time or current service. Green Line's sequence has reported provenance. No arrival time, fare or travel duration can be calculated from the pack. The path is not a passenger recommendation. [journey_probe.json](journey_probe.json) contains the exact edges and method.

### Fare and distance information

Two fare references identify Green and Orange Line and contain reported low-confidence values. The remaining references are generic, historical or unknown. All nine have low confidence. The local directory's PKR 30–150 range is a generic estimate, and four legacy records link to it even though their fare type says `not_published`. Keep that range as context only. No verified current route-specific fare is available.

Formal route lengths are provided on 21 of 22 formal records. A route length is not a point-to-point distance, and it cannot supply walking distance or journey time. Route geometry is absent.

## 4. Intercity transport analysis

All 18 records start in Karachi. The pack has destination entries for Hyderabad, Sukkur, Multan, Lahore and Rawalpindi. **Faisalabad and Islamabad are absent** from the intercity route list. Other listed destinations include Tando Adam, Tando Allahyar, Larkana, Bahawalpur, Swat, Peshawar, Bajaur, Quetta, Gwadar, Ormara, Skardu, Gilgit and Muzaffarabad.

| Evidence tier | Records | Interpretation |
|---|---:|---|
| Operator route page and terminals | 1 | Daewoo Karachi–Hyderabad names two Karachi boarding points and one Hyderabad terminal. No dated departures or fares are supplied. |
| Booking-platform corridor | 1 | Karachi–Tando Adam via Hyderabad has a platform distance and estimated duration. Operator, destination terminal and departure times are unknown. |
| Third-party operator listing | 1 | Karachi–Tando Allahyar lists five operators and an indicative fare band and duration. These require verification. |
| Destination directory | 15 | The destination is listed with an unassigned operator. No specific operator, service date, departure, arrival, fare or destination terminal is established. |

Tando Adam and Tando Allahyar are distinct destinations. Never transfer the Allahyar operator or fare listing to Adam. The destination-only rows carry the same Karachi terminal ID, which is not evidence that every listed service departs there. Seventeen records have an origin terminal reference, but only one has a destination terminal reference. Verify each service-to-terminal association.

The ten intercity operator entries include one unassigned placeholder. A directory name, website or terminal address does not establish a service for a particular route or date. No record has a structured departure time, service calendar or arrival time. Two have duration text, both indicative. One third-party record has numeric fare bounds, and none has a verified current fare. The pack contains no booking API, inventory or confirmed availability. Keep booking **Coming Soon**.

The separate provincial file lists local or regional services in Hyderabad, Larkana, Sukkur, Mirpur Khas, Shaheed Benazirabad, Shikarpur and Khairpur. It contains endpoint names, via lists, distance and status. These 10 records do not establish Karachi-origin intercity services.

## 5. Data quality and field coverage

### Validation results

The full check list, counts, examples and recommended actions are in [data_quality_report.csv](data_quality_report.csv). Affected counts have the units indicated by each check. Missing values are not filled.

| Check | Result |
|---|---|
| Primary IDs | No missing or duplicate IDs within the audited entity files |
| Foreign references | No unresolved nonempty references for route/stop, operator, fare, terminal, Qingqi or source IDs in the checked relationships |
| Cross-file duplicates | All 51 local records exactly match copies in routes.json; avoid double counting |
| Sequence keys | No duplicate route/direction/sequence keys or gaps; one repeated stop within a direction on local A-3 |
| Stop memberships | 191 missing inverse memberships and 65 unlinked stops |
| Stop names | 17 repeated case-folded name groups; identity remains unresolved |
| Local listed counts | All 47 listed counts differ from available row counts, including the 42 routes with no rows |
| Coordinates | 392 missing pairs; no present values to test against coordinate bounds |
| Fares | No negative or reversed numeric bounds found in fare references or intercity records. Four legacy fare links conflict with `not_published` |
| Dates | Generation date and 26 access dates are valid ISO dates. No service validity dates are provided |
| Timetables | Local time fields are absent or null; all 18 intercity departure fields are null |
| Geography | Coordinate-based area, distance, alignment and transfer checks cannot be performed |
| Status freshness | No service-level last-verified or effective dates; access dates are not evidence of operation |

For example, adjacent stop names `Khokharapar 04` and `Kokharpar 04` occur on Pink Route 01 as separate IDs. They may be spelling variants and need source confirmation. A-3 repeats New Sabzi Mandi at sequence 1 and 21. Check whether that is a loop or transcription issue. Neither case is silently corrected.

The input is not GTFS. No `agency.txt`, `stops.txt`, `routes.txt`, `trips.txt`, `stop_times.txt`, `calendar.txt`, `calendar_dates.txt`, `shapes.txt` or fare files exist. GTFS Schedule requires core agency, route, trip, stop and stop-time information and service dates expressed through calendar files as applicable. Shapes, fares and explicit transfers are additional capabilities and are not universally required. Without trips, stop times and service dates, the current JSON cannot be converted into a truthful scheduled feed. The existing route and stop IDs can serve as ingestion inputs after reconciliation. See the [GTFS Schedule reference](https://gtfs.org/documentation/schedule/reference/).

### How the 49.22% was calculated

The rubric is defined in [audit_dataset.py](audit_dataset.py) and each numerator and denominator is in [planning_field_coverage.csv](planning_field_coverage.csv). Each applicable slot below contributes one point when populated under the stated rule. There is no partial credit and no extrapolation to missing services.

| Group | Slots | Populated | Coverage |
|---|---:|---:|---:|
| 73 Karachi routes × 11 fields | 803 | 431 | 53.67% |
| 11 Qingqi labels × 11 fields | 121 | 33 | 27.27% |
| 392 Karachi stops × 4 fields | 1,568 | 784 | 50.00% |
| 18 intercity records × 11 fields | 198 | 76 | 38.38% |
| **Total** | **2,690** | **1,324** | **49.22%** |

Karachi and Qingqi route slots are ID, display code, mode, identified organisation, origin, destination, ordered stop sequence, geometry, published trip timetable, verified route fare and documented formal status. An ordered sequence requires at least two rows with resolvable stop IDs, regardless of current verification. A documented formal status is an operational or inactive label with official or reported quality. Organisation IDs must resolve and cannot be generic placeholders or the authority. Qingqi landmarks do not count as sequences.

Stop slots are ID, name, valid latitude and valid longitude. Intercity slots are ID, origin city, destination city, named operator, origin terminal, destination terminal, service calendar, departure time, arrival time, verified current fare and duration text. A named operator excludes the unassigned placeholder. Terminal IDs count if they resolve, even when their service association is unverified. Duration text includes indicative estimates. Geometry, verified fares and schedules score zero where the archive supplies no qualifying evidence.

The score includes field slots that are absent for every record. It counts Qingqi separately, excludes the duplicate local mirror and excludes provincial routes, operator directories and research overlap records because they are not independent Karachi/intercity journey records. The raw top-level occupancy profile covers those files separately. The total is dominated by stop slots and should never be used as a launch threshold.

## 6. Application readiness matrix

| Capability | Required data | Available data | Status |
|---|---|---|---|
| Route discovery | Routes, endpoints, status | 73 records plus 11 Qingqi labels, mixed evidence | Partially Available |
| Stop discovery | Stop names, coordinates, membership | 392 names, no coordinates, partial sequences | Partially Available |
| Complete journey planning | Directional patterns, trips, times, walking links | Some outbound sequences only | Missing |
| Walking directions | Pedestrian network and routing | None | Requires External Integration |
| Transfer planning | Verified boarding links and times | Research overlaps only | Missing |
| Fare estimation | Current applicable fare rules | Low-confidence references only | Requires Verification |
| Schedule information | Trips, stop times and service calendar | None | Missing |
| Map visualization | Coordinates or shapes, map renderer | No coordinates or shapes | Missing |
| Live location | Device location permission and SDK | No mobile integration in dataset | Requires External Integration |
| Live bus tracking | Timestamped vehicle feed and trip links | None | Requires External Integration |
| Intercity discovery | Cities, operator and route evidence | 18 destination records and partial terminal directory | Partially Available |
| Intercity schedules | Dated operator services and times | None | Missing |
| Ticket booking | Authorized inventory and reservations | None | Requires External Integration |
| Operator directory | Names and evidence | Named entries and placeholders | Available |

The last status covers directory display only. Machine-readable details are in [feature_readiness.json](feature_readiness.json).

## 7. Missing information and acquisition plan

The five most important components are

1. **Verified directional stop patterns.** Collect stable stop and pattern IDs, ordered stops, pickup and drop-off rules, source and verification dates. Request operator or SMTA data and survey informal services where permitted.
2. **Stop coordinates and shapes.** Obtain verified latitude/longitude, accuracy, source and route alignment from GIS or field surveys. Check that stop identities match physical boarding points.
3. **Trips and calendars.** Obtain trip IDs, stop arrival/departure times, operating weekdays, date ranges, exceptions and timezone. If only headways are observed, preserve observation dates and label estimates.
4. **Pedestrian and transfer links.** Obtain walkable paths, platform relationships, distance, minimum transfer time and accessibility information. Verify candidate transfers on the ground.
5. **Fares and intercity service inventory.** Collect dated operator tariffs and applicability rules, then operator-specific service dates, terminals, departure/arrival times, prices, classes and availability through authorized sources.

Also collect terminal coordinates, canonical city aliases, timestamped vehicle positions for live tracking, and source reuse permissions. Device location requires mobile OS integration and user permission. [missing_data_requirements.json](missing_data_requirements.json) lists fields, source leads and acceptance criteria for each component.

### Source leads

- [SMTA route map](https://www.smta.gos.pk/route-map) is a lead for formal route listings and status. Ask the authority and operators for stop-level GIS, schedules, fare notices and permitted reuse. A public map is not proof of a downloadable feed.
- [Daewoo terminal directory](https://daewoo.com.pk/Home/Terminals) and [booking page](https://daewoo.com.pk/Home/bookbusticket) are leads for contact and date-specific service enquiries. A public booking page does not establish API access or permission to integrate.
- The archive's RastaYaar directory, workbook and [PIDE/RASTA paper](https://rasta.pide.org.pk/wp-content/uploads/07-442-zaineb-conference-paper-31-03-2026.pdf) can guide field verification of informal routes. Their listings and research overlaps do not establish current service.
- The archive's Meri Manzil and third-party listings provide leads for destination and operator enquiries. Confirm specific services with operators or terminal management.
- A pedestrian network such as OpenStreetMap can be evaluated for routing. Its [licence and attribution terms](https://www.openstreetmap.org/copyright) apply to its data. Map tiles and hosted routing services have separate terms.

These are acquisition leads. The audit did not obtain a new transit feed, verify every listed service online or establish that any publisher offers a public API.

## 8. Licensing and usage permissions

The README and 26-entry source register retain attribution and source URLs where available. No explicit licence grant, commercial-use permission, redistribution permission or source-specific API terms were found in the supplied files. Public access alone does not establish those rights.

| Source group | Entries | Action before commercial use |
|---|---:|---|
| Government official route sources | 15 | Confirm reuse and attribution requirements with the authority; preserve links and source IDs |
| Community directories | 2 | Obtain applicable terms or written permission for copying and redistribution |
| User workbook and research handoff | 2 | Establish original ownership and permitted uses; retain provenance |
| Research paper | 1 | Check publication terms and permissions for extracted map material |
| Operator terminal and route sources | 2 | Confirm operator permission and any booking integration terms |
| Booking platform listing and directory | 2 | Check terms for display, reuse and any inventory access |
| Third-party booking listing | 1 | Confirm rights and operator accuracy |
| Government operator directory | 1 | Check applicable reuse terms and attribution |

No source is affirmatively cleared for commercial redistribution by this audit. Record the licence, attribution, permission scope and review date per source. Escalate unresolved terms before publishing or distributing data. Keep original attribution in all derived records.

## 9. Recommended data architecture

Start with PostgreSQL and add PostGIS for spatial queries once coordinates are collected. For a student prototype, the existing JSON can be loaded into a small relational database or read as versioned fixtures. Preserve the original JSON as an immutable source snapshot.

Use separate local and intercity service models with shared `source`, `operator`, `city` and `dataset_version` tables. Suggested local tables are `local_route`, `stop`, `route_pattern`, `pattern_stop`, `trip`, `stop_time`, `service_calendar`, `service_exception`, `shape_point`, `transfer` and `fare_rule`. Store direction and pickup/drop-off rules on patterns or pattern stops. Model verified transfers separately from research overlaps.

For intercity, use `terminal`, `intercity_service`, `service_departure`, `service_fare` and, only when available, dated inventory offers. Keep route listings separate from scheduled departures. Use a stable city ID and aliases so Tando Adam and Tando Allahyar cannot be merged by name similarity.

Use stable internal IDs and a mapping to each source's original IDs. Add source ID, source record ID, retrieval time, verification state, verification time, validity dates and version to derived records. Preserve raw values and document transformations. Store uncertain values as null with a reason. Keep estimated fares in a separate evidence table with applicability and confidence.

An ingestion job should stage each source version, validate IDs, references, dates, coordinate bounds, sequence order and fare rules, then publish a reviewed version. Map genuine GTFS feeds into agency, stops, routes, trips, stop times and calendar tables when available. Retain source-specific identifiers and service-day time semantics. The [GTFS overview](https://gtfs.org/documentation/overview/) distinguishes Schedule and Realtime.

Serve a read-only API for route search, stop search and intercity discovery. Add a time-aware journey engine only after verified patterns, schedules and walking connections exist. Use a map SDK and a pedestrian routing service or engine with suitable data terms. Add mobile location permission and manual selection. Live vehicle updates require an authorized, timestamped feed matched to trips, such as [GTFS Realtime vehicle positions](https://gtfs.org/documentation/realtime/feed-entities/overview/).

## 10. Development recommendations

### Category A — Can be implemented now

- Search route names, modes, endpoints and source labels, with explicit status and confidence.
- Browse named stops and source-backed sequence rows as text. Flag ambiguous names and missing memberships.
- Browse intercity destinations, operator contacts and terminal addresses with evidence labels.
- Show provenance and last source access date without implying that the service was recently verified.

### Category B — Can be implemented with limitations

- Demonstrate a sequence-only graph using the supplied outbound rows. Mark inferred transfers and unverified endpoints clearly.
- Display reported fare ranges and estimated durations only where attributed, with uncertainty and a verification prompt.
- Show the distinction between directory listings, operator route pages and confirmed dated services. Keep unassigned operators unassigned.

### Category C — Cannot be implemented reliably yet

- Complete multimodal, time-aware planning, reliable transfers, walking directions and journey duration.
- Accurate map navigation, nearby-stop search and measured journey distances without coordinates and routing data.
- Verified current fares, timetable displays and date-specific intercity availability.
- Live vehicle tracking without a real-time feed. Device location needs a separate mobile integration.
- Ticket purchase or reservation without authorized operator inventory and booking integration. Keep it **Coming Soon**.

Prioritize a small, verified corridor pilot. Collect both directions, stop coordinates, service dates and transfer paths first. Validate the North Nazimabad test with field evidence. Expand only after the pilot's routes and dates can be checked against operator information.

## 11. Final readiness verdict

1. **Can the application be developed?** A directory-oriented prototype can be built. The full promised application needs additional data and integrations.
2. **Functional Karachi journey planner?** No reliable time-aware planner yet.
3. **Complete bus route discovery?** No. The pack has partial formal coverage, unverified local listings and Qingqi labels.
4. **Accurate transfer planning?** No. Shared IDs and overlap statistics need field verification and walking links.
5. **Real fares and schedules?** No verified current route fares or structured schedules are present.
6. **Map-based navigation?** No. Coordinates, shapes and pedestrian routing are missing.
7. **Intercity discovery?** Yes, as a labelled destination and operator directory. Actual dated services are unproven.
8. **Field population?** 1,324 of 2,690 defined planning slots, or 49.22%, under the rubric in section 5.
9. **Five biggest gaps?** Verified stop patterns, coordinates and shapes, trips and calendars, pedestrian transfers, and verified fares plus intercity inventory.
10. **What to collect next?** Start with an operator-verified corridor and its stop-level GIS, service calendar and transfer survey. Obtain written reuse terms and request dated intercity service information in parallel.

## Reproduction

Run `python audit_dataset.py` from this directory with the original ZIP one directory above, or pass the ZIP path as the first argument. The script reads the archive, writes an extracted copy under `source_snapshot/` and regenerates the inventory, field profiles, quality checks, planning coverage and journey probe. The readiness matrix, acquisition plan and this narrative are maintained separately. No application or prototype files are changed.
