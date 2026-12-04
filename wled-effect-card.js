const WLED_EFFECT_CARD_VERSION = "1.2.0";

console.info(
  `%c WLED-EFFECT-CARD %c ${WLED_EFFECT_CARD_VERSION} `,
  "color: white; background: #03a9f4; font-weight: 700;",
  "color: #03a9f4; background: white; font-weight: 700;"
);

class WledEffectCard extends HTMLElement {
  setConfig(config) {
    if (!config.entity) throw new Error("You must define a WLED light entity");
    if (!config.entity.startsWith("light.")) throw new Error("The entity must be a light entity");
    this._config = { name: "Effect", icon: "mdi:creation", ...config };
    this._buildCard();
  }

  set hass(hass) {
    this._hass = hass;
    this._updateCard();
  }

  connectedCallback() {
    this._outsideClickHandler = (event) => {
      if (this._menuOpen && !this.contains(event.target)) this._closeMenu();
    };
    this._escapeHandler = (event) => {
      if (event.key === "Escape" && this._menuOpen) {
        this._closeMenu();
        this._row?.focus();
      }
    };
    document.addEventListener("pointerdown", this._outsideClickHandler);
    document.addEventListener("keydown", this._escapeHandler);
  }

  disconnectedCallback() {
    document.removeEventListener("pointerdown", this._outsideClickHandler);
    document.removeEventListener("keydown", this._escapeHandler);
  }

  _buildCard() {
    if (this._card) return;
    this._card = document.createElement("ha-card");
    this._card.innerHTML = `
      <style>
        ha-card { position: relative; z-index: auto; overflow: visible; background: transparent; border: none; box-shadow: none; }
        .effect-wrapper { position: relative; width: 100%; }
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
        .effect-menu { position: absolute; z-index: 9999; top: calc(100% - 8px); right: 0; display: none; width: min(320px, calc(100vw - 32px)); max-height: min(75vh, 760px); box-sizing: border-box; padding: 10px 0; overflow-x: hidden; overflow-y: auto; color: var(--primary-text-color); background: var(--card-background-color, #ffffff); border: 1px solid var(--divider-color, rgba(0,0,0,.12)); border-radius: 28px; box-shadow: 0 5px 5px -3px rgba(0,0,0,.2), 0 8px 10px 1px rgba(0,0,0,.14), 0 3px 14px 2px rgba(0,0,0,.12); overscroll-behavior: contain; scrollbar-width: thin; }
        .effect-menu.open { display: block; }
        .effect-option { display: flex; align-items: center; width: 100%; min-height: 48px; box-sizing: border-box; padding: 10px 22px; color: var(--primary-text-color); background: transparent; border: 0; font-family: inherit; font-size: 14px; font-weight: 400; line-height: 20px; text-align: left; white-space: normal; overflow-wrap: anywhere; cursor: pointer; outline: none; }
        .effect-option:hover, .effect-option:focus-visible { background: var(--secondary-background-color, rgba(0,0,0,.06)); }
        .effect-option.selected { color: var(--primary-color, #03a9f4); background: var(--secondary-background-color, rgba(3,169,244,.12)); background: color-mix(in srgb, var(--primary-color, #03a9f4) 12%, transparent); font-weight: 500; }
        .effect-option.selected::before { width: 4px; height: 24px; margin-right: 12px; margin-left: -14px; background: var(--primary-color, #03a9f4); border-radius: 2px; content: ""; }
        .effect-option:disabled { cursor: wait; opacity: .55; }
        .status { display: none; padding: 5px 18px 0; color: var(--error-color); font-size: 12px; line-height: 16px; }
        .status.error { display: block; }
        .effect-row.disabled { cursor: not-allowed; opacity: .55; }
        @media (max-width: 500px) { .effect-menu { right: 0; width: min(320px, calc(100vw - 24px)); max-height: min(70vh, 650px); } }
      </style>
      <div class="effect-wrapper">
        <div class="effect-row" role="combobox" tabindex="0" aria-haspopup="listbox" aria-expanded="false" aria-controls="wled-effect-menu" aria-label="Select WLED effect">
          <div class="icon-circle"><ha-icon></ha-icon></div>
          <div class="effect-name"></div>
          <div class="arrow-circle"><ha-icon icon="mdi:chevron-down"></ha-icon></div>
        </div>
        <div class="effect-menu" id="wled-effect-menu" role="listbox" aria-label="WLED effects"></div>
        <div class="status" aria-live="polite"></div>
      </div>`;
    this.appendChild(this._card);
    this._row = this._card.querySelector(".effect-row");
    this._icon = this._card.querySelector(".icon-circle ha-icon");
    this._name = this._card.querySelector(".effect-name");
    this._menu = this._card.querySelector(".effect-menu");
    this._status = this._card.querySelector(".status");
    this._icon.setAttribute("icon", this._config.icon);
    this._name.textContent = this._config.name;
    this._row.addEventListener("click", () => { if (!this._row.classList.contains("disabled")) this._toggleMenu(); });
    this._row.addEventListener("keydown", (event) => {
      if (["Enter", " ", "ArrowDown"].includes(event.key)) {
        event.preventDefault();
        if (!this._menuOpen) this._openMenu();
        this._focusSelectedOption();
      }
    });
    this._menu.addEventListener("keydown", (event) => this._handleMenuKeyboard(event));
    this._updateCard();
  }

