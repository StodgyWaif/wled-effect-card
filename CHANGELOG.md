# Changelog

## v1.3.1

### Fixed
- Preserve control visibility, labels, icons, ordering, and appearance when WLED entities change in the visual editor.
- Remove the empty header area when no header content is visible.
- Correct the separate Power row rendering and align its sizing and corners with the card appearance settings.

### Improved
- Device selector visibility: Automatic (hidden for a single entity), Always show, or Always hide.
- Header appearance: Off, Shaded, Outlined, and Accent.
- Power placement: In header or Separate row, with styling suited to Standard and Filled sliders.
- Allow clearing default icons for the device selector, Effect, Primary Color, Brightness, Speed, and Intensity controls.

Existing configurations remain supported. No companion integration is required.

## [1.2.5]

### Fixed

- Prevents the effect menu from closing prematurely on phones
- Uses `click` for touch-compatible option selection and outside dismissal
- Uses `composedPath()` to distinguish inside and outside taps reliably
- Preserves vertical touch scrolling in long effect lists

## [1.2.4]

### Fixed

- Handles effect selection on `pointerdown` before the popover can close
- Uses delegated menu event handling for dynamically generated options
- Promotes selection diagnostics to normal console information output

## [1.2.3]

### Fixed

- Sends effect changes through Home Assistant WebSocket `call_service`, matching Developer Tools Actions
- Adds console diagnostics and visible service-call error details

## [1.2.2]

### Fixed

- Restored the last known-good v1.1.1 effect-selection implementation
- Rolled back the v1.2.0 and v1.2.1 runtime selection changes
- Retained the native visual configuration editor

## [1.2.1]

### Fixed

- Restored reliable WLED effect selection after the v1.2.0 pending-state regression
- Uses the Home Assistant service target argument for the configured light entity


## [1.2.0]

### Added

- Viewport-aware effect menu that opens upward when needed
- Pending effect state handling
- Improved ARIA relationships and announcements
- Long effect-name wrapping
- JavaScript syntax validation in GitHub Actions
- Duplicate-resource troubleshooting documentation

## [1.1.1]

### Fixed

- Added a dedicated Home Assistant visual card editor
