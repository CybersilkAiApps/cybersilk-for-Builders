# Aster • Review and commercial readiness

**Decision — suitable for private interaction review. Hold prospect outreach.**

The staged build is a design study. It uses existing repository images from the harbour penthouse concept, a furnished multi-room cutaway and the Banksia home. The room content, including a ground-level garden deck in the balcony slot, is illustrative. These photographs do not form one coherent penthouse or match the planned specifications. The cutaway is a perspective render with polygon hit areas. It is not interactive geometry. No spherical capture or continuous camera travel is claimed.

## Verification on 15 December 2026

| Playwright project | CSS viewport | Result |
| --- | --- | --- |
| Chromium desktop | 1440 × 900 | 12 passed |
| Chromium touch | 393 × 852 | 12 passed |
| WebKit desktop | 1366 × 768 | 12 passed |
| WebKit phone | 390 × 844 | 12 passed |
| WebKit tablet | 820 × 1180 | 12 passed |

The 60 cases ran against the built Vite distribution with local file responses in Playwright, using Chromium 158 and WebKit 27.2 on Linux. A separate visible Chrome session verified the exterior, model, living room and model return in a served preview. Additional viewport sweeps covered 320 × 568, 390 × 844, 844 × 390, 1024 × 768, 1366 × 768 and 1440 × 900. The checks cover target centres, scrolling and room navigation. They do not guarantee every aspect ratio or on-screen keyboard layout.

Every project covers all seven pin selections and returns, the connected tour and browser history, room menu and keyboard, retry after image failure, control hit testing, automatic H.264 playback and repeat-input lock, missing-film recovery, reduced motion, mid-flight URL replacement, explicit skip, share fallback and SVG plus synthetic swipe navigation. Initial retries left the URL behind after a failed image download. The fix now updates the URL when the retry commits and includes a regression test.

The video tests use an isolated one-second, muted H.264 calibration pattern and byte-range responses. They verify the HTML player and are never included in the site. A separate local conform test joined two four-second test sources and exported the reverse path in both sizes. The 1920 × 1080 and 1280 × 720 H.264 outputs ran 2.83 seconds inbound and 3.03 seconds outbound. The release command correctly refused the empty final-media register.

## Checks still open

| Release item | Evidence needed |
| --- | --- |
| Architectural match | Approve all masters, map and exterior alignment, views, junctions, alternate encodes and actual reverse motion using the [reference comparison](reference.md). |
| Physical devices | Current iPhone Safari with low-power mode, Android Chrome, iPad rotation, macOS Safari, desktop Chrome and Windows Edge. Browser-engine emulation alone does not certify those products. |
| Actual delivery | Cold load on throttled mobile, HTTP range requests, touch after backgrounding, native share, fullscreen support, interrupted playback, long pauses, safe areas, memory and scrubbing between repeated rooms. |
| Distribution | Validate real footage and device behaviour first. Then create an anonymous dedicated preview URL and record the final demonstration. The current link requires owner access. |

No production deployment, changes to the root website, paid media generation, buyer data collection or external outreach were performed. The separate recording is an interaction review. Do not present it as client footage.

## Review evidence

The [private review deployment](https://cybersilk-aster-residence.luchcha.chatgpt.site) returned a successful deployment and showed the expected ChatGPT access gate to a signed-out browser. Its distribution matched the tested build. No authenticated live playback test was performed. The production website and the prototype branch retained their previous commits. The 25-second interaction recording shows the review build before final responsive target adjustments.
