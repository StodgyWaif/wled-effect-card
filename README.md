# WLED Effect Card

A compact Home Assistant dashboard card for selecting effects exposed by the Home Assistant WLED integration.

The card automatically reads the selected light entity's `effect_list` attribute.

## Preview

![WLED Effect Card showing the effect selector](images/wled-effect-card.png)

## Features

- Automatically discovers WLED effects
- Home Assistant-style tile appearance
- Rounded, scrollable effect menu
- Highlights the active effect
- Responds to external effect changes
- Keyboard navigation
- Light and dark theme support
- No backend integration required
- Native Home Assistant visual configuration editor compatible with current Home Assistant releases

## HACS installation

1. Open HACS.
2. Open the three-dot menu and select **Custom repositories**.
3. Add this repository URL and choose **Dashboard**.
4. Install **WLED Effect Card**.
5. Refresh Home Assistant.

## Visual configuration

Add **WLED Effect Card** from the Home Assistant card picker, then choose the WLED light entity, name, and icon. No YAML is required.

## YAML configuration (optional)

```yaml
type: custom:wled-effect-card
entity: light.wled_segment_1
name: Effect
icon: mdi:creation
```

Use a WLED light entity whose state attributes contain `effect_list`.

## Options

| Option | Required | Default | Description |
|---|---:|---|---|
| `entity` | Yes | None | WLED light entity containing `effect_list` |
| `name` | No | `Effect` | Label shown on the card |
| `icon` | No | `mdi:creation` | Icon shown on the card |

## Manual installation

Copy `wled-effect-card.js` to `/config/www/`, then register `/local/wled-effect-card.js` as a JavaScript module under **Settings > Dashboards > Resources**.

## Compatibility

- Home Assistant: current supported releases
- WLED: entities exposed by the official Home Assistant WLED integration with an `effect_list` attribute
- HACS/Marketplace: Dashboard plugin

## Troubleshooting

### Duplicate resources

Do not load both manual and HACS copies. When installed through HACS, keep only:

```text
/hacsfiles/wled-effect-card/wled-effect-card.js
```

Remove resources such as `/local/wled-effect-card.js`, then restart Home Assistant and clear the frontend cache.

### Entity requirements

Choose a WLED `light` entity with an `effect_list` attribute. Selecting an effect calls `light.turn_on`, so choosing an effect will also turn on an inactive light.

## License

MIT
