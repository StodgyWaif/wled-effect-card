# WLED Effect Card

A customizable [Home Assistant](https://www.home-assistant.io/) dashboard card for WLED lights. Choose which controls to display, switch between configured WLED controllers, and tailor the card to your dashboard. Uses Home Assistant's existing WLED entities and services; **no additional integration or add-on is required**.

> **Release status:** This repository package is prepared for **v1.3.0-rc.1** review. Do not publish it as the final v1.3.0 release until the documentation and release checks are complete.

## Features

- Select from multiple WLED light entities in one card.
- Optional **Effect**, **Preset**, **Palette**, **Power**, **Brightness**, **Primary Color**, **Speed**, and **Intensity** controls.
- Scrollable effect, preset, and palette dropdowns with active-item highlighting.
- Representative palette color previews, including a fallback for unknown/custom palette names.
- Standard or filled sliders, with rounded or squared corners.
- Custom labels and icons for individual controls; graphical enable/disable and up/down ordering in the visual editor.
- Optional card header title, with Power alongside the device selector when enabled.
- Works through Home Assistant, including remote Home Assistant access; no direct browser connection to WLED required.
- Designed for desktop and mobile Home Assistant dashboards.

**Limitations:** Palette previews are *illustrative*, not sampled from the actual WLED controller. The hue slider adjusts the primary color's hue; it does not offer independent saturation or secondary/tertiary color editing. Available controls depend on entities and attributes exposed by your Home Assistant WLED integration. Selecting effects, presets, or colors can turn on a light.

## Preview

The existing [screenshot](images/wled-effect-card.png) shows the **older v1.2.x effect-only interface**. Updated v1.3.0 screenshots should be captured from the tested production card before the final public release.

## Installation

### HACS / Home Assistant dashboard store

1. Open HACS (or the dashboard store provided by your Home Assistant installation).
2. Search for **WLED Effect Card** and install it. If it is not listed, add the repository `https://github.com/StodgyWaif/wled-effect-card` as a **Dashboard** custom repository.
3. Reload the Home Assistant dashboard when prompted.
4. Add **WLED Effect Card** in the dashboard card picker.
5. In the visual editor, select your **WLED light entities**, choose the controls to show, and save.

If upgrading from v1.2.x, existing `type: custom:wled-effect-card` cards should continue to load. Keep a backup of your dashboard configuration before upgrading. You should not need to recreate the card.

### Manual installation

1. Copy `wled-effect-card.js` to `/config/www/wled-effect-card.js`.
2. Under **Settings > Dashboards > Resources**, register `/local/wled-effect-card.js` as a **JavaScript module**.
3. Reload the dashboard and add `custom:wled-effect-card`.

**Do not load manual and HACS production copies together.** Only one production `wled-effect-card.js` resource should register `custom:wled-effect-card`. The separately named development card is for development testing only.

## Visual configuration

The visual editor groups settings into:

- **WLED light entities and card:** Select one or more lights, device icon, and optional header title.
- **Appearance:** Choose Standard/ Filled and Rounded/ Squared independently.
- **Controls and arrangement:** Enable each control, edit its label and icon, and use the Up/Down buttons to change its position.

The device selector remains at the top. If Power is enabled, it shares the header row. The Effect control is enabled by default for compatibility, but can be disabled.

### YAML examples

**Existing v1.2.x configuration (still supported):**

```yaml
type: custom:wled-effect-card
entity: light.wled
name: Effect
icon: mdi:creation
```

**Multiple devices and a compact control layout:**

```yaml
type: custom:wled-effect-card
entities:
  - light.wled
  - light.small_christmas_tree
header_title: Christmas Lights
show_effect: true
show_preset: true
show_palette: true
show_power: true
show_brightness: true
show_primary_color: true
show_speed: true
show_intensity: true
slider_fill: filled
slider_shape: rounded
control_order: power,preset,effect,palette,color,brightness,speed,intensity
label_speed: Effect Speed
icon_speed: mdi:speedometer
```

Replace the sample entity IDs with your own WLED light entities from **Developer Tools > States**. Presets and other related controls depend on which entities Home Assistant exposes for each WLED device.

### Common YAML options

| Option | Purpose |
|---|---|
| `entity` | Legacy single WLED light entity. |
| `entities` | List of WLED light entities available in the device selector. |
| `header_title` | Optional integrated card heading. |
| `icon` | Device selector icon in new configurations; older effect-only cards retain their legacy effect icon when upgraded. |
| `show_effect` | Show Effect (default on). |
| `show_preset`, `show_palette`, `show_power`, `show_brightness`, `show_primary_color`, `show_speed`, `show_intensity` | Enable optional controls (default off). |
| `slider_fill` | `standard` or `filled`. |
| `slider_shape` | `rounded` or `squared`. |
| `control_order` | Comma-separated internal control IDs, usually set using the editor's reorder buttons. |
| `label_<control>` | Custom label, for example `label_speed`. |
| `icon_<control>` | Custom icon, for example `icon_palette`. |

Valid control IDs: `effect`, `preset`, `palette`, `color`, `power`, `brightness`, `speed`, `intensity`.

## Troubleshooting

- **Missing controls:** Check that the relevant WLED entity and associated Home Assistant entities exist. Some controls require integration entities that may not be available on every controller.
- **A preset shows no active name:** Home Assistant can report the preset entity state as `unknown`; the preset list can still be selectable.
- **Old JavaScript after updating:** Check **Settings > Dashboards > Resources** and reload with a new version query parameter. Browsers and compressed HACS assets may cache old content. In particular, verify the version shown at the top of the served JavaScript before diagnosing card behavior.
- **Duplicate registration:** Do not load two different production versions of `custom:wled-effect-card` in the same browser session. Close and reopen the browser after replacing the production file.
- **WLED unavailable:** Confirm the selected WLED light entity is online in **Developer Tools > States**.

## Compatibility

- Home Assistant with support for custom dashboard JavaScript modules and the official WLED integration.
- WLED light entities with an `effect_list` attribute for Effect selection; other controls depend on their corresponding Home Assistant entities.
- Tested during development on desktop and the Home Assistant Android app; broader configurations still require community testing.

## License

[MIT](LICENSE)