  _updateCard() {
    if (!this._hass || !this._config || !this._row) return;
    const stateObj = this._hass.states[this._config.entity];
    if (!stateObj) return this._setUnavailable(`Entity not found: ${this._config.entity}`);
    if (["unavailable", "unknown"].includes(stateObj.state)) return this._setUnavailable("WLED is unavailable");
    const effects = Array.isArray(stateObj.attributes.effect_list) ? stateObj.attributes.effect_list : [];
    const currentEffect = stateObj.attributes.effect || "";
    if (!effects.length) return this._setUnavailable("This entity does not provide an effect list");
    const signature = JSON.stringify(effects);
    if (signature !== this._listSignature) { this._renderOptions(effects); this._listSignature = signature; }
    this._currentEffect = this._pendingEffect || currentEffect;
    if (this._pendingEffect && currentEffect === this._pendingEffect) this._pendingEffect = undefined;
    this._updateSelectedOption();
    this._row.classList.remove("disabled");
    this._row.setAttribute("tabindex", "0");
    this._row.setAttribute("aria-disabled", "false");
    this._status.textContent = "";
    this._status.classList.remove("error");
  }

  _renderOptions(effects) {
    this._menu.replaceChildren();
    this._optionId = 0;
    for (const effect of effects) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "effect-option";
      button.textContent = effect;
      button.dataset.effect = effect;
      button.setAttribute("role", "option");
      button.id = `wled-effect-${this._optionId++}`;
      button.addEventListener("click", (event) => { event.stopPropagation(); this._selectEffect(effect); });
      this._menu.appendChild(button);
    }
  }

  _updateSelectedOption() {
    for (const option of this._menu.querySelectorAll(".effect-option")) {
      const selected = option.dataset.effect === this._currentEffect;
      option.classList.toggle("selected", selected);
      option.setAttribute("aria-selected", String(selected));
      if (selected) this._row.setAttribute("aria-activedescendant", option.id);
    }
  }

  _toggleMenu() { this._menuOpen ? this._closeMenu() : this._openMenu(); }
  _openMenu() {
    if (!this._menu || this._row.classList.contains("disabled")) return;
    this._menuOpen = true;
    this._positionMenu();
    this._menu.classList.add("open");
    this._row.classList.add("open");
    this._row.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => this._menu.querySelector(".effect-option.selected")?.scrollIntoView({ block: "nearest" }));
  }

  _positionMenu() {
    const rect = this._row.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const openUp = below < 280 && above > below;
    this._menu.style.top = openUp ? "auto" : "calc(100% - 8px)";
    this._menu.style.bottom = openUp ? "calc(100% - 8px)" : "auto";
    this._menu.style.maxHeight = `${Math.max(160, Math.min(760, openUp ? above : below))}px`;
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
    this._pendingEffect = effect;
    const options = this._menu.querySelectorAll(".effect-option");
    for (const option of options) option.disabled = true;
    try {
      await this._hass.callService("light", "turn_on", { entity_id: this._config.entity, effect });
      this._currentEffect = effect;
      this._updateSelectedOption();
      this._closeMenu();
      this._status.textContent = `Effect changed to ${effect}`;
      this._row.focus();
    } catch (error) {
      console.error("WLED Effect Card:", error);
      this._pendingEffect = undefined;
      this._status.textContent = "Unable to apply the selected effect";
      this._status.classList.add("error");
    } finally {
      for (const option of options) option.disabled = false;
    }
  }

  _setUnavailable(message) {
    this._closeMenu();
    this._menu.replaceChildren();
    this._row.classList.add("disabled");
    this._row.setAttribute("tabindex", "-1");
    this._row.setAttribute("aria-disabled", "true");
    this._status.textContent = message;
    this._status.classList.add("error");
    this._listSignature = undefined;
  }

  getCardSize() { return 1; }
  getGridOptions() { return { columns: 12, rows: 1, min_columns: 3, min_rows: 1 }; }
  static getConfigElement() {
    return document.createElement("wled-effect-card-editor");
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

class WledEffectCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { name: "Effect", icon: "mdi:creation", ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _render() {
    if (!this._config || !this._hass) return;

    if (!this._built) {
      this.innerHTML = `
        <style>
          .editor { display: grid; gap: 16px; padding: 8px 0; }
          ha-entity-picker, ha-textfield, ha-icon-picker { width: 100%; }
          .helper { margin-top: -10px; color: var(--secondary-text-color); font-size: 12px; line-height: 18px; }
        </style>
        <div class="editor">
          <ha-entity-picker class="entity"></ha-entity-picker>
          <div class="helper">Choose a WLED light entity that exposes an effect list.</div>
          <ha-textfield class="name" label="Name"></ha-textfield>
          <ha-icon-picker class="icon" label="Icon"></ha-icon-picker>
        </div>`;

      this._entity = this.querySelector(".entity");
      this._name = this.querySelector(".name");
      this._icon = this.querySelector(".icon");

      this._entity.addEventListener("value-changed", (event) => {
        this._change("entity", event.detail.value);
      });
      this._name.addEventListener("input", (event) => {
        this._change("name", event.target.value);
      });
      this._icon.addEventListener("value-changed", (event) => {
        this._change("icon", event.detail.value);
      });
      this._built = true;
    }

    this._entity.hass = this._hass;
    this._entity.label = "WLED light entity";
    this._entity.value = this._config.entity || "";
    this._entity.includeDomains = ["light"];
    this._entity.allowCustomEntity = true;
    this._name.value = this._config.name ?? "Effect";
    this._icon.hass = this._hass;
    this._icon.value = this._config.icon ?? "mdi:creation";
  }

  _change(key, value) {
    if (!this._config || this._config[key] === value) return;
    const config = { ...this._config, [key]: value };
    if ((key === "name" || key === "icon") && !value) delete config[key];
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", {
      detail: { config },
      bubbles: true,
      composed: true
    }));
  }
}

if (!customElements.get("wled-effect-card-editor")) {
  customElements.define("wled-effect-card-editor", WledEffectCardEditor);
}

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
