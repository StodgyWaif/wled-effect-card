    const WLED_EFFECT_CARD_VERSION = "1.3.1";
  
    console.info(
      `%c WLED-EFFECT-CARD %c ${WLED_EFFECT_CARD_VERSION} `,
      "color: white; background: #03a9f4; font-weight: 700;",
      "color: #03a9f4; background: white; font-weight: 700;"
    );
  
    class WledEffectCard extends HTMLElement {
      setConfig(config) {
        const devices = Array.isArray(config.entities) ? config.entities : [];
        if (!config.entity && !devices.length) throw new Error("Choose at least one WLED light entity");
        if (config.entity && !config.entity.startsWith("light.")) throw new Error("The entity must be a light entity");
        if (devices.some(id => typeof id !== "string" || !id.startsWith("light."))) throw new Error("All selectable entities must be lights");
        this._config = { name: "Effect", icon: "mdi:creation", show_current_effect: true, ...config };
        const allowed = this._availableEntities();
        if (!allowed.includes(this._activeEntity)) this._activeEntity = allowed.includes(config.entity) ? config.entity : allowed[0];
        this._buildCard();
        this._applyControlLayout();


        const titleNode = this._card.querySelector(".device-header-title");
        const title = typeof this._config.header_title === "string" ? this._config.header_title.trim() : "";
        titleNode.textContent = title;
        titleNode.style.display = title ? "block" : "none";
        this._updateCard();
      }
  
      async _loadEntityRegistry() {
        if (this._registryLoading || this._entityRegistry) return;
        this._registryLoading = true;
        try {
          const registry = await this._hass?.callWS?.({ type: "config/entity_registry/list" });
          if (Array.isArray(registry)) this._entityRegistry = registry;
        } catch (error) {
          console.warn("WLED Effect Card: unable to load entity registry", error);
        } finally {
          this._registryLoading = false;
          this._updateCard();
        }
      }
      _relatedNumber(kind) {
        if (!this._activeEntity) return null;
        // Prefer an exact, conventional Home Assistant entity name when present.
        // For light.wled this matches number.wled_speed and number.wled_intensity.
        const suffix = this._activeEntity.slice("light.".length);
        const conventional = `number.${suffix}_${kind}`;
        const exactState = this._hass?.states?.[conventional];
        if (exactState && exactState.state !== "unavailable" && exactState.state !== "unknown") {
          if (!this._entityRegistry) return conventional;
          const lightEntry = this._entityRegistry.find(e => e.entity_id === this._activeEntity);
          const numberEntry = this._entityRegistry.find(e => e.entity_id === conventional);
          if (lightEntry?.device_id && lightEntry.device_id === numberEntry?.device_id) return conventional;
        }
        if (!this._entityRegistry) return null;
        const light = this._entityRegistry.find(e => e.entity_id === this._activeEntity);
        if (!light?.device_id) return null;
        const candidates = this._entityRegistry.filter(e => e.device_id === light.device_id && e.entity_id?.startsWith("number.") && this._hass.states[e.entity_id]);
        const matches = candidates.filter(e => {
          const label = `${e.entity_id} ${e.original_name || ""} ${e.name || ""}`.toLowerCase();
          return label.includes(kind);
        });
        if (matches.length === 1) return matches[0].entity_id;
        if (matches.length > 1) {
          const segment = this._activeEntity.match(/segment[_ ]?(\d+)/i)?.[1];
          if (segment) {
            const exact = matches.filter(e => `${e.entity_id} ${e.original_name || ""} ${e.name || ""}`.toLowerCase().includes(`segment ${segment}`) || e.entity_id.includes(`segment_${segment}`));
            if (exact.length === 1) return exact[0].entity_id;
          }
        }
        return null;
      }
      // Illustrative previews only. Palette names and custom palette content vary by WLED version.
    // Unknown names receive a stable, name-derived gradient, never an empty slot.
    _palettePreview(name) {
      const palettes = {
        "Rainbow": "#f00 #ffb900 #ff0 #00c853 #00bfff #3535ff #ba00ff",
        "Rainbow Bands": "#f00 #210000 #ffb900 #201500 #00d050 #001a10 #2b59ff",
        "Red & Blue": "#ee1717 #081b7c #ee1717 #081b7c",
        "Orange & Teal": "#f26922 #d48c54 #8a9394 #218d92 #007c88",
        "C9": "#e5232d #e4a124 #188f4d #2557b8",
        "Fire": "#fff #ffeb50 #ff9c19 #e62800 #230000",
        "Icefire": "#fff #a6e9ff #2b9ae8 #153aaf #090e36",
        "Forest": "#c9bd37 #8ba42b #347c32 #0b3d22",
        "Ocean": "#fff #51c9ce #158fa9 #13578e #07254d",
        "Lava": "#300000 #b10c00 #ff6100 #ffcb22 #fff4bb",
        "Sunset": "#12245d #69357b #c8416c #f76b39 #ffd05c",
        "Traffic Light": "#e32323 #e32323 #f8cb26 #188e42 #188e42",
        "Party": "#fc0080 #e8e600 #16cf43 #00b9ff #8125d9",
        "Pastel": "#f4a8c8 #f7d6a0 #f3efad #b7e8d2 #b8c8f6",
        "Pink Candy": "#f9d1e7 #ff71c8 #e62f9d #ffe2f2",
        "Red Flash": "#180000 #fa1010 #fff0e6 #fa1010 #180000",
        "Red Reef": "#320720 #c1194b #fc6444 #efb05e #4d143f",
        "Red Shift": "#15000a #750022 #f32239 #ff7652 #f5b47d",
        "Drywet": "#b8a768 #d7d4b0 #538eab #14527b #d1c18e",
        "Fairy Reef": "#f8a2e6 #ae7fe5 #48c8db #6de1b3 #f6d39c",
        "Fireworks": "#0a0b28 #f8eaca #fa3376 #3929b0 #f9d555",
        "Grintage": "#483b24 #91854a #c6a76a #557348 #252f29",
        "Hult": "#120a36 #4c1b83 #b33d97 #f78d64 #f5d885",
        "Hult 64": "#160d48 #422b9a #8b44ca #dd64b3 #f2c46e",
        "Jul": "#a00018 #e43132 #f3dcba #2f9850 #064a31",
        "Landscape": "#233f76 #7cb5cf #e2d7a7 #718d3b #263f27",
        "Light Pink": "#fff4f7 #ffd6e8 #f59bc8 #e969aa",
        "Lite Light": "#fff #fff4be #ffda78 #fff #d3edff",
        "Magenta": "#2b003d #9c12a9 #ed31ce #ff9de9 #680b9a",
        "Magma": "#12000c #5a0726 #b52728 #f26a23 #ffd05c",
        "Blobs": "#1d174a #6542b0 #e455a4 #f2c15a #3c9fc5",
        "Frizzles": "#f0c900 #e44d5c #852dd4 #2ac8e3 #79e13e",
        "Hipotic": "#1d064a #722fc7 #e332d3 #2bbce0 #ffe36a",
        "Juggle": "#f72e3c #ffcf33 #2dd2b2 #4567ea #c63be5",
        "Matrix1": "#001500 #006c22 #25ff67 #003c13 #0aef45",
        "Rotating": "#fc432c #ffde39 #46df6d #25bde6 #ac42f3",
        "Solid": "#fff #fff",
        "Time": "#0c1c52 #2b5eae #80c6ef #f6c16a #ec724d",
        "Twinkleup1": "#080b30 #2340a4 #fff #1c58c4 #090e36",
        "Twinkleup2": "#100c30 #a22bc0 #fff #e45eaa #180e42",
        "Twinkleup3": "#0b2727 #26b8a2 #fff #4ac9e2 #0b303e",
        "Twinkleup4": "#2c130a #e17427 #fff4d1 #d34219 #3a140b",
        "Twinkleup5": "#172b0a #76b832 #fff9bc #2d9d55 #0a321b",
        "Twinkleup6": "#260d32 #be3b96 #f9e7fc #693ac1 #1d113a",
        "Twinkleup7": "#201e32 #9b8dbb #fff #5e6dba #1a213a",
        "Twinkleup8": "#140c36 #3757bb #ffecc5 #c94f99 #1a1648",
        "Twinkleup9": "#251c12 #bb8550 #fff #8d4f27 #26160e",
        "Waving Cell": "#091f45 #1768b5 #38c6cc #91e4bc #234d88",
        "Blends": "#e43a6a #f3a45a #e4dc8d #6ec4c0 #7463bf",
        "Candy": "#fa3364 #fff #5cd0bf #f6b1d4 #fff",
        "Chase Stripes": "#e12536 #fff0cf #1b9e6b #1748a5 #f1c34c",
        "Christmas Scan": "#e31b23 #fff8d8 #117d3b #e31b23 #fff8d8",
        "Christmas Scan 2": "#135b32 #f7c951 #c4212e #fff #135b32",
        "Christmas Snake": "#c5162e #f9e9bc #08733b #f5bd31 #c5162e",
        "Color Chase": "#f00 #ff0 #00d050 #008bff #a400ff",
        "Colortwinkles": "#160d34 #f53d8b #ffe486 #4de4e4 #a26bff",
        "Glitter": "#202044 #c2c5f7 #fff #e0b0fc #171735",
        "Layer Template": "#344b87 #53a4bc #dfcc8a #e47b6e #62488e",
        "New Years Twinkle": "#0b1244 #e8c46d #fff #b1b8ee #e9bc63",
        "Noise 4": "#1c1654 #462ea3 #27a4b6 #a6d36b #e65a89",
        "Orangery": "#5b1800 #d64a04 #ff9e23 #ffd46a #a42a02",
        "Phased": "#19235d #4e56c1 #ad58d5 #f49a77 #f7d77e",
        "Pixelwave": "#0b204b #157eae #38d4c1 #e9da7c #db568b",
        "Theater Rainbow": "#f00 #ffb900 #ff0 #00d050 #008bff #a400ff",
        "Twinklecat": "#0c0d36 #bd52c5 #fff2ce #53c2e8 #15124a",
        "Cloud": "#222b53 #687ba7 #b9c8dd #f2f5fa #8da6c5",
        "Colorwaves": "#ef315d #ffa53d #e8ed6c #38d3b3 #427ff0 #ad42db",
        "Bpm": "#5e1b87 #e641a1 #f5ad44 #52c8bb #2647b3",
        "Fill Noise": "#10193b #375f9d #42b3ad #dfd66a #a94a9a",
        "Noise 1": "#1b2556 #3058a1 #3f9fce #6ed7b2 #c0de80",
        "Noise 2": "#3a104e #8832a3 #e455ac #e8ad72 #5272bf",
        "Noise 3": "#072c32 #188c82 #78cc9e #e7d178 #c27a58",
        "Lake": "#061d4b #125b9d #3ca9c7 #85d8da #194a87",
        "Meteor": "#100d2d #3d3c94 #e5a9cc #fff #183d9b",
        "Copy Segment": "#db4060 #e8ad61 #4db4ac #5a69bf",
        "Railway": "#4c1c21 #b8443c #e5b25a #6d835a #253b59",
        "Ripple": "#172450 #4268a5 #74c7df #cceef0 #346a9b",
        "Twinklefox": "#120c37 #8846b5 #ffdaaf #e6508f #171548",
        "Fire Glitter": "#270000 #b42106 #ffb52b #fff9d6 #ff6b12",
        "Default": "#ed4c6e #f6b953 #76caa5 #5c8dd1 #b778d9",
        "Random Cycle": "#e83e5b #e9c14a #43c7b4 #566ee0 #d15eb6",
        "Color 1": "#ff4545 #ff4545",
        "Color 2": "#38b6ef #38b6ef",
        "Colors 1&2": "#f34d65 #a14e9e #388bd8",
        "Colors Only": "#ef4860 #edb94d #4ec59c #5d7be3",
        "Analogous": "#e74380 #ec6c50 #eeb94e #d7dc68",
        "Complementary": "#f2a72d #3d76d5 #f2a72d #3d76d5",
        "Tertiary": "#ed585c #e7c34e #4cbab7 #8c69d2",
        "Drywet": "#b8a768 #d7d4b0 #538eab #14527b #d1c18e"
      };
      const key = String(name ?? "").replace(/^\*\s*/, "").trim();
      if (palettes[key]) return palettes[key].split(" ");
      // Deterministic fallback: same name, same colors on every render and device.
      let hash = 2166136261;
      for (const char of key.toLowerCase()) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
      const hue = hash % 360;
      return [0, 42, 92, 145, 198].map((offset, index) =>
        `hsl(${(hue + offset) % 360}, ${65 + index % 3 * 10}%, ${38 + index % 2 * 17}%)`);
    }
    _swatch(colors) {
        const swatch = document.createElement("span");
        swatch.className = "palette-swatch";
        swatch.style.background = `linear-gradient(to right, ${colors.join(", ")})`;
        swatch.title = "Illustrative colors; may not match WLED output";
        swatch.setAttribute("aria-hidden", "true");
        return swatch;
      }
      _relatedPalette() {
        if (!this._activeEntity || !this._hass) return null;
        const suffix = this._activeEntity.slice("light.".length);
        const conventional = [`select.${suffix}_color_palette`, `select.${suffix}_palette`];
        const registry = this._entityRegistry;
        const light = registry?.find(e => e.entity_id === this._activeEntity);
        for (const id of conventional) {
          const state = this._hass.states[id];
          if (!state || !Array.isArray(state.attributes.options)) continue;
          if (!registry) return id;
          const entry = registry.find(e => e.entity_id === id);
          if (light?.device_id && entry?.device_id === light.device_id) return id;
        }
        if (!light?.device_id) return null;
        const matches = registry.filter(e => e.device_id === light.device_id && e.entity_id?.startsWith("select.") && this._hass.states[e.entity_id] && /palette/i.test(`${e.entity_id} ${e.name || ""} ${e.original_name || ""}`) && Array.isArray(this._hass.states[e.entity_id].attributes.options));
        if (matches.length === 1) return matches[0].entity_id;
        if (matches.length > 1) {
          const segment = this._activeEntity.match(/segment[_ ]?(\d+)/i)?.[1];
          if (segment) {
            const exact = matches.filter(e => e.entity_id.includes(`segment_${segment}`) || `${e.name || ""} ${e.original_name || ""}`.toLowerCase().includes(`segment ${segment}`));
            if (exact.length === 1) return exact[0].entity_id;
          }
        }
        return null;
      }
      _relatedPreset() {
        if (!this._activeEntity || !this._hass) return null;
        const suffix = this._activeEntity.slice("light.".length);
        const conventional = `select.${suffix}_preset`;
        const registry = this._entityRegistry;
        const light = registry?.find(e => e.entity_id === this._activeEntity);
        const valid = id => Array.isArray(this._hass.states[id]?.attributes?.options);
        if (valid(conventional)) {
          if (!registry) return conventional;
          const entry = registry.find(e => e.entity_id === conventional);
          if (light?.device_id && light.device_id === entry?.device_id) return conventional;
        }
        if (!light?.device_id) return null;
        const matches = registry.filter(e => e.device_id === light.device_id && e.entity_id?.startsWith("select.") && valid(e.entity_id) && /preset/i.test(`${e.entity_id} ${e.name || ""} ${e.original_name || ""}`));
        if (matches.length === 1) return matches[0].entity_id;
        if (matches.length > 1) {
          const segment = this._activeEntity.match(/segment[_ ]?(\d+)/i)?.[1];
          if (segment) {
            const exact = matches.filter(e => e.entity_id.includes(`segment_${segment}`) || `${e.name || ""} ${e.original_name || ""}`.toLowerCase().includes(`segment ${segment}`));
            if (exact.length === 1) return exact[0].entity_id;
          }
        }
        return null;
      }
      _availableEntities() {
        const configured = Array.isArray(this._config?.entities) ? this._config.entities : [];
        const ids = configured.length ? configured : [this._config?.entity];
        return [...new Set(ids.filter(id => typeof id === "string" && id.startsWith("light.")))];
      }
      set hass(hass) {
        this._hass = hass;
        if (!this._entityRegistry) this._loadEntityRegistry();
        this._updateCard();
      }
  
      connectedCallback() {
        this._loadEntityRegistry();
        this._outsideClickHandler = (event) => {
          const path = typeof event.composedPath === "function" ? event.composedPath() : [];
          const insideCard = path.includes(this) || this.contains(event.target);
          if (!insideCard) { if (this._menuOpen) this._closeMenu(); this._closeDeviceMenu(); this._closePreset(); this._closePalette(); this._closePreset(); }
        };
        this._escapeHandler = (event) => {
          if (event.key === "Escape") {
            if (this._presetOpen) { this._closePreset(); this._presetTrigger?.focus(); }
            else if (this._paletteOpen) { this._closePalette(); this._paletteTrigger?.focus(); }
            else if (this._deviceMenuOpen) { this._closeDeviceMenu(); this._devicePicker?.focus(); }
            else if (this._menuOpen) { this._closeMenu(); this._row?.focus(); }
          }
        };
        document.addEventListener("click", this._outsideClickHandler);
        document.addEventListener("keydown", this._escapeHandler);
      }
  
      disconnectedCallback() {
        document.removeEventListener("click", this._outsideClickHandler);
        document.removeEventListener("keydown", this._escapeHandler);
      }
  
      _buildCard() {
        if (this._card) return;
        this._card = document.createElement("ha-card");
        this._card.innerHTML = `
          <style>
            ha-card { display: block; position: relative; z-index: auto; overflow: visible; background: transparent; border: none; box-shadow: none; }
            .squared-mode .control, .squared-mode .primary-color-row, .squared-mode .effect-row, .squared-mode .device-picker, .squared-mode .palette-trigger, .squared-mode .preset-trigger { border-radius: 8px; }
            .squared-mode .icon-circle, .squared-mode .arrow-circle, .squared-mode .bubble-icon, .squared-mode .color-icon { border-radius: 8px; }
            .effect-wrapper { position: relative; width: 100%; display: flex; flex-direction: column; gap: 8px; }
            .effect-control { position: relative; width: 100%; }
            .effect-wrapper > .controls { display: contents; }
            .effect-wrapper > .control { margin: 0 8px; }
            .effect-wrapper > .primary-color-row, .effect-wrapper > .power-control, .effect-wrapper > .palette-wrapper, .effect-wrapper > .preset-wrapper { margin-top: 0; margin-bottom: 0; }
            .effect-wrapper > .status { order: 999; }
            .device-wrapper { display: none; position: relative; margin-bottom: 8px; }
            .device-picker { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 48px; padding: 10px 14px; box-sizing: border-box; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer; }
            .device-picker:focus-visible { outline: 2px solid var(--primary-color); }
            .device-custom-icon { flex-shrink: 0; --mdc-icon-size: 22px; }
            .device-label { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
            .device-picker ha-icon { flex-shrink: 0; --mdc-icon-size: 22px; }
            .device-menu { position: absolute; top: calc(100% + 3px); left: 0; right: 0; z-index: 10000; display: none; max-height: min(60vh, 440px); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 6px 0; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); box-shadow: 0 6px 20px rgba(0,0,0,.18); }
            .device-menu.open { display: block; }
            .device-option { display: block; width: 100%; min-height: 48px; padding: 12px 16px; border: none; background: transparent; color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer; overflow-wrap: anywhere; }
            .device-option:hover, .device-option:focus-visible { background: var(--secondary-background-color, rgba(0,0,0,.06)); }
            .device-option.selected { color: var(--primary-color, #03a9f4); font-weight: 600; }
            .preset-wrapper { display: none; position: relative; margin: 8px 8px 0; }
            .preset-trigger { width: 100%; min-height: 46px; padding: 10px 14px; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer; }
            .preset-trigger:focus-visible { outline: 2px solid var(--primary-color); }
            .preset-menu { display: none; position: absolute; top: calc(100% + 3px); left: 0; right: 0; z-index: 10002; max-height: min(60vh, 440px); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 4px 0; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); box-shadow: 0 6px 20px rgba(0,0,0,.18); }
            .preset-menu.open { display: block; }
            .preset-option { display: block; width: 100%; min-height: 48px; padding: 10px 14px; border: 0; background: transparent; color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer; }
            .preset-option.selected { color: var(--primary-color, #03a9f4); font-weight: 600; }
            .preset-option:hover, .preset-option:focus-visible { background: var(--secondary-background-color, rgba(0,0,0,.06)); }
            .palette-wrapper { display: none; position: relative; margin: 8px 8px 0; }
            .palette-trigger { width: 100%; min-height: 46px; padding: 10px 14px; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .palette-trigger:focus-visible { outline: 2px solid var(--primary-color); }
            .palette-menu { display: none; position: absolute; top: calc(100% + 3px); left: 0; right: 0; z-index: 10001; max-height: min(60vh, 440px); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); box-shadow: 0 6px 20px rgba(0,0,0,.18); }
            .palette-menu.open { display: block; }
            .palette-option { display: flex; align-items: center; gap: 10px; width: 100%; height: 48px; min-height: 48px; box-sizing: border-box; padding: 6px 12px; border: none; background: transparent; color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer; }
            .palette-swatch { flex: 0 0 76px; width: 76px; height: 20px; border: none; border-radius: 5px; box-sizing: border-box; }
            .palette-placeholder { flex: 0 0 76px; width: 76px; }
            .palette-option-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            .palette-trigger { display: flex; align-items: center; gap: 10px; }
            .palette-trigger .palette-option-label { flex: 1; }
            .palette-trigger .palette-swatch { flex-basis: 76px; }
            .palette-menu { padding: 4px 0; }
            .palette-option.selected { color: var(--primary-color, #03a9f4); font-weight: 600; }
            .palette-option:hover, .palette-option:focus-visible { background: var(--secondary-background-color, rgba(0,0,0,.06)); }
            .bubble-mode .control { display: none; position: relative; grid-template-columns: 1fr; min-height: 54px; border-radius: 28px; overflow: hidden; background: var(--secondary-background-color, #e5e5e5); isolation: isolate; }
            .bubble-mode .control[style*="grid"] { display: grid; }
            .bubble-mode .control input[type="range"] { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ew-resize; z-index: 3; touch-action: pan-y; }
            .bubble-mode .control .bubble-fill { position: absolute; inset: 0 auto 0 0; width: var(--fill, 0%); background: var(--fill-color, #4aaef7); pointer-events: none; z-index: 0; }
            .bubble-mode .control .bubble-label { position: relative; z-index: 1; padding-left: 64px; font-weight: 600; pointer-events: none; }
            .bubble-mode .control output { position: absolute; right: 18px; z-index: 1; font-weight: 600; pointer-events: none; }
            .bubble-mode .control .bubble-icon { position: absolute; left: 6px; top: 5px; width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: var(--card-background-color, #fff); z-index: 1; pointer-events: none; }
            .control .bubble-fill, .control .bubble-icon { display: none; }
            .bubble-mode .control.icon-cleared .bubble-icon, .control.icon-cleared .bubble-icon,
            .bubble-mode .primary-color-row .color-icon.icon-cleared, .primary-color-row .color-icon.icon-cleared { display: none !important; }
            .bubble-mode .control.icon-cleared .bubble-label { left: 12px; }

            .bubble-mode .control .bubble-fill, .bubble-mode .control .bubble-icon { display: grid; }
            .bubble-mode .primary-color-row { position: relative; min-height: 54px; margin: 10px 8px 0; border-radius: 28px; overflow: hidden; background: linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red); }
            .bubble-mode .primary-color-row .color-label { position: relative; z-index: 1; padding-left: 64px; font-weight: 600; pointer-events: none; color: #111; }
            .bubble-mode .primary-color-row .color-icon { position: absolute; left: 6px; top: 5px; width: 44px; height: 44px; border-radius: 50%; background: #fff; display: grid; place-items: center; z-index: 1; pointer-events: none; }
            .primary-color-row .color-icon { display: none; }
            .bubble-mode .primary-color-row .color-icon { display: grid; }
            .bubble-mode .primary-color-picker { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0; opacity: 0; cursor: ew-resize; z-index: 2; }
            .bubble-mode .primary-color-row .hue-marker { position: absolute; left: clamp(4px, var(--hue-position, 0%), calc(100% - 8px)); top: 7px; bottom: 7px; width: 4px; border-radius: 4px; background: #fff; box-shadow: 0 0 2px #222; pointer-events: none; z-index: 1; }
            .primary-color-row .hue-marker { display: none; }
            .bubble-mode .primary-color-row .hue-marker { display: block; }
            .primary-color-row { display: none; align-items: center; justify-content: space-between; margin: 10px 8px 0; gap: 12px; font-size: 14px; }
            .primary-color-picker { width: min(45%, 240px); height: 22px; padding: 0; border: 0; border-radius: 12px; appearance: none; -webkit-appearance: none; background: linear-gradient(to right, red, yellow, lime, cyan, blue, magenta, red); cursor: ew-resize; }
            .primary-color-picker::-webkit-slider-thumb { appearance: none; -webkit-appearance: none; width: 12px; height: 30px; border: 2px solid white; border-radius: 7px; background: #fff; box-shadow: 0 0 2px #333; }
            .primary-color-picker::-moz-range-thumb { width: 10px; height: 28px; border: 2px solid white; border-radius: 7px; background: #fff; box-shadow: 0 0 2px #333; }
            .primary-color-row .color-swatch { flex: 0 0 28px; height: 28px; border-radius: 50%; border: 2px solid var(--divider-color, #ddd); background: var(--selected-hue, red); box-sizing: border-box; }
            .bubble-mode .primary-color-row .color-swatch { display: none; }
            .bubble-mode .control input[type="range"], .control input[type="range"] { cursor: ew-resize; }
            .primary-color-picker:focus-visible { outline: 2px solid var(--primary-color); }
          ha-card.squared-mode .effect-row, ha-card.squared-mode .device-picker, ha-card.squared-mode .preset-trigger, ha-card.squared-mode .palette-trigger, ha-card.squared-mode .control, ha-card.squared-mode .primary-color-row, ha-card.squared-mode .power-toggle { border-radius: 6px !important; }
          ha-card.squared-mode .icon-circle, ha-card.squared-mode .arrow-circle, ha-card.squared-mode .bubble-icon, ha-card.squared-mode .color-icon { border-radius: 6px !important; }
          .control .bubble-icon ha-icon, .color-icon ha-icon { --mdc-icon-size: 22px; }
          .control.custom-icon:not(.bubble-mode .control) .bubble-icon { display: inline-flex; }
          .control.custom-icon:not(.bubble-mode .control) { grid-template-columns: 28px 78px minmax(0,1fr) 38px; }
          .control.custom-icon:not(.bubble-mode .control) .bubble-icon { position: static; width: 28px; height: 28px; }
          .control.custom-icon:not(.bubble-mode .control) .bubble-label { grid-column: 2; }
          .control.custom-icon:not(.bubble-mode .control) input { grid-column: 3; }
          .control.custom-icon:not(.bubble-mode .control) output { grid-column: 4; }

            .power-control { display: none; align-items: center; justify-content: space-between; margin: 10px 8px 0; gap: 12px; font-size: 14px; }
            .power-toggle { border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); color: var(--primary-text-color); padding: 9px 16px; min-height: 44px; font: inherit; cursor: pointer; }
            .power-toggle[aria-pressed="true"] { color: var(--primary-color); font-weight: 600; }
            .controls { display: grid; gap: 8px; padding: 10px 8px 0; }
            .control { display: none; grid-template-columns: 78px minmax(0,1fr) 38px; align-items: center; gap: 8px; font-size: 13px; }
            .control input { width: 100%; accent-color: var(--primary-color); }
            .control output { text-align: right; }
            .effect-row { position: relative; display: flex; align-items: center; width: 100%; min-height: 56px; box-sizing: border-box; padding: 5px; color: var(--primary-text-color); background: var(--ha-card-background, var(--card-background-color, #e6e6e6)); border: 2px solid transparent; border-radius: 28px; cursor: pointer; outline: none; transition: border-color 120ms ease, background-color 120ms ease; }
            .effect-row:hover { background: var(--secondary-background-color, #dddddd); }
            .effect-row.open, .effect-row:focus-visible { border-color: var(--primary-color, #03a9f4); }
            .icon-circle, .arrow-circle { display: flex; flex: 0 0 46px; align-items: center; justify-content: center; width: 46px; height: 46px; box-sizing: border-box; color: var(--primary-text-color); background: var(--primary-background-color, #ffffff); border-radius: 50%; pointer-events: none; }
            .icon-circle { margin-right: 10px; }
            .icon-circle ha-icon { --mdc-icon-size: 23px; }
            .effect-name { flex: 1; min-width: 0; padding-right: 10px; overflow: hidden; color: var(--primary-text-color); font-size: 14px; font-weight: 600; line-height: 20px; text-overflow: ellipsis; white-space: nowrap; pointer-events: none; }
            .arrow-circle { transition: color 120ms ease, background-color 120ms ease; }
            .arrow-circle ha-icon { --mdc-icon-size: 24px; transition: transform 160ms ease; }
            .effect-row.open .arrow-circle { color: var(--text-primary-color, #ffffff); background: var(--primary-color, #03a9f4); }
            .effect-row.open .arrow-circle ha-icon { transform: rotate(180deg); }
            /* Unified trigger surfaces for all four dropdowns. */
            .effect-row { min-height: 46px; padding: 5px 10px; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); }
            .effect-row:hover { background: var(--card-background-color, #fff); }
            .effect-row.open, .effect-row:focus-visible { border-color: var(--primary-color); }
            .effect-row .arrow-circle { width: 28px; height: 28px; flex-basis: 28px; background: transparent; }
            .effect-row.open .arrow-circle { color: var(--primary-text-color); background: transparent; }
            .effect-row .arrow-circle ha-icon { --mdc-icon-size: 22px; }
            .preset-trigger, .palette-trigger { position: relative; padding-right: 40px; }
            .preset-trigger::after, .palette-trigger::after { content: ""; position: absolute; right: 18px; top: calc(50% - 4px); width: 8px; height: 8px; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); pointer-events: none; }
            .preset-trigger[aria-expanded="true"]::after, .palette-trigger[aria-expanded="true"]::after { transform: translateY(4px) rotate(225deg); }
            /* The card's 8px grid gap is the only gap between adjacent sliders. */
            .bubble-mode .effect-wrapper > .primary-color-row { margin: 0 8px; }
            /* Preset is the reference: identical box metrics and chevrons. */
            .device-picker, .effect-row, .preset-trigger, .palette-trigger { min-height: 46px; height: 46px; box-sizing: border-box; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); }
            .device-picker, .effect-row { position: relative; padding-right: 40px; }
            .device-picker > ha-icon:last-child, .effect-row .arrow-circle { display: none; }
            .device-picker::after, .effect-row::after, .preset-trigger::after, .palette-trigger::after { content: ""; position: absolute; right: 18px; top: calc(50% - 4px); width: 8px; height: 8px; box-sizing: border-box; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); pointer-events: none; }
            .device-picker[aria-expanded="true"]::after, .effect-row[aria-expanded="true"]::after, .preset-trigger[aria-expanded="true"]::after, .palette-trigger[aria-expanded="true"]::after { transform: translateY(4px) rotate(225deg); }
            .effect-row .icon-circle { width: 34px; height: 34px; flex-basis: 34px; margin-right: 10px; background: transparent; }
            /* Normalize the OUTER containers as well as their triggers. */
            .effect-wrapper > .device-wrapper, .effect-wrapper > .effect-control,
            .effect-wrapper > .preset-wrapper, .effect-wrapper > .palette-wrapper {
              width: auto; margin: 0 8px; min-width: 0; box-sizing: border-box;
            }
            .device-picker { justify-content: flex-start; gap: 10px; text-align: left; }
            .device-picker .device-label { flex: 1 1 auto; min-width: 0; text-align: left; }
            .device-picker .device-custom-icon { flex: 0 0 22px; }
            .device-picker, .effect-row, .preset-trigger, .palette-trigger {
              width: 100%; height: 46px; min-height: 46px; padding-top: 5px; padding-bottom: 5px;
              border: 1px solid var(--divider-color); border-radius: 14px;
              background: var(--card-background-color, #fff); box-sizing: border-box;
            }
            .device-header { order: 0; margin: 0 8px; padding: 10px; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--secondary-background-color, #eef2f5); min-width: 0; }
            .device-header.header-plain { background: transparent; border-color: transparent; padding: 0; }
            .device-header.header-outline { background: var(--card-background-color, #fff); }
            .device-header.header-off { border: 0; background: transparent; padding: 0; }
            .device-header.header-empty { display: none; }
            .power-control.power-separate { order: 1; margin: 0 8px; padding: 0 8px; min-height: 46px; border: 1px solid var(--divider-color); border-radius: 14px; background: var(--card-background-color, #fff); justify-content: space-between; }
            .power-control.power-separate > span { display: inline-flex; align-items: center; }
            .power-control.power-separate .power-toggle { margin-left: auto; }
            /* Keep the standalone Power row aligned with the other selectors. */
            .power-control.power-separate { min-height: 46px; padding: 3px 8px 3px 12px; box-sizing: border-box; }
            .power-control.power-separate .power-toggle { min-height: 34px; height: 34px; min-width: 46px; padding: 5px 10px; font-size: 13px; border-radius: 9px; }
            ha-card.squared-mode .power-control.power-separate { border-radius: 6px !important; }
            ha-card.squared-mode .power-control.power-separate .power-toggle { border-radius: 6px !important; }
            /* Standalone Power is a compact control row, not another dropdown. */
            .power-control.power-separate { border: 0; border-left: 4px solid var(--primary-color, #03a9f4); background: var(--secondary-background-color, #e9edf0); padding: 4px 8px 4px 12px; }
            .power-control.power-separate .power-toggle { background: var(--card-background-color, #fff); border: 1px solid var(--divider-color); }
            .power-control.power-separate .power-toggle[aria-pressed="true"] { background: color-mix(in srgb, var(--primary-color, #03a9f4) 15%, var(--card-background-color, #fff)); }
            .device-header.header-accent { background: color-mix(in srgb, var(--primary-color, #03a9f4) 13%, var(--card-background-color, #fff)); border: 1px solid color-mix(in srgb, var(--primary-color, #03a9f4) 42%, var(--divider-color)); border-left: 4px solid var(--primary-color, #03a9f4); }
            .device-header.header-accent .device-picker { border-color: color-mix(in srgb, var(--primary-color, #03a9f4) 30%, var(--divider-color)); }
            ha-card.squared-mode .device-header.header-accent { border-radius: 6px !important; }
            /* Flat accent styling: remove the raised-looking thick left edge. */
            .device-header.header-accent { border-left-width: 1px; box-shadow: none; }
            .power-control.power-separate { border: 0; border-left: 0; box-shadow: none; background: transparent; padding-left: 12px; }
            ha-card.bubble-mode .power-control.power-separate { background: var(--secondary-background-color, #e9edf0); }
            .power-control.power-separate .power-toggle { box-shadow: none; }




            .device-header-title { display: none; margin: 0 0 8px 2px; font-size: 15px; font-weight: 600; line-height: 20px; overflow-wrap: anywhere; }
            .device-header-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
            .device-header-row > .device-wrapper { display: block; flex: 1 1 auto; min-width: 0; margin: 0; width: auto; }
            .device-header-row > .power-control { flex: 0 0 auto; margin: 0; gap: 0; }
            .device-header-row > .power-control > span { display: none; }
            .device-header-row .power-toggle { min-width: 54px; height: 46px; border-radius: 12px; }
            .device-header-row .device-picker { width: 100%; min-width: 0; }
            .effect-menu { display: none; position: absolute; top: calc(100% + 3px); left: 0; right: 0; z-index: 10002; width: auto; max-height: min(60vh, 440px); overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; padding: 4px 0; box-sizing: border-box; color: var(--primary-text-color); background: var(--card-background-color, #fff); border: 1px solid var(--divider-color); border-radius: 14px; box-shadow: 0 6px 20px rgba(0,0,0,.18); }
            .effect-menu.open { display: block; }
            .effect-option { display: flex; align-items: center; width: 100%; min-height: 48px; box-sizing: border-box; padding: 10px 14px; color: var(--primary-text-color); background: transparent; border: 0; font-family: inherit; font-size: 14px; font-weight: 400; line-height: 20px; text-align: left; cursor: pointer; touch-action: manipulation; outline: none; }
            .effect-option:hover, .effect-option:focus-visible { background: var(--secondary-background-color, rgba(0,0,0,.06)); }
            .effect-option.selected { color: var(--primary-color, #03a9f4); background: var(--secondary-background-color, rgba(3,169,244,.12)); background: color-mix(in srgb, var(--primary-color, #03a9f4) 12%, transparent); font-weight: 500; }
            .effect-option.selected::before { width: 4px; height: 24px; margin-right: 12px; margin-left: -14px; background: var(--primary-color, #03a9f4); border-radius: 2px; content: ""; }
            .effect-option:disabled { cursor: wait; opacity: .55; }
            .status { display: none; padding: 5px 18px 0; color: var(--error-color); font-size: 12px; line-height: 16px; }
            .status.error { display: block; }
            .effect-row.disabled { cursor: not-allowed; opacity: .55; }

          </style>
          <div class="effect-wrapper">
            <div class="device-wrapper">
              <button type="button" class="device-picker" aria-label="Select WLED controller" aria-haspopup="listbox" aria-expanded="false"><ha-icon class="device-custom-icon" icon="mdi:led-strip-variant"></ha-icon><span class="device-label"></span><ha-icon icon="mdi:chevron-down"></ha-icon></button>
              <div class="device-menu" role="listbox" aria-label="WLED controllers"></div>
            </div>
            <div class="effect-control">
            <div class="effect-row" role="combobox" tabindex="0" aria-haspopup="listbox" aria-expanded="false" aria-label="Select WLED effect">
              <div class="icon-circle"><ha-icon></ha-icon></div>
              <div class="effect-name"></div>
              <div class="arrow-circle"><ha-icon icon="mdi:chevron-down"></ha-icon></div>
            </div>
            <div class="effect-menu" role="listbox" aria-label="WLED effects"></div>
            </div>
            <div class="preset-wrapper">
              <button type="button" class="preset-trigger" aria-haspopup="listbox" aria-expanded="false">Preset</button>
              <div class="preset-menu" role="listbox" aria-label="WLED presets"></div>
            </div>
            <div class="palette-wrapper">
              <button type="button" class="palette-trigger" aria-haspopup="listbox" aria-expanded="false">Palette</button>
              <div class="palette-menu" role="listbox" aria-label="Color palettes"></div>
            </div>
            <label class="primary-color-row"><span class="color-icon">🎨</span><span class="color-label">Primary Color</span><input class="primary-color-picker" type="range" min="0" max="359" value="0" aria-label="Primary WLED hue"><span class="hue-marker"></span><span class="color-swatch" title="Selected hue preview"></span></label>
            <div class="power-control"><span>Power</span><button type="button" class="power-toggle" aria-label="Toggle WLED power" aria-pressed="false">Off</button></div>
            <div class="controls">
              <label class="control brightness"><span class="bubble-fill"></span><span class="bubble-icon">☀</span><span class="bubble-label">Brightness</span><input type="range" min="1" max="255" step="1" aria-label="WLED brightness"><output></output></label>
              <label class="control speed"><span class="bubble-fill"></span><span class="bubble-icon">◉</span><span class="bubble-label">Speed</span><input type="range" aria-label="Effect speed"><output></output></label>
              <label class="control intensity"><span class="bubble-fill"></span><span class="bubble-icon">◈</span><span class="bubble-label">Intensity</span><input type="range" aria-label="Effect intensity"><output></output></label>
            </div>
            <div class="status" aria-live="polite"></div>
          </div>`;
        this.appendChild(this._card);
        const header = document.createElement("div");
        header.className = "device-header";
        const headerTitle = document.createElement("div");
        headerTitle.className = "device-header-title";
        const headerRow = document.createElement("div");
        headerRow.className = "device-header-row";
        const wrapper = this._card.querySelector(".effect-wrapper");
        wrapper.prepend(header);
        header.append(headerTitle, headerRow);
        headerRow.append(this._card.querySelector(".device-wrapper"), this._card.querySelector(".power-control"));
        this._deviceWrapper = this._card.querySelector(".device-wrapper");
        this._devicePicker = this._card.querySelector(".device-picker");
        this._deviceLabel = this._card.querySelector(".device-label");
        this._deviceMenu = this._card.querySelector(".device-menu");
        this._devicePicker.addEventListener("click", () => {
          if (this._deviceMenuOpen) this._closeDeviceMenu();
          else {
            this._closeMenu(); this._closePalette(); this._closePreset();
            this._deviceMenuOpen = true;
            this._deviceMenu.classList.add("open");
            this._devicePicker.setAttribute("aria-expanded", "true");
          }
        });
        this._devicePicker.addEventListener("keydown", (event) => {
          if (["ArrowDown", "Enter", " "].includes(event.key) && !this._deviceMenuOpen) {
            event.preventDefault(); this._devicePicker.click();
            this._deviceMenu.querySelector(".device-option.selected")?.focus();
          }
        });
        this._deviceMenu.addEventListener("click", (event) => {
          const option = event.target.closest(".device-option");
          if (!option) return;
          event.stopPropagation();
          const next = option.dataset.entity;
          if (!this._availableEntities().includes(next)) return;
          this._activeEntity = next;
          this._listSignature = undefined;
          this._closeDeviceMenu();
          this._closePalette();
          this._closeMenu();
          this._updateCard();
          this._devicePicker.focus();
        });
        this._deviceMenu.addEventListener("keydown", (event) => {
          const options = [...this._deviceMenu.querySelectorAll(".device-option")];
          const index = options.indexOf(document.activeElement);
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault(); options[(index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length]?.focus();
          } else if (event.key === "Home") { event.preventDefault(); options[0]?.focus(); }
          else if (event.key === "End") { event.preventDefault(); options[options.length - 1]?.focus(); }
          else if (event.key === "Tab") this._closeDeviceMenu();
        });
        this._row = this._card.querySelector(".effect-row");
        this._icon = this._card.querySelector(".icon-circle ha-icon");
        this._name = this._card.querySelector(".effect-name");
        this._menu = this._card.querySelector(".effect-menu");
        this._status = this._card.querySelector(".status");
        this._presetWrapper = this._card.querySelector(".preset-wrapper");
        this._presetTrigger = this._card.querySelector(".preset-trigger");
        this._presetMenu = this._card.querySelector(".preset-menu");
        this._presetTrigger.addEventListener("click", () => {
          if (this._presetOpen) return this._closePreset();
          this._closeMenu(); this._closeDeviceMenu(); this._closePalette();
          this._presetOpen = true;
          this._presetMenu.classList.add("open");
          this._presetTrigger.setAttribute("aria-expanded", "true");
          requestAnimationFrame(() => this._presetMenu.querySelector(".preset-option.selected")?.scrollIntoView({ block: "nearest" }));
        });
        this._presetMenu.addEventListener("click", async event => {
          const option = event.target.closest(".preset-option");
          if (!option || this._presetBusy) return;
          const entity = this._relatedPreset();
          if (!entity || entity !== this._presetEntity || !this._hass.states[entity]?.attributes?.options?.includes(option.dataset.preset)) return;
          const selected = option.dataset.preset;
          this._closePreset();
          this._presetBusy = true;
          try {
            await this._hass.callWS({ type: "call_service", domain: "select", service: "select_option", target: { entity_id: entity }, service_data: { option: selected }, return_response: false });
          } catch (error) {
            this._status.textContent = `Unable to apply preset: ${error?.message || error}`;
            this._status.classList.add("error");
          } finally { this._presetBusy = false; this._updateCard(); }
        });
        this._presetMenu.addEventListener("keydown", event => {
          const options = [...this._presetMenu.querySelectorAll(".preset-option")];
          const index = options.indexOf(document.activeElement);
          if (["ArrowDown", "ArrowUp"].includes(event.key)) { event.preventDefault(); options[(index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length]?.focus(); }
          else if (event.key === "Home") { event.preventDefault(); options[0]?.focus(); }
          else if (event.key === "End") { event.preventDefault(); options[options.length - 1]?.focus(); }
          else if (event.key === "Tab") this._closePreset();
        });
        this._paletteWrapper = this._card.querySelector(".palette-wrapper");
        this._paletteTrigger = this._card.querySelector(".palette-trigger");
        this._paletteMenu = this._card.querySelector(".palette-menu");
        this._paletteTrigger.addEventListener("click", () => {
          if (this._paletteOpen) this._closePalette();
          else {
            this._closeMenu(); this._closeDeviceMenu(); this._closePreset();
            this._paletteOpen = true;
            this._paletteMenu.classList.add("open");
            this._paletteTrigger.setAttribute("aria-expanded", "true");
            requestAnimationFrame(() => this._paletteMenu.querySelector(".palette-option.selected")?.scrollIntoView({ block: "nearest" }));
          }
        });
        this._paletteMenu.addEventListener("click", async (event) => {
          const option = event.target.closest(".palette-option");
          if (!option || this._paletteBusy) return;
          const entity = this._relatedPalette();
          if (!entity || entity !== this._paletteEntity) return;
          const selected = option.dataset.palette;
          this._closePalette();
          this._paletteBusy = true;
          try {
            await this._hass.callWS({ type: "call_service", domain: "select", service: "select_option", target: { entity_id: entity }, service_data: { option: selected }, return_response: false });
          } catch (error) {
            this._status.textContent = `Unable to set palette: ${error?.message || error}`;
            this._status.classList.add("error");
          } finally { this._paletteBusy = false; }
        });
        this._paletteTrigger.addEventListener("keydown", event => {
          if (event.key === "ArrowDown" && !this._paletteOpen) {
            event.preventDefault(); this._paletteTrigger.click();
            this._paletteMenu.querySelector(".palette-option.selected")?.focus();
          }
        });
        this._paletteMenu.addEventListener("keydown", event => {
          const options = [...this._paletteMenu.querySelectorAll(".palette-option")];
          const index = options.indexOf(document.activeElement);
          if (["ArrowDown", "ArrowUp"].includes(event.key)) {
            event.preventDefault(); options[(index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length]?.focus();
          } else if (event.key === "Home") { event.preventDefault(); options[0]?.focus(); }
          else if (event.key === "End") { event.preventDefault(); options[options.length - 1]?.focus(); }
          else if (event.key === "Tab") this._closePalette();
        });
        this._colorRow = this._card.querySelector(".primary-color-row");
        this._colorInput = this._card.querySelector(".primary-color-picker");
        this._colorInput.addEventListener("input", () => {
          this._colorRow.style.setProperty("--hue-position", `${Number(this._colorInput.value) / 359 * 100}%`);
          this._colorRow.style.setProperty("--selected-hue", `hsl(${Number(this._colorInput.value)}, 100%, 50%)`);
        });
        this._colorInput.addEventListener("change", async () => {
          const entity = this._activeEntity;
          if (!this._hass?.states?.[entity]) return;
          const hue = Number(this._colorInput.value);
          if (!Number.isFinite(hue)) return;
          this._colorInput.disabled = true;
          try {
            await this._hass.callWS({ type: "call_service", domain: "light", service: "turn_on", target: { entity_id: entity }, service_data: { hs_color: [hue, 100] }, return_response: false });
          } catch (error) {
            this._status.textContent = `Unable to set color: ${error?.message || error}`;
            this._status.classList.add("error");
          } finally { this._colorInput.disabled = false; }
        });
        this._powerRow = this._card.querySelector(".power-control");
        this._powerButton = this._card.querySelector(".power-toggle");
        this._powerButton.addEventListener("click", async () => {
          const entity = this._activeEntity;
          const state = this._hass?.states?.[entity];
          if (!entity || !state || ["unknown", "unavailable"].includes(state.state)) return;
          const turnOn = state.state !== "on";
          this._powerButton.disabled = true;
          try {
            await this._hass.callWS({ type: "call_service", domain: "light", service: turnOn ? "turn_on" : "turn_off", target: { entity_id: entity }, return_response: false });
          } catch (error) {
            this._status.textContent = `Unable to change power: ${error?.message || error}`;
            this._status.classList.add("error");
          } finally { this._powerButton.disabled = false; }
        });
        this._controls = {};
        const brightnessRow = this._card.querySelector(".control.brightness");
        const brightnessInput = brightnessRow.querySelector("input");
        this._controls.brightness = { row: brightnessRow, input: brightnessInput, output: brightnessRow.querySelector("output") };
        brightnessInput.addEventListener("input", () => {
          brightnessRow.style.setProperty("--fill", `${Number(brightnessInput.value) / 255 * 100}%`);
          this._controls.brightness.output.textContent = `${Math.round(Number(brightnessInput.value) / 255 * 100)}%`;
        });
        brightnessInput.addEventListener("change", async () => {
          const entity = this._activeEntity;
          const value = Number(brightnessInput.value);
          if (!this._hass?.states?.[entity] || !Number.isFinite(value)) return;
          brightnessInput.disabled = true;
          try {
            await this._hass.callWS({ type: "call_service", domain: "light", service: "turn_on", target: { entity_id: entity }, service_data: { brightness: value }, return_response: false });
          } catch (error) {
            this._status.textContent = `Unable to set brightness: ${error?.message || error}`;
            this._status.classList.add("error");
          } finally { brightnessInput.disabled = false; }
        });
        for (const kind of ["speed", "intensity"]) {
          const row = this._card.querySelector(`.control.${kind}`);
          const input = row.querySelector("input");
          const output = row.querySelector("output");
          this._controls[kind] = { row, input, output };
          input.addEventListener("input", () => {
            const min = Number(input.min), max = Number(input.max);
            row.style.setProperty("--fill", `${max > min ? (Number(input.value) - min) / (max - min) * 100 : 0}%`);
            output.textContent = input.value;
          });
          input.addEventListener("change", async () => {
            const entity = this._relatedNumber(kind);
            if (!entity || !this._hass.states[entity]) return;
            input.disabled = true;
            try {
              await this._hass.callWS({ type: "call_service", domain: "number", service: "set_value", target: { entity_id: entity }, service_data: { value: Number(input.value) }, return_response: false });
            } catch (error) {
              this._status.textContent = `Unable to set ${kind}: ${error?.message || error}`;
              this._status.classList.add("error");
            } finally { input.disabled = false; }
          });
        }
        // Move slider rows into the same flex layout as dropdowns, preserving their listeners.
        const layout = this._card.querySelector(".effect-wrapper");
        const sliderContainer = this._card.querySelector(".controls");
        for (const row of [...sliderContainer.children]) layout.insertBefore(row, this._status);
        sliderContainer.remove();
        this._applyControlLayout();
        this._icon.setAttribute("icon", this._config.icon_effect || "mdi:creation");

        this._name.textContent = this._config.name;
        this._row.addEventListener("click", () => { if (!this._row.classList.contains("disabled")) this._toggleMenu(); });
        this._row.addEventListener("keydown", (event) => {
          if (["Enter", " ", "ArrowDown"].includes(event.key)) {
            event.preventDefault();
            if (!this._menuOpen) this._openMenu();
            this._focusSelectedOption();
          }
        });
        this._menu.addEventListener("click", (event) => {
          const option = event.target.closest(".effect-option");
          if (!option || option.disabled) return;
          event.preventDefault();
          event.stopPropagation();
          console.info("WLED Effect Card: option selected", option.dataset.effect);
          this._selectEffect(option.dataset.effect);
        });
        this._menu.addEventListener("keydown", (event) => this._handleMenuKeyboard(event));
        this._updateCard();
      }
  
      _applyControlLayout() {
        if (!this._card || !this._config) return;
        const ids = ["effect", "preset", "palette", "color", "power", "brightness", "speed", "intensity"];
        const nodes = {
          effect: this._card.querySelector(".effect-control"),
          preset: this._card.querySelector(".preset-wrapper"),
          palette: this._card.querySelector(".palette-wrapper"),
          color: this._card.querySelector(".primary-color-row"),
          power: this._card.querySelector(".power-control"),
          brightness: this._card.querySelector(".control.brightness"),
          speed: this._card.querySelector(".control.speed"),
          intensity: this._card.querySelector(".control.intensity")
        };
        const requested = String(this._config.control_order || "").toLowerCase().split(",").map(x => x.trim()).filter(x => ids.includes(x));
        const order = [...new Set([...requested, ...ids])];
        for (const id of ids) if (nodes[id]) nodes[id].style.order = String(order.indexOf(id) + 1);
        // Effect is optional, but visible by default for existing configurations.
        if (nodes.effect) nodes.effect.style.display = this._config.show_effect === false ? "none" : "";
        if (this._config.show_effect === false) this._closeMenu();
        const header = this._card.querySelector(".device-header");
        const wrapper = this._card.querySelector(".effect-wrapper");
        const power = nodes.power;
        const placement = this._config.power_placement === "separate" ? "separate" : "header";
        if (placement === "separate") {
          wrapper.append(power);
          power.classList.add("power-separate");
        } else {
          header.querySelector(".device-header-row").append(power);
          power.classList.remove("power-separate");
        }
        header.style.order = "0";
        const label = (id, fallback) => {
          const custom = this._config[`label_${id}`];
          return typeof custom === "string" && custom.trim() ? custom.trim() : fallback;
        };
        this._labelFor = label;
        const iconValue = (key, fallback) => Object.prototype.hasOwnProperty.call(this._config, key)
          ? String(this._config[key] ?? "").trim() : fallback;
        const deviceIcon = this._card.querySelector(".device-custom-icon");
        const deviceChoice = iconValue("icon", "mdi:led-strip-variant");
        if (deviceIcon) {
          deviceIcon.style.display = deviceChoice ? "" : "none";
          if (deviceChoice) deviceIcon.setAttribute("icon", deviceChoice);
        }
        const defaults = { effect: "mdi:creation", color: "mdi:palette", brightness: "mdi:white-balance-sunny", speed: "mdi:speedometer", intensity: "mdi:contrast" };
        for (const id of Object.keys(defaults)) {
          const choice = iconValue(`icon_${id}`, defaults[id]);
          const host = this._card.querySelector(id === "effect" ? ".icon-circle ha-icon" : id === "color" ? ".color-icon" : `.control.${id} .bubble-icon`);
          if (!host) continue;
          if (id === "effect") {
            host.parentElement.style.display = choice ? "" : "none";
            if (choice) host.setAttribute("icon", choice);
          } else if (id === "color") {
            host.classList.toggle("icon-cleared", !choice);
            host.replaceChildren();
            if (choice) { const icon = document.createElement("ha-icon"); icon.setAttribute("icon", choice); host.append(icon); }
          } else {
            const row = this._card.querySelector(`.control.${id}`);
            row.classList.toggle("icon-cleared", !choice);
            row.classList.toggle("custom-icon", Boolean(choice) && Object.prototype.hasOwnProperty.call(this._config, `icon_${id}`));
            host.replaceChildren();
            if (choice) { const icon = document.createElement("ha-icon"); icon.setAttribute("icon", choice); host.append(icon); }
          }
        }
        for (const id of ["preset", "power"]) {
          const host = this._card.querySelector(id === "power" ? ".power-control > span" : `.${id}-trigger`);
          const old = host.querySelector(".custom-control-icon"); old?.remove();
          if (this._config[`icon_${id}`]) {
            const icon = document.createElement("ha-icon"); icon.className = "custom-control-icon";
            icon.setAttribute("icon", this._config[`icon_${id}`]);
            icon.style.cssText = "--mdc-icon-size:20px;vertical-align:middle;margin-right:8px";
            host.prepend(icon);
          }
        }

        this._card.querySelector(".power-control > span").textContent = label("power", "Power");
        if (this._config.icon_power) { const icon = document.createElement("ha-icon"); icon.className="custom-control-icon"; icon.setAttribute("icon", this._config.icon_power); icon.style.cssText="--mdc-icon-size:20px;vertical-align:middle;margin-right:8px"; this._card.querySelector(".power-control > span").prepend(icon); }
        this._card.querySelector(".color-label").textContent = label("color", "Primary Color");
        for (const id of ["brightness", "speed", "intensity"]) {
          this._card.querySelector(`.control.${id} .bubble-label`).textContent = label(id, id[0].toUpperCase() + id.slice(1));
        }
      }
      _updateCard() {
        if (!this._hass || !this._config || !this._row) return;
        const available = this._availableEntities();
        if (!available.includes(this._activeEntity)) this._activeEntity = available[0];
        // The device selector is the primary header control, even for one device.
        const showPicker = this._config.device_selector_mode === "show" ||
          (this._config.device_selector_mode !== "hide" && available.length > 1);
        this._deviceWrapper.style.display = showPicker ? "block" : "none";
        this._devicePicker?.setAttribute("tabindex", showPicker ? "0" : "-1");
        if (!showPicker) this._closeDeviceMenu();
        const signatureDevices = JSON.stringify(available.map(id => [id, this._hass.states[id]?.attributes?.friendly_name || id]));
        if (this._deviceSignature !== signatureDevices) {
          this._deviceMenu.replaceChildren();
          for (const id of available) {
            const option = document.createElement("button");
            option.type = "button";
            option.className = "device-option";
            option.dataset.entity = id;
            option.setAttribute("role", "option");
            option.textContent = this._hass.states[id]?.attributes?.friendly_name || id;
            this._deviceMenu.appendChild(option);
          }
          this._deviceSignature = signatureDevices;
        }
        this._deviceLabel.textContent = this._hass.states[this._activeEntity]?.attributes?.friendly_name || this._activeEntity || "Select WLED";
        for (const option of this._deviceMenu.querySelectorAll(".device-option")) {
          const selected = option.dataset.entity === this._activeEntity;
          option.classList.toggle("selected", selected);
          option.setAttribute("aria-selected", String(selected));
        }
        const presetEntity = this._config.show_preset === true ? this._relatedPreset() : null;
        const presetState = presetEntity && this._hass.states[presetEntity];
        const presetOptions = Array.isArray(presetState?.attributes?.options) ? presetState.attributes.options : [];
        const presetValid = presetOptions.length > 0 && presetState.state !== "unavailable";
        this._presetWrapper.style.display = presetValid ? "block" : "none";
        if (!presetValid || this._presetEntity !== presetEntity) this._closePreset();
        const presetSignature = JSON.stringify([presetEntity, presetOptions]);
        if (presetValid && this._presetSignature !== presetSignature) {
          this._presetMenu.replaceChildren();
          for (const name of presetOptions) {
            const option = document.createElement("button");
            option.type = "button"; option.className = "preset-option";
            option.dataset.preset = name; option.textContent = name;
            option.setAttribute("role", "option");
            this._presetMenu.appendChild(option);
          }
          this._presetSignature = presetSignature;
        }
        this._presetEntity = presetEntity;
        if (presetValid) {
          const selected = presetOptions.includes(presetState.state) ? presetState.state : null;
          this._presetTrigger.textContent = selected ? `${this._labelFor("preset", "Preset")}: ${selected}` : this._labelFor("preset", "Preset");
          if (this._config.icon_preset) { const icon = document.createElement("ha-icon"); icon.className="custom-control-icon"; icon.setAttribute("icon", this._config.icon_preset); icon.style.cssText="--mdc-icon-size:20px;vertical-align:middle;margin-right:8px"; this._presetTrigger.prepend(icon); }
          for (const option of this._presetMenu.querySelectorAll(".preset-option")) {
            const active = selected !== null && option.dataset.preset === selected;
            option.classList.toggle("selected", active);
            option.setAttribute("aria-selected", String(active));
          }
        }
        const paletteEntity = this._config.show_palette === true ? this._relatedPalette() : null;
        const paletteState = paletteEntity && this._hass.states[paletteEntity];
        const paletteOptions = Array.isArray(paletteState?.attributes?.options) ? paletteState.attributes.options : [];
        const paletteValid = paletteOptions.length > 0 && !["unavailable", "unknown"].includes(paletteState.state);
        this._paletteWrapper.style.display = paletteValid ? "block" : "none";
        if (!paletteValid || this._paletteEntity !== paletteEntity) this._closePalette();
        const paletteSignature = JSON.stringify([paletteEntity, paletteOptions]);
        if (paletteValid && this._paletteSignature !== paletteSignature) {
          this._paletteMenu.replaceChildren();
          for (const name of paletteOptions) {
            const option = document.createElement("button");
            option.type = "button"; option.className = "palette-option";
            option.dataset.palette = name;
            const colors = this._palettePreview(name);
            if (colors) option.appendChild(this._swatch(colors));
            else { const placeholder = document.createElement("span"); placeholder.className = "palette-placeholder"; placeholder.setAttribute("aria-hidden", "true"); option.appendChild(placeholder); }
            const label = document.createElement("span"); label.className = "palette-option-label"; label.textContent = name;
            option.appendChild(label);
            option.setAttribute("role", "option");
            this._paletteMenu.appendChild(option);
          }
          this._paletteSignature = paletteSignature;
        }
        this._paletteEntity = paletteEntity;
        if (paletteValid) {
          this._paletteTrigger.replaceChildren();
          if (this._config.icon_palette) {
            const icon = document.createElement("ha-icon");
            icon.className = "custom-control-icon";
            icon.setAttribute("icon", this._config.icon_palette);
            icon.style.cssText = "--mdc-icon-size:20px;flex-shrink:0";
            this._paletteTrigger.appendChild(icon);
          }
          const currentColors = this._palettePreview(paletteState.state);
          if (currentColors) this._paletteTrigger.appendChild(this._swatch(currentColors));
          const label = document.createElement("span");
          label.className = "palette-option-label";
          label.textContent = `${this._labelFor("palette", "Palette")}: ${paletteState.state}`;
          this._paletteTrigger.appendChild(label);
          this._paletteTrigger.title = this._paletteTrigger.textContent;
          for (const option of this._paletteMenu.querySelectorAll(".palette-option")) {
            const selected = option.dataset.palette === paletteState.state;
            option.classList.toggle("selected", selected);
            option.setAttribute("aria-selected", String(selected));
          }
        }
        const lightState = this._hass.states[this._activeEntity];
        const availableLight = lightState && !["unavailable", "unknown"].includes(lightState.state);
        this._powerRow.style.display = this._config.show_power === true && availableLight ? "flex" : "none";
        const header = this._card.querySelector(".device-header");
        const headerStyle = ["off", "outline", "shaded", "accent"].includes(this._config.header_style) ? this._config.header_style : "shaded";
        header.classList.toggle("header-off", headerStyle === "off");
        header.classList.toggle("header-outline", headerStyle === "outline");
        header.classList.toggle("header-accent", headerStyle === "accent");
        header.classList.toggle("header-plain", headerStyle === "off");
        const hasTitle = Boolean((this._config.header_title || "").trim());
        const hasHeaderPower = this._config.power_placement !== "separate" && this._powerRow.style.display !== "none";
        header.classList.toggle("header-empty", !hasTitle && !showPicker && !hasHeaderPower);

        if (availableLight) {
          const isOn = lightState.state === "on";
          this._powerButton.textContent = isOn ? "On" : "Off";
          this._powerButton.setAttribute("aria-pressed", String(isOn));
        }
        const modes = lightState?.attributes?.supported_color_modes;
        const colorSupported = Array.isArray(modes) && modes.some(mode => ["hs", "rgb", "rgbw", "rgbww", "xy"].includes(mode));
        this._colorRow.style.display = this._config.show_primary_color === true && availableLight && colorSupported ? "flex" : "none";
        const hs = lightState?.attributes?.hs_color;
        if (Array.isArray(hs) && Number.isFinite(Number(hs[0])) && document.activeElement !== this._colorInput) {
          this._colorInput.value = String(Math.max(0, Math.min(359, Math.round(Number(hs[0])))));
        }
        this._colorRow.style.setProperty("--hue-position", `${Number(this._colorInput.value) / 359 * 100}%`);
          this._colorRow.style.setProperty("--selected-hue", `hsl(${Number(this._colorInput.value)}, 100%, 50%)`);
        this._card.classList.toggle("bubble-mode", (this._config.slider_fill || (this._config.slider_style === "bubble" ? "filled" : "standard")) === "filled");
        this._card.classList.toggle("squared-mode", this._config.slider_shape === "squared");
        const bright = this._controls.brightness;
        const level = Number(lightState?.attributes?.brightness);
        const brightnessValid = this._config.show_brightness === true && availableLight && (Number.isFinite(level) || lightState.state === "off");
        bright.row.style.display = brightnessValid ? "grid" : "none";
        if (brightnessValid) {
          const displayValue = Number.isFinite(level) && level > 0 ? level : 1;
          if (document.activeElement !== bright.input) bright.input.value = String(displayValue);
          bright.output.textContent = `${Math.round(displayValue * 100 / 255)}%`;
          bright.row.style.setProperty("--fill", `${displayValue / 255 * 100}%`);
          bright.row.style.setProperty("--fill-color", "#f2bd44");
        }
        for (const kind of ["speed", "intensity"]) {
          const control = this._controls[kind];
          const enabled = this._config[`show_${kind}`] === true;
          const entity = enabled ? this._relatedNumber(kind) : null;
          const state = entity && this._hass.states[entity];
          const value = Number(state?.state);
          const valid = state && Number.isFinite(value) && state.state !== "unavailable";
          control.row.style.display = valid ? "grid" : "none";
          if (valid) {
            control.input.min = Number(state.attributes.min ?? 0);
            control.input.max = Number(state.attributes.max ?? 255);
            control.input.step = Number(state.attributes.step ?? 1);
            if (document.activeElement !== control.input) control.input.value = String(value);
            control.output.textContent = String(value);
            const min = Number(control.input.min), max = Number(control.input.max);
            control.row.style.setProperty("--fill", `${max > min ? Math.max(0, Math.min(100, (value - min) / (max - min) * 100)) : 0}%`);
            control.row.style.setProperty("--fill-color", "#4aaef7");
          }
        }
        const stateObj = this._hass.states[this._activeEntity];
        if (!stateObj) return this._setUnavailable(`Entity not found: ${this._activeEntity}`);
        if (["unavailable", "unknown"].includes(stateObj.state)) return this._setUnavailable("WLED is unavailable");
        const effects = Array.isArray(stateObj.attributes.effect_list) ? stateObj.attributes.effect_list : [];
        const currentEffect = stateObj.attributes.effect || "";
        if (!effects.length) return this._setUnavailable("This entity does not provide an effect list");
        const signature = JSON.stringify(effects);
        if (signature !== this._listSignature) { this._renderOptions(effects); this._listSignature = signature; }
        this._currentEffect = currentEffect;
        this._name.textContent = currentEffect
          ? `${this._labelFor("effect", this._config.name)}: ${currentEffect}` : this._labelFor("effect", this._config.name);
        this._name.title = this._name.textContent;
        this._updateSelectedOption();
        this._row.classList.remove("disabled");
        this._row.setAttribute("tabindex", "0");
        this._row.setAttribute("aria-disabled", "false");
        this._status.textContent = "";
        this._status.classList.remove("error");
      }
  
      _closePreset() {
        this._presetOpen = false;
        this._presetMenu?.classList.remove("open");
        this._presetTrigger?.setAttribute("aria-expanded", "false");
      }
      _closePalette() {
        this._paletteOpen = false;
        this._paletteMenu?.classList.remove("open");
        this._paletteTrigger?.setAttribute("aria-expanded", "false");
      }
  
      _closeDeviceMenu() {
        this._deviceMenuOpen = false;
        this._deviceMenu?.classList.remove("open");
        this._devicePicker?.setAttribute("aria-expanded", "false");
      }
  
      _renderOptions(effects) {
        this._menu.replaceChildren();
        for (const effect of effects) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "effect-option";
          button.textContent = effect;
          button.dataset.effect = effect;
          button.setAttribute("role", "option");
          this._menu.appendChild(button);
        }
      }
  
      _updateSelectedOption() {
        for (const option of this._menu.querySelectorAll(".effect-option")) {
          const selected = option.dataset.effect === this._currentEffect;
          option.classList.toggle("selected", selected);
          option.setAttribute("aria-selected", String(selected));
        }
      }
  
      _toggleMenu() { this._menuOpen ? this._closeMenu() : this._openMenu(); }
      _openMenu() {
        this._closeDeviceMenu(); this._closePalette(); this._closePreset();
        if (!this._menu || this._row.classList.contains("disabled")) return;
        this._menuOpen = true;
        this._menu.classList.add("open");
        this._row.classList.add("open");
        this._row.setAttribute("aria-expanded", "true");
        requestAnimationFrame(() => this._menu.querySelector(".effect-option.selected")?.scrollIntoView({ block: "nearest" }));
      }
      _closeMenu() {
        if (!this._menu || !this._row) return;
        this._menuOpen = false;
        this._menu.classList.remove("open");
        this._row.classList.remove("open");
        this._row.setAttribute("aria-expanded", "false");
      }
      _focusSelectedOption() {
        requestAnimationFrame(() => (this._menu.querySelector(".effect-option.selected") || this._menu.querySelector(".effect-option"))?.focus());
      }
      _handleMenuKeyboard(event) {
        const options = Array.from(this._menu.querySelectorAll(".effect-option:not(:disabled)"));
        const currentIndex = options.indexOf(document.activeElement);
        if (event.key === "ArrowDown") { event.preventDefault(); options[currentIndex < options.length - 1 ? currentIndex + 1 : 0]?.focus(); }
        if (event.key === "ArrowUp") { event.preventDefault(); options[currentIndex > 0 ? currentIndex - 1 : options.length - 1]?.focus(); }
        if (event.key === "Home") { event.preventDefault(); options[0]?.focus(); }
        if (event.key === "End") { event.preventDefault(); options[options.length - 1]?.focus(); }
        if (event.key === "Escape") { event.preventDefault(); this._closeMenu(); this._row.focus(); }
        if (event.key === "Tab") this._closeMenu();
      }
  
      async _selectEffect(effect) {
        if (!this._hass || !effect) return;
        const options = this._menu.querySelectorAll(".effect-option");
        for (const option of options) option.disabled = true;
        try {
          console.info("WLED Effect Card: requesting effect", {
            entity: this._activeEntity,
            effect
          });
          await this._hass.callWS({
            type: "call_service",
            domain: "light",
            service: "turn_on",
            target: { entity_id: this._activeEntity },
            service_data: { effect },
            return_response: false
          });
          this._currentEffect = effect;
          this._updateSelectedOption();
          this._closeMenu();
          this._row.focus();
        } catch (error) {
          console.error("WLED Effect Card:", error);
          this._status.textContent = `Unable to apply ${effect}: ${error?.message || error}`;
          this._status.classList.add("error");
        } finally {
          for (const option of options) option.disabled = false;
        }
      }
  
      _setUnavailable(message) {
        this._closeMenu();
        this._menu.replaceChildren();
        this._name.textContent = `${this._labelFor("effect", this._config.name)}: Unavailable`;
        this._row.classList.add("disabled");
        this._row.setAttribute("tabindex", "-1");
        this._row.setAttribute("aria-disabled", "true");
        this._status.textContent = message;
        this._status.classList.add("error");
        this._listSignature = undefined;
      }
  
      getCardSize() { return this._availableEntities().length > 1 ? 3 : 1; }
      getGridOptions() { return { columns: 12, rows: "auto", min_columns: 3 }; }
      static getConfigElement() {
        return document.createElement("wled-effect-card-editor");
      }
      static getConfigForm() {
        return {
          schema: [
            { type: "expandable", name: "", title: "WLED light entities and card", flatten: true, schema: [
              { name: "entities", selector: { entity: { multiple: true, filter: { domain: "light" } } } },
              { name: "icon", selector: { icon: {} } },
              { name: "show_current_effect", default: true, selector: { boolean: {} } }
            ] },
            { type: "expandable", name: "", title: "Available controls", flatten: true, schema: [
              { name: "show_preset", default: false, selector: { boolean: {} } },
              { name: "show_palette", default: false, selector: { boolean: {} } },
              { name: "show_speed", default: false, selector: { boolean: {} } },
              { name: "show_intensity", default: false, selector: { boolean: {} } },
              { name: "show_power", default: false, selector: { boolean: {} } },
              { name: "show_brightness", default: false, selector: { boolean: {} } },
              { name: "show_primary_color", default: false, selector: { boolean: {} } }
            ] },
            { type: "expandable", name: "", title: "Appearance", flatten: true, schema: [
              { name: "slider_fill", selector: { select: { options: [{ value: "standard", label: "Standard" }, { value: "filled", label: "Filled" }], mode: "dropdown" } } },
              { name: "slider_shape", default: "rounded", selector: { select: { options: [{ value: "rounded", label: "Rounded" }, { value: "squared", label: "Squared" }], mode: "dropdown" } } }
            ] },
            { type: "expandable", name: "", title: "Control labels", flatten: true, schema: [
              { type: "constant", name: "", value: "Leave blank to use the default label or icon." },
              { name: "label_effect", selector: { text: {} } },
              { name: "icon_effect", selector: { icon: {} } },
              { name: "label_preset", selector: { text: {} } },
              { name: "icon_preset", selector: { icon: {} } },
              { name: "label_palette", selector: { text: {} } },
              { name: "icon_palette", selector: { icon: {} } },
              { name: "label_color", selector: { text: {} } },
              { name: "icon_color", selector: { icon: {} } },
              { name: "label_power", selector: { text: {} } },
              { name: "icon_power", selector: { icon: {} } },
              { name: "label_brightness", selector: { text: {} } },
              { name: "icon_brightness", selector: { icon: {} } },
              { name: "label_speed", selector: { text: {} } },
              { name: "icon_speed", selector: { icon: {} } },
              { name: "label_intensity", selector: { text: {} } },
              { name: "icon_intensity", selector: { icon: {} } }
            ] },
            { type: "expandable", name: "", title: "Control arrangement", flatten: true, schema: [
              { name: "control_order", selector: { text: {} } }
            ] }
          ],
          computeHelper: (field) => field.name === "control_order"
            ? "Enter comma-separated control IDs, for example: power,preset,effect,palette,color,brightness,speed,intensity."
            : field.name === "entities" ? "Select the WLED lights available in the card. Existing single-entity cards still work." : undefined,
          computeLabel: (field) => ({
            entity: "WLED light entity",
            name: "Name",
            icon: "Device selector icon",
            show_current_effect: "Show current effect name",
            entities: "WLED lights available in device selector",
            show_speed: "Show effect speed slider",
            show_intensity: "Show effect intensity slider",
            show_palette: "Show color palette selector",
            show_preset: "Show preset selector",
            show_power: "Show power control",
            show_brightness: "Show brightness slider",
            show_primary_color: "Show primary hue slider",
            control_order: "Control order (comma-separated: effect,preset,palette,color,power,brightness,speed,intensity)",
            label_effect: "Effect label (optional)",
            icon_effect: "Effect icon (optional)",
            label_preset: "Preset label (optional)",
            icon_preset: "Preset icon (optional)",
            label_palette: "Palette label (optional)",
            icon_palette: "Palette icon (optional)",
            label_color: "Color label (optional)",
            icon_color: "Color icon (optional)",
            label_power: "Power label (optional)",
            icon_power: "Power icon (optional)",
            label_brightness: "Brightness label (optional)",
            icon_brightness: "Brightness icon (optional)",
            label_speed: "Speed label (optional)",
            icon_speed: "Speed icon (optional)",
            label_intensity: "Intensity label (optional)",
            icon_intensity: "Intensity icon (optional)",
            slider_fill: "Slider appearance: Standard / Filled",
            slider_shape: "Corners: Rounded / Squared",
            slider_style: "Slider appearance"
          }[field.name])
        };
      }
  
      static getStubConfig(hass, entities, entitiesFallback) {
        const candidates = [...(entities || []), ...(entitiesFallback || [])];
        const wledLight = candidates.find((id) =>
          id.startsWith("light.") &&
          Array.isArray(hass?.states?.[id]?.attributes?.effect_list)
        );
        const anyLight = candidates.find((id) => id.startsWith("light."));
        return {
          entity: wledLight || anyLight || "light.wled_segment_1",
          name: "Effect",
          icon: "mdi:creation"
        };
      }
    }
  
    class WledEffectCardDevEditor extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: "open" });
        this._order = [];
      }
      set hass(hass) {
        this._hass = hass;
        for (const form of this.shadowRoot.querySelectorAll("ha-form")) form.hass = hass;
      }
      setConfig(config) {
        const incoming = JSON.stringify(config || {});
        if (incoming === this._lastIncoming) return;
        this._lastIncoming = incoming;
        this._config = { ...config };
        this._order = this._parseOrder();
        this._render();
      }
      _parseOrder() {
        const ids = ["effect","preset","palette","color","power","brightness","speed","intensity"];
        const requested = String(this._config?.control_order || "").split(",").map(x => x.trim().toLowerCase());
        return [...new Set([...requested.filter(x => ids.includes(x)), ...ids])];
      }
      _commitForm(form, value) {
        // HA form events can contain a complete (and stale) config snapshot.
        // Only commit fields owned by this particular form.
        const keys = new Set(form.schema.map(field => field.name));
        const patch = {};
        for (const key of keys) {
          if (Object.prototype.hasOwnProperty.call(value || {}, key)) patch[key] = value[key];
        }
        this._commit(patch);
      }
      _commit(patch) {
        this._config = { ...this._config, ...patch };
        this._lastIncoming = JSON.stringify(this._config);
        // Keep every form's source data synchronized with the latest checkbox state.
        for (const form of this.shadowRoot.querySelectorAll("ha-form")) form.data = this._config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: { ...this._config } }, bubbles: true, composed: true }));
      }
      _render() {
        const root = this.shadowRoot;
        root.replaceChildren();
        const style = document.createElement("style");
        style.textContent = `:host{display:block;color:var(--primary-text-color)}details{border:1px solid var(--divider-color);border-radius:12px;margin:0 0 12px;overflow:hidden}summary{padding:14px;cursor:pointer;font-weight:600} .body{padding:6px 12px 12px} .hint{font-size:12px;color:var(--secondary-text-color);margin:0 0 10px}.item{border-top:1px solid var(--divider-color);padding:8px 0}.top{display:flex;align-items:center;gap:8px;min-height:38px}.title{flex:1;font-weight:500}.buttons{display:flex;gap:3px}button{border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);border-radius:8px;padding:6px 9px;cursor:pointer}button:disabled{opacity:.35}button:focus-visible,input:focus-visible{outline:2px solid var(--primary-color)}input[type=checkbox]{width:19px;height:19px;accent-color:var(--primary-color)}.edit{margin:6px 0 4px 26px}.edit ha-form{display:block} .edit summary{padding:4px 0;font-size:12px;font-weight:400}`;
        root.append(style);
        const main = document.createElement("details"); main.open = true;
        const mainSummary = document.createElement("summary"); mainSummary.textContent = "WLED light entities and card"; main.append(mainSummary);
        const mainBody = document.createElement("div"); mainBody.className="body";
        const form = document.createElement("ha-form");
        form.hass = this._hass;
        form.schema = [
          {name:"entities",selector:{entity:{multiple:true,filter:{domain:"light"}}}},
          {name:"icon",selector:{icon:{}}},
          {name:"header_title",selector:{text:{}}},
          {name:"device_selector_mode",selector:{select:{options:[{value:"auto",label:"Automatic (hide for one device)"},{value:"show",label:"Always show"},{value:"hide",label:"Always hide"}],mode:"dropdown"}}}
        ];
        form.computeLabel = (field) => ({entities:"WLED light entities",icon:"Device selector icon",header_title:"Header title (optional)",device_selector_mode:"Device selector visibility"})[field.name];
        form.data = this._config;
        form.addEventListener("value-changed", ev => { ev.stopPropagation(); this._commitForm(form, ev.detail.value); });
        mainBody.append(form); main.append(mainBody); root.append(main);
        const appearance = document.createElement("details");
        const aSummary = document.createElement("summary"); aSummary.textContent="Appearance"; appearance.append(aSummary);
        const aBody = document.createElement("div"); aBody.className="body";
        const aForm = document.createElement("ha-form"); aForm.hass=this._hass;
        aForm.schema = [
          {name:"slider_fill",selector:{select:{options:[{value:"standard",label:"Standard"},{value:"filled",label:"Filled"}],mode:"dropdown"}}},
          {name:"slider_shape",default:"rounded",selector:{select:{options:[{value:"rounded",label:"Rounded"},{value:"squared",label:"Squared"}],mode:"dropdown"}}},
          {name:"header_style",selector:{select:{options:[{value:"shaded",label:"Style 1 - Shaded"},{value:"outline",label:"Style 2 - Outlined"},{value:"accent",label:"Style 3 - Accent"},{value:"off",label:"Off - No header box"}],mode:"dropdown"}}},
          {name:"power_placement",selector:{select:{options:[{value:"header",label:"In header"},{value:"separate",label:"Separate row"}],mode:"dropdown"}}}
        ];
        aForm.computeLabel = f => ({slider_fill:"Slider appearance",slider_shape:"Corners",header_style:"Header appearance",power_placement:"Power button placement"})[f.name];
        aForm.data=this._config;
        aForm.addEventListener("value-changed",ev=>{ev.stopPropagation();this._commitForm(aForm,ev.detail.value);});
        aBody.append(aForm);appearance.append(aBody);root.append(appearance);
        const controls=document.createElement("details");controls.open=true;
        const cSummary=document.createElement("summary");cSummary.textContent="Controls and arrangement";controls.append(cSummary);
        const body=document.createElement("div");body.className="body";
        const hint=document.createElement("p");hint.className="hint";hint.textContent="Enable, rename, choose an icon, or move each control. Blank labels and icons use defaults.";body.append(hint);
        const names={effect:"Effect",preset:"Preset",palette:"Palette",color:"Primary Color",power:"Power",brightness:"Brightness",speed:"Speed",intensity:"Intensity"};
        const flags={effect:"show_effect",preset:"show_preset",palette:"show_palette",color:"show_primary_color",power:"show_power",brightness:"show_brightness",speed:"show_speed",intensity:"show_intensity"};
        this._order.forEach((id,index)=>{
          const item=document.createElement("div");item.className="item";
          const top=document.createElement("div");top.className="top";
          const checkbox=document.createElement("input");checkbox.type="checkbox";
          checkbox.setAttribute("aria-label",`Show ${names[id]}`);
          checkbox.checked = flags[id] === "show_effect" ? this._config.show_effect !== false : this._config[flags[id]] === true;
          checkbox.addEventListener("change",()=>this._commit({[flags[id]]:checkbox.checked}));
          top.append(checkbox);
          const title=document.createElement("span");title.className="title";title.textContent=names[id];top.append(title);
          const buttons=document.createElement("span");buttons.className="buttons";
          for(const [direction,symbol] of [[-1,"↑"],[1,"↓"]]){
            const btn=document.createElement("button");btn.type="button";btn.textContent=symbol;btn.title=`Move ${names[id]} ${direction<0?"up":"down"}`;btn.setAttribute("aria-label",btn.title);
            btn.disabled=index+direction<0||index+direction>=this._order.length;
            btn.addEventListener("click",()=>{
              const next=[...this._order];[next[index],next[index+direction]]=[next[index+direction],next[index]];
              this._order=next;this._commit({control_order:next.join(",")});this._render();
            });buttons.append(btn);
          }
          top.append(buttons);item.append(top);
          const edit=document.createElement("details");edit.className="edit";
          const es=document.createElement("summary");es.textContent="Label and icon";edit.append(es);
          const eForm=document.createElement("ha-form");eForm.hass=this._hass;
          eForm.schema=[{name:`label_${id}`,selector:{text:{}}},{name:`icon_${id}`,selector:{icon:{}}}];
          eForm.computeLabel=f=>f.name.startsWith("label_")?"Custom label":"Custom icon";
          const iconDefaults = { effect:"mdi:creation", color:"mdi:palette", brightness:"mdi:white-balance-sunny", speed:"mdi:speedometer", intensity:"mdi:contrast" };
          eForm.data = id in iconDefaults && !Object.prototype.hasOwnProperty.call(this._config, `icon_${id}`)
            ? { ...this._config, [`icon_${id}`]: iconDefaults[id] } : this._config;
          eForm.addEventListener("value-changed",ev=>{ev.stopPropagation();this._commitForm(eForm,ev.detail.value);});
          edit.append(eForm);item.append(edit);body.append(item);
        });
        controls.append(body);root.append(controls);
      }
    }
    if (!customElements.get("wled-effect-card-editor")) customElements.define("wled-effect-card-editor", WledEffectCardDevEditor);

    if (!customElements.get("wled-effect-card")) customElements.define("wled-effect-card", WledEffectCard);
    window.customCards = window.customCards || [];
    if (!window.customCards.some((card) => card.type === "wled-effect-card")) {
      window.customCards.push({
        type: "wled-effect-card",
        name: "WLED Effect Card",
        description: "Select effects exposed by a WLED light entity.",
        preview: true,
        documentationURL: "https://github.com/StodgyWaif/wled-effect-card",
        getEntitySuggestion: (hass, entityId) => {
          if (!entityId.startsWith("light.")) return null;
          if (!Array.isArray(hass.states[entityId]?.attributes?.effect_list)) return null;
          return { config: { type: "custom:wled-effect-card", entity: entityId, name: "Effect", icon: "mdi:creation" } };
        }
      });
    }
