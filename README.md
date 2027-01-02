# WLED Effect Card

A customizable Home Assistant dashboard card for WLED controllers. Select devices and choose which controls to show. No companion integration is required for standard controls.

## Preview

![WLED Effect Card v1.3.0 preview](images/wled-effect-card.png)

*Example with Filled sliders and Squared corners.*

### Visual configuration editor

![WLED Effect Card visual editor](images/wled-effect-card-editor.png)

*Enable controls, reorder them, and customize labels and icons.*

## Features

- Multiple WLED light selection.
- Optional Effect, Preset, Palette, Power, Brightness, Primary Color, Speed, and Intensity controls.
- Representative palette gradient previews, including fallback previews for unknown names.
- Standard/Filled sliders and Rounded/Squared corners.
- Optional integrated header and device Power button.
- Custom control labels, icons, visibility, and order in the visual editor.
- Uses the Home Assistant WLED integration; no direct browser connection to WLED required.

Palette previews are illustrative and may not match actual LED output. Secondary/tertiary colors and segment-level features are deferred.

## Installation

### HACS

1. Find **WLED Effect Card** in HACS and install it. If necessary, add `https://github.com/StodgyWaif/wled-effect-card` as a Dashboard custom repository.
2. Refresh the Home Assistant dashboard.
3. Add **WLED Effect Card** from the card picker and choose WLED light entities.

### Manual

Copy `wled-effect-card.js` to `/config/www/`, register `/local/wled-effect-card.js` under **Settings > Dashboards > Resources** as a JavaScript module, and reload.

Do not register manual and HACS production copies simultaneously.

## Configuration

The visual editor has **WLED light entities and card**, **Appearance**, and **Controls and arrangement** sections. All controls are optional, including Effect, which defaults to visible for existing users. The device selector remains at the top.

### v1.3.1 appearance and visibility settings

- **Device selector visibility:** Automatic hides the selector when only one WLED entity is configured. Always show and Always hide override that behavior. When hidden, the first configured entity is used.
- **Header appearance:** Off, Style 1 - Shaded, Style 2 - Outlined, or Style 3 - Accent. An empty header disappears automatically.
- **Power button placement:** In header or Separate row. The separate row follows the Standard/Filled slider and Rounded/Squared corner appearance.
- **Control icons:** Select a custom icon or clear the icon field to hide it. Labels, visibility, and ordering remain configurable.


### Existing configuration (supported)

```yaml
type: custom:wled-effect-card
entity: light.wled
name: Effect
icon: mdi:creation
```

### Multi-device example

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
slider_shape: squared
control_order: power,preset,effect,palette,color,brightness,speed,intensity
label_speed: Effect Speed
icon_speed: mdi:speedometer
```

Replace sample entity IDs with your own WLED lights. Other controls depend on the related entities available in Home Assistant.

| Option | Meaning |
|---|---|
| `entity` | Legacy single light entity. |
| `entities` | Device-selector light list. |
| `header_title` | Optional integrated heading. |
| `show_effect` | Effect visible by default; set `false` to hide. |
| `show_preset`, `show_palette`, `show_power`, `show_brightness`, `show_primary_color`, `show_speed`, `show_intensity` | Optional controls; default hidden. |
| `slider_fill` | `standard` or `filled`. |
| `slider_shape` | `rounded` or `squared`. |
| `control_order` | Comma-separated control IDs (editor manages this). |
| `label_<control>`, `icon_<control>` | Optional per-control customization. |

Control IDs: `effect`, `preset`, `palette`, `color`, `power`, `brightness`, `speed`, `intensity`.

## Troubleshooting

- Missing controls: verify the WLED light and related Home Assistant entities in **Developer Tools > States**.
- Unknown active preset: Home Assistant may report `unknown` while preset choices remain available.
- Stale JavaScript: verify the resource URL, use a fresh version query parameter, and reload. HACS compressed assets may retain old versions.
- Duplicate resources: keep only one production `custom:wled-effect-card` registration per browser session.

## Compatibility

Home Assistant custom dashboard cards and the official WLED integration. Effect selection requires an entity exposing `effect_list`. Tested during development on desktop and Android; broader community configurations may differ.

## License

[MIT](LICENSE)
