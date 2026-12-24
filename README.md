# Coastal Tint – Window Tint Visualizer

A mobile-first window tint preview for the Coastal Tint WordPress.com site.
Photo Mode is the default: studio Front / Side / Rear views with per-window tint overlays.
The 3D 360° viewer is still available, and Three.js plus the `.glb` models load only after that toggle.

## Files

| File | Purpose |
|---|---|
| `tint-visualizer.js` | ES module. Mounts into `#ct-tint-visualizer`. |
| `tint-visualizer.css` | All rules scoped under `#ct-tint-visualizer`. |
| `photos/*.webp` | Studio Front / Side / Rear renders generated from this repo’s GLB models. |
| `masks/*.png` | Matching window masks for front sides, rear sides, back glass, windshield, sun strip, and sunroof. |
| `*.glb` | sedan, coupe, hatchback, suv, truck, van. Loaded only in 3D mode. |
| `embed-snippet.html` | WordPress Custom HTML block. |
| `index.html` | Local test page. |

Photo and mask files are original renders of the models in this repository.

## Embedding in WordPress.com

Add a **Custom HTML** block and paste `embed-snippet.html`. After merge, pin the jsDelivr URLs to the merge commit if page 227 currently pins `@main` or an older commit.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/CoastalTint/tint-visualizer@main/tint-visualizer.css">
<div id="ct-tint-visualizer" data-asset-base="https://cdn.jsdelivr.net/gh/CoastalTint/tint-visualizer@main/" data-quote-url="https://tintgrow.lovable.app/quote"></div>
<script type="module" src="https://cdn.jsdelivr.net/gh/CoastalTint/tint-visualizer@main/tint-visualizer.js"></script>
```

Keep a single visualizer per page. The mount id stays `#ct-tint-visualizer`. `data-quote-url` is still supported.

### Data attributes

| Attribute | Default | Meaning |
|---|---|---|
| `data-asset-base` | folder of this JS file | Folder URL of the GLBs. |
| `data-quote-url` | `/contact/` | Quote button target. The snippet uses `https://tintgrow.lovable.app/quote`. |
| `data-pricing-url` | none | Optional JSON override for the price book in `CTV_PRICING`. |
| `data-sticky-top` | measured / CSS fallback | Site header height in px. |
| `data-autorotate` | off | Set `true` to allow idle 3D spin. Spin still stops on drag, shade compare, or camera snaps. |

### Quote link parameters

The quote `href` is rebuilt on every change. Existing TintGrow parameters are preserved:

`vehicle`, `year`, `make`, `model`, `vin`, `body`, `front`, `rear`, `back`, `windshield`, `vlt_sunstrip`, `sunroof`, `sunroof_type`, `vlt`, `service`, `source`, `utm_source`, `utm_medium`, `utm_campaign`.

`body` is mapped to the TintGrow form values `sedan`, `coupe`, `hatchback`, `suv`, `truck`, or `van`. The visualizer itself offers 10 body types.

Clear / None glass is sent as `clear` so the quote form can skip that charge. Full windshield sends `windshield`. Sun strip sends `vlt_sunstrip` as a bare number.

## Price book (`CTV_PRICING`)

These constants drive the live estimate. Final pricing is confirmed on the TintGrow quote form.

| Constant | Value | Notes |
|---|---|---|
| `doorWindow` | $75 | Per door window |
| `rearWindshield` | $125 | Back glass |
| `frontWindshield` | $175 | Full windshield add-on |
| `sunStrip` | $75 | Sun strip / eyebrow |
| `largeSuvExtraWindow` | $25 | Extra glass on large SUV / minivan estimates |
| `sunroof.normal` | $100 | |
| `sunroof.panoramic` | $250 | |
| `sunroof.modelXPanoramic` | $350 | Includes Model X falcon-door tops |
| `tesla.front3Y` | $200 | Tesla 3 / Y front pair estimate |
| `tesla.frontX` | $500 | Tesla Model X front glass estimate |
| `tesla.rearXY` | $250 | Tesla X / Y rear glass |
| `tesla.model3RearBottom` | $200 | Tesla Model 3 rear estimate |
| `standardFullVehicle` | $425 | 4 × $75 + $125 rear glass |
| Sale window | 2026-12-11 through 2027-01-02 America/Los_Angeles | $50 off a full vehicle at or above $425. Standard $425 becomes $375. Teslas excluded. Add-ons stay full price. Turns off after Jan 2, 2027 PT. |

Body glass counts used for estimates:

| Body | Doors | Extra windows | Rear glass | Regular full-vehicle estimate |
|---|---|---|---|---|
| Sedan | 4 | 0 | yes | $425 |
| Coupe | 2 | 0 | yes | $275 |
| Hatchback | 4 | 0 | yes | $425 |
| SUV | 4 | 0 | yes | $425 |
| Large SUV | 4 | 2 | yes | $475 |
| Minivan / Van | 4 | 2 | yes | $475 |
| Cargo Van | 2 | 0 | yes | $275 |
| Single Cab Truck | 2 | 0 | yes | $275 |
| Crew Cab Truck | 4 | 0 | yes | $425 |
| EV / Tesla | 4 | 0 | yes | $425, or Tesla rates when make/model is Tesla |

2 front windows only = two door windows. Rear half = full-vehicle estimate minus the front-two price.

## Features

- Photo Mode default with Front / Side / Rear tabs
- Optional 3D 360° toggle; Three.js and GLBs load only then
- Before / After slider, Undo, Reset
- Package presets and add-ons, Geoshield ceramic film shades 5 / 15 / 20 / 35 / 50 / 75 plus Clear / None
- English / Spanish toggle
- Save picture and Share
- Live estimated total and Get my quote handoff

## Local test

```bash
python3 -m http.server 8765
# open http://127.0.0.1:8765/index.html
```

## Notes

- California limits tint on the windshield and front side windows. The widget shows a short note and makes no other legal claims.
- Previews are illustrative. Real film looks different depending on light and glass.
- Large SUV, minivan, cargo van, single cab, crew cab, and EV / Tesla reuse the closest studio model from this repo (SUV, van, truck, or sedan).
