# CommutePlus Karachi & Intercity Transport Data Pack

Generated: 2026-12-30
Version: 1.0.0

## What is included

- `data/karachi/routes.json`: formal Karachi bus/BRT routes listed by SMTA, including route status and known via stops.
- `data/karachi/stops.json` and `route_stops.json`: deduplicated stops and ordered stop sequences where the source publishes them.
- `data/karachi/fares.json`: reported/estimated fare references, explicitly quality-labelled.
- `data/karachi/local_bus_routes.json`: current 47-route RastaYaar local minibus/coach/named-fleet directory, plus four legacy workbook-only route sequences.
- `data/karachi/chingchi_routes.json`: 11 Qingqi route labels identified in the 2026 RASTA/PIDE research and their mapped overlap clusters.
- `data/karachi/route_connections.json`: research-reported route overlap relationships.
- `data/intercity/routes.json`: Karachi-Hyderabad Daewoo listing, Karachi-Tando Adam corridor listing, a separately identified Karachi-Tando Allahyar listing, and additional destinations shown in the Karachi departure directory.
- `data/intercity/operators.json` and `terminals.json`: intercity operator and terminal directory.
- `data/sindh/provincial_routes.json`: SMTA provincial routes in Hyderabad, Larkana, Sukkur, Mirpur Khas, Shaheed Benazirabad, Shikarpur and Khairpur.
- `data/metadata/sources.json`: source register with URLs and limitations.

## Important data-quality rules

1. `operational` is used only where the SMTA route page currently says Active. Inactive SMTA routes remain in the data as `inactive`.
2. Local directory entries use `listed_unverified`; this means listed in a community directory, **not** confirmed to be running today.
3. Qingqi entries are `field_mapped_but_current_operation_unverified`. PIDE/RASTA maps identify codes such as Z1, MA, GS, S7, 2D, 8, F12, V1, W1, T11 and W86, but do not provide a complete ordered stop list, fare or current live status for each.
4. The PIDE/RASTA paper's landmark lists are map context for route-overlap clusters. They must not be interpreted as the ordered stops of every Qingqi code.
5. Karachi-Tando Adam and Karachi-Tando Allahyar are separate routes/destinations. Do not merge their fares, operators or stops.
6. Route-specific fares and timetables are null where no dependable current source was found. Estimates are kept in `fares.json` with low confidence.
7. No coordinates have been invented.

## Route status values

- `operational`: source explicitly marks active / current.
- `inactive`: source explicitly marks inactive.
- `listed_unverified`: community directory entry without independent current operating verification.
- `legacy_unverified`: route sequence in the older workbook but absent from current directory.

## JSON validation

All JSON files are UTF-8 and formatted with 2-space indentation. Route IDs, stop IDs and route-stop references are checked during package generation.

## Sources to verify before production use

- SMTA route map: https://www.smta.gos.pk/route-map
- RastaYaar local bus directory: https://www.rastayaar.com/routes/local_bus
- PIDE/RASTA 2026 report: https://rasta.pide.org.pk/wp-content/uploads/07-442-zaineb-conference-paper-31-03-2026.pdf
- Daewoo official terminals: https://daewoo.com.pk/Home/Terminals
- Daewoo Karachi-Hyderabad route: https://daewooexpress.pk/routes/karachi-to-hyderabad/
- Meri Manzil Karachi-Tando Adam: https://merimanzil.pk/bus-tickets/karachi-to-tando-adam

This package is a sourced baseline for CommutePlus, not a complete official real-time register of every informal vehicle operating in Karachi.
