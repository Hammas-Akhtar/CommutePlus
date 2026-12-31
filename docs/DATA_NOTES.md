# Demo data

`src/data/demo/network.json` contains the fictional network, walking links, transfers, intercity trips and seat layouts. Records carry `dataStatus: "demo"`.

Location `geo` values are approximate area centres used for matching only. Map `point` values use a separate illustration coordinate system. The app never substitutes a demo coordinate for a device position.

Each intercity trip refers to a seat layout and a list of unavailable demo seats. Confirmed local bookings additionally occupy seats for the same trip and date. Cancelling a demo booking releases its seats in this browser.

The generator is `scripts/create-demo-data.mjs`. The validator checks references, geometry, trip timing, seat layout references and demo labels.
