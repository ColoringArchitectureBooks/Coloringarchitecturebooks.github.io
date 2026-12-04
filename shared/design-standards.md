# Design standards for the 3D models

Read this before you place or size anything in a model: a vehicle, a parking area, a drive, a drop-off, a
loading area, a kerb, a tree, a gate, a person. These are typical built sizes (from common planning and
vehicle references such as Neufert, US/UK highway and parking guides, and maker spec sheets), rounded for a
model. When Ahmed gives a number, hers wins. When a maker's drawing exists for a real product, it wins over
this table. Say in your reply which number came from where.

## People (also the scale stick for photos)

| Who | Height |
|---|---|
| Adult | 1.65–1.80 m (use 1.75) |
| Child, age 3–4 | ~1.00 m |
| Child, age 5–6 | ~1.10–1.15 m |
| Child, age 8–9 | ~1.30 m |
| Child, age 11–12 | ~1.45–1.50 m |
| Known objects | door 2.0–2.1 m, bench seat 0.45 m, stair riser 0.17 m, kerb 0.15 m, car 1.45–1.5 m tall |

## Vehicles (length × width × height)

| Vehicle | Size | Outer turning circle (radius) |
|---|---|---|
| Hatchback | 4.1 × 1.75 × 1.5 m | ~5.2 m |
| Sedan | 4.7 × 1.8 × 1.45 m | ~5.6 m |
| SUV | 4.9 × 1.95 × 1.75 m | ~6.0 m |
| Van / minibus | 5.5–6.0 × 2.0 × 2.5 m | ~6.5 m |
| Ambulance | 6.5–7.0 × 2.3–2.4 × 2.8–3.0 m | ~7.5 m |
| Small delivery truck (bread, drinks) | 7–8 × 2.4 × 3.2 m | ~8.5 m |
| Medium truck (rigid, tail-lift) | 9–10 × 2.5 × 3.5 m | ~10 m |
| Fire engine (pumper) | 9–10 × 2.5 × 3.2 m | ~11 m |
| Aerial ladder truck | 12–14 × 2.5 × 3.6 m | ~12.5 m |
| City bus | 12 × 2.55 × 3.2 m | ~12 m |
| Articulated lorry (tractor + trailer) | 16.5 m (Europe), up to ~21 m (US 53 ft trailer) × 2.55 × 4.0 m | ~12.5 m outer, 5.3 m inner |

- A big lorry that backs straight in at 90° needs about 30–35 m of clear apron in front of the dock. If the
  site doesn't have it, use a drive-through lay-by with medium trucks unloading from the back by tail-lift
  (Ahmed chose this for the supermarket).
- Every vehicle and person stands on the surface below it: wheels and feet touching, not floating or sunk
  (Ahmed's rule). Name them (`car`, `truck`, `ambulance`, `person`, `kid`...) or set
  `userData.onGround = true` so `shared/check.cjs` can test it.

## Parking

| Item | Size |
|---|---|
| Car bay, 90° | 2.5 × 5.0 m |
| Aisle behind 90° bays | 6.0 m one-way, 6.0–7.3 m two-way |
| Car bay, 60° | 2.5 wide, aisle 4.5–5.0 m one-way |
| Parallel bay | 2.2–2.5 × 6.0 m |
| Accessible bay | 2.4 m + 1.2–1.5 m hatched aisle, × 5.0 m; nearest the entrance |
| Wheel stop | 0.75 m in from the bay's end |
| Busy lot occupancy for a "lived-in" look | about 40% of bays filled (Ahmed) |

## Roads, kerbs and walks

| Item | Size |
|---|---|
| Traffic lane | 3.0–3.65 m |
| Fire access lane | at least 6 m clear, 4.5 m headroom |
| Kerb height | 0.15 m |
| Kerb return at a street corner | 3–6 m radius (cars), 9–15 m where trucks turn |
| Kerb return at a driveway | small, ~1–2.5 m (Ahmed: small curve at the kerb, not a wide flare) |
| Sidewalk | 1.8–3.0 m; around a building 0.4 m kerb strip was Ahmed's choice for the fire station |
| Kerb ramp | 1.2–1.5 m wide, slope 1:12; spread all along a sidewalk, not bunched in one spot (Ahmed) |
| Pedestrian crossing (zebra) | 3–4 m wide |
| Bollard | 0.9–1.0 m high, 1.2–1.5 m apart |

Ahmed's kerb rule: a planting island corner gets a curve only where cars turn around it. Where it meets a
parking bay it stays a square 90° corner.

## Drop-off, loading, service

| Item | Size |
|---|---|
| Drop-off lay-by | 3.5 m deep, ~10 m long (a van or ambulance, or two cars), entry and exit tapers ~4–6 m, smooth curves, a real kerb (not paint) |
| Drop-off lane at a main entrance | 3.5–4.0 m wide, long enough for 2–3 cars (6.5 m each) |
| Ambulance bay | 3.5–4.0 × 7.5–8.0 m, under a canopy, with clear headroom 3.5 m+ |
| Ambulance garage bay | 5.5 m wide per vehicle |
| Truck loading bay at a dock | 3.5–4.0 × 15–20 m; dock height 1.2 m |
| Lay-by for side/tail-lift unloading | 3.5 × 12 m per truck, a 3–4 m loading kerb, entry and exit tapers ~6 m, no reversing |
| Hospital service yard | liquid oxygen tank outside, open to the air and fenced, ~5 m from the generator; medical waste store opens to the service yard |

## Buildings

| Item | Size |
|---|---|
| Floor to floor | 3.0 m housing, 3.6–4.0 m offices/schools, 4.5–6 m shops and supermarkets |
| Door | 0.9 × 2.1 m single, 1.8 × 2.1 m double |
| Fire engine bay door | 4.3 × 4.3 m (14 ft), bay 5 m wide × 18–20 m deep |
| Window sill | 0.9 m |
| Stair | riser 0.15–0.18 m, tread 0.28–0.30 m |
| Guard rail / parapet | 1.0–1.1 m |
| Fence | 1.8–2.0 m; Ahmed liked the middle weight: slim posts every 3 m, slim top rail, pickets every 0.5 m |
| Gates | sliding for vehicle drives (shown open), a small hinged leaf for people (Ahmed) |

## Landscape

| Item | Size |
|---|---|
| Street tree | 5–6 m tall, crown 3.5–4.5 m wide |
| Large shade tree | 8–12 m tall, crown 6–10 m |
| Shrub | 0.6–1.2 m |
| Trunk | goes up into the crown, so the crown sits on it |

Ahmed's landscape rules: trees in groups of 2–6 with open lawn between, big ones in the middle and small
round ones at the edges, never one tree every 2 m in a row. Keep the view to the main entrance open. Don't
let trees cover the facade.

## Street furniture

| Item | Size |
|---|---|
| Street light | 6–10 m pole |
| Traffic signal on a mast arm | arm 5–6 m up, 4.6 m+ clear |
| Fire hydrant | ~0.75 m |
| Bench | seat 0.45 m, 1.5–1.8 m long |

Ahmed's rule: keep street details few (signals at the junction, the emergency signal, small signs,
hydrants), so the building stays what the eye goes to. Ask before adding anything she didn't mention.

## Playground

| Item | Size |
|---|---|
| Safety zone around equipment | 1.8 m of soft surface all round |
| Slide platform | 0.9–1.8 m for ages 5–12 |
| Swing beam | 2.4 m high |
| Spinner / merry-go-round | deck 0.15–0.3 m above ground, so it reads as turning (visible gap and hub underneath) |

For any real product, look up the maker's drawing first (see the `read-3d-object-from-photos` skill).
