# Aurel Ocean Residences · Geometry 1.0.0

The fictional CyberSilk demo uses **Level 6, Unit 01**, the highest southwest home on the typical plate. [geometry.mjs](geometry.mjs) controls the dimensions recorded here. The neighboring Aster app and its production prompts are legacy work and must not supply Aurel visuals.

![Unit 01, corrected laundry and camera targets](unit-01.svg)

## Building register

| Levels | Use | Homes |
| --- | --- | ---: |
| B2, B1 | Indicative parking levels | 0 |
| 1 | Arrival, gym, lounge and wellness | 0 |
| 2–6 | Two two-bedroom and four three-bedroom homes per level | 30 |
| 7–9 | Two four-bedroom homes per level | 6 |
| 10 | Eastern pool, western lounge | 0 |

The reference shows six homes per floor on Levels 2–8, which would yield 42 before Level 9. This study preserves the 36-home brief. Unit 01 keeps the stated bedroom sizes and 132 m² envelope plus 28 m² balcony. Envelope area includes partitions. The proposed entry faces the core to the east. The site is 60 m square with the beach east. Unit 01 looks south and west. Reserve direct east-facing coastline shots for the roof or a separately verified viewpoint.

## Changes from Study A

- The laundry counter blocked the entrance. Its southwest corner moves from (5.46, 5.30) to (5.46, 4.36) m in Unit 01, retaining its 2.08 × 0.60 m size. Apply the same mirrored correction to the other corner homes.
- Trim intersecting wall ends at the wet rooms and close the 10 mm gap above the third bedroom opening. The southern sliders have explicit proposed clear intervals in the module.
- Rebuild the balcony from all 501 curve samples plus two returns. The old mesh used every fifth sample.
- The original PDF, CAD, cutaway, HTML and Blender files precede this revision. Regenerate them before treating them as matching visual references. The new SVG shows the revised plan. The baseline does not define detailed facade profiles, landscape, parking circulation, fixtures in other unit types or structural design.

## Verification

From the repository root in PowerShell with Node installed

```powershell
node --input-type=module -e "import('./cinematic/aurel/geometry.mjs').then(m=>console.log(m.audit))"
```

Import runs 56 assertions. Camera reachability uses a 5 cm grid, a 40 cm square footprint and open doors. Markers are sample points, not planned film paths. No vertical clearance, door swing, visual fidelity, accessibility, building compliance or structural assessment is implied. The module exports immutable data. Update the version and accompanying plan when dimensions change.
