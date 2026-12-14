# Aster Residences

A full-screen, single-residence interaction study for CyberSilk. The fictional penthouse is on level 18 in Port Melbourne. The current stage is **private interaction review**. Film production is deferred. The button labelled Design preview lists all pending release assets. Missing routes open the appropriate review view directly.

[Reference study](docs/reference.md) · [Production book](docs/production.md) · [Higgsfield JSON](docs/higgsfield.json) · [Cost and continuity](docs/budget.md) · [QA and commercial release](docs/qa.md)

## Run in Windows PowerShell

Open the repository root in VS Code. This subproject is isolated under `cinematic/`. It uses existing image files from its parent repository, so keep the full checkout. The tested runtime was Node 24. Use a compatible Node version with npm, plus FFmpeg and FFprobe for film tests, recording and conforming.

```powershell
git switch feature/cinematic-residence
Set-Location cinematic
npm ci
npm run dev
```

Use the URL printed by Vite. From another terminal in the same directory, the following commands check the configuration and test the built distribution. A locally installed Chromium can be selected with the optional CHROME_BIN environment variable.

```powershell
npx playwright install chromium webkit
npm run check
npm test
npm run preview
```

## Controls

Explore residence opens the model. Select a pin, a room region or the Rooms menu. A floating label goes to the next space. The other connected rooms appear by name. Swipe sideways to follow the main route. Use Residence or the desktop cutaway locator to go back. Exterior returns to the opening scene. Each stop has a hash URL including `#living`, `#bedroom` and `#model`.

Use Tab and Enter throughout. Left and right rotate pin focus on the model. Numbers 1–7 open rooms in configuration order. In rooms, right or up goes forward and left goes to the other main neighbour when available. Down or Escape goes up one level. Escape during a film skips the shot. A reduced-motion or data-saving preference opens the destination directly.

## Adapting a property

- [Scene configuration](src/aster.json) defines identity, illustrative specifications, lens, eye height, object-position focus, connections and targets. The first neighbour is forward. Use the reserved exterior and model nodes. Each further node supplies a pin point and SVG polygon in the exact model pixel grid. Re-measure those coordinates and mapSize when replacing the artwork. Hotspots use source-frame percentages with portrait alternatives in the stylesheet.
- [Property assembly](src/property.ts) joins [the media register](public/media.json) to each node. Every node exposes an ID, name, camera, start and end frame, outgoing film map, specifications and destinations. One calibrated resting frame is used for both arrival and departure. Keep paths relative to the deployment directory. A film only becomes eligible when both resting frames exist.
- [Journey controller](src/useJourney.ts) separates decoding, video ownership, timeouts, stale event cancellation, input blocking, preload, history and error recovery. One film element per trip prevents a late event from finishing a different transition.
- [View layer](src/App.tsx) uses native controls, SVG, React and GSAP. Only interface elements animate in review mode. No video is fabricated from stills. Replace the Aster mark, text, favicon, metadata, styles and property ID together for another development. Any optional service should consume a scene ID and its own destination through a separate module.

## From approved camera masters to a review cut

`npm run production` regenerates both production documents offline. It never submits jobs. Generation requires a new approved credit allowance. Use the exact frame and video filenames from [the manifest](docs/higgsfield.json). Preserve all original files separately.

The conform command uses the selected master directory and a new empty destination path that does not yet exist. It makes local delivery copies of supplied stops and camera takes. To request local return edits, add a file named `reverse.json` in the input directory containing only selected inverse shot IDs, for example `["living--model","dining--living"]`. Supplied direct takes have priority. The exterior route needs both component takes. Every generated register starts with approval off.

```powershell
npm run conform -- C:\Aster\approved-masters C:\Aster\cut-01
```

Review the two output resolutions. When ready, copy the candidate film and stills folders and media.json into public on the development branch. Use the same crop on both versions. Keep the model field at warm grey #e9e6df and calibrate mapSize, polygons and pins against the approved image. Rebuild, inspect the full route and rerun tests. The included interaction test suite targets the initial review set. Update the pending asset count and mock poster URL tests for a new campaign. Set approved to true only after the [acceptance checks](docs/budget.md). The release check rejects missing routes and posters, unapproved registers, broken paths and incompatible media. It cannot assess visual continuity.

## Deployment and rollback

The Vite build uses relative paths. Only the contents of cinematic/dist belong on the standalone static host. Keep the existing root CNAME, GitHub Pages configuration, main branch and production domain untouched. No Firebase account, backend or credentials are needed for local use.

For an optional isolated Firebase review, use an existing separate demo-only project, its unique project ID and an authenticated Firebase CLI. Verify that the selected site is dedicated to review and is not connected to the production domain. The supplied hosting file has no production alias. The command below creates an expiring preview channel. Use it only after approval for prospect sharing.

```powershell
npm run release
firebase hosting:channel:deploy aster-review --project YOUR_DEMO_PROJECT_ID --expires 7d --config firebase.json
npm run record -- C:\Aster\Aster-outreach.mp4
```

Test the issued URL in a signed-out browser and open a room link on a phone. Confirm fast-start H.264 delivery and byte ranges. If the preview fails, let the channel expire or restore a verified distribution to that same isolated channel. The review recording can also be captured locally with `npm run build` followed by `npm run record`. It records the actual browser sequence and never substitutes missing footage.
