const sides = ["front", "rear"];
const statuses = {on: "Motion", off: "Clear", unavailable: "Unavailable"};
const motionEntity = /^binary_sensor\.[a-z0-9_]+$/;

class PiRadarCard extends HTMLElement {
  static getConfigElement() { return document.createElement("pi-radar-card-editor"); }
  static getStubConfig(hass) {
    const ids = Object.keys(hass?.states || {});
    const front = ids.find(id => motionEntity.test(id) && id.endsWith("_front_motion"))
      || ids.find(id => motionEntity.test(id) && hass.states[id]?.attributes?.device_class === "motion");
    const rear = front?.endsWith("_front_motion") ? front.replace(/_front_motion$/, "_rear_motion") : undefined;
    return {front: front || "", ...(rear && ids.includes(rear) ? {rear} : {})};
  }
  getCardSize() { return 4; }
  setConfig(config) {
    if (config.front === "" && !config.rear) {
      this.config = {front:""};
      if (!this.shadowRoot) this.build();
      this.update();
      return;
    }
    if (!motionEntity.test(config.front) || (config.rear && (!motionEntity.test(config.rear) || config.rear === config.front))) {
      throw new Error("Select a front binary sensor and, optionally, a different rear binary sensor.");
    }
    this.config = {...config};
    if (!this.shadowRoot) this.build();
    this.update();
  }
  set hass(value) { this.home = value; this.update(); }
  build() {
    const root = this.attachShadow({mode:"open"});
    root.innerHTML = `<style>
      :host{display:block;color:var(--primary-text-color,#e5f0f1);font-family:var(--paper-font-body1_-_font-family,system-ui)}
      ha-card{display:block;overflow:hidden;border-radius:16px;background:var(--ha-card-background,var(--card-background-color,#162125));padding:16px;box-sizing:border-box}
      h2{font-size:1.1rem;margin:0 0 4px;font-weight:600}svg{display:block;width:100%;max-height:360px}
      circle{fill:none;stroke:currentColor;opacity:.22;stroke-width:.8}
      path{stroke-width:1.5}.off{fill:#37655e;fill-opacity:.22;stroke:#588c82}.on{fill:#00a696;fill-opacity:.55;stroke:#16c5b5}
      .unavailable{fill:#82878a;fill-opacity:.25;stroke:#8c9294;stroke-dasharray:4 3}
      text{fill:currentColor;text-anchor:middle;font-size:14px}.name{font-weight:650;font-size:16px}
      [hidden]{display:none}
    </style><ha-card><h2>Pi Radar</h2><svg viewBox="0 0 240 240" role="img">
      ${[22,44,66,88,110].map(r=>`<circle cx="120" cy="120" r="${r}"/>`).join("")}
      ${sides.map((side,i)=>`<g id="${side}"><path d="${i ? 'M120 120 L210 183 A110 110 0 0 1 30 183 Z':'M120 120 L30 57 A110 110 0 0 1 210 57 Z'}"/>
      <text class="name" x="120" y="${i?183:54}">${i?"Rear":"Front"}</text><text class="value" x="120" y="${i?202:73}"></text></g>`).join("")}
      </svg><p class="setup" hidden>Select a front motion sensor in the card editor to get started.</p></ha-card>`;
  }
  update() {
    if (!this.config) return;
    if (!this.config.front) {
      this.shadowRoot.querySelector(".setup").toggleAttribute("hidden", false);
      this.shadowRoot.querySelector("svg").toggleAttribute("hidden", true);
      return;
    }
    this.shadowRoot.querySelector(".setup").toggleAttribute("hidden", true);
    this.shadowRoot.querySelector("svg").toggleAttribute("hidden", false);
    const labels = [];
    for (const side of sides) {
      const group = this.shadowRoot.getElementById(side);
      group.toggleAttribute("hidden", !this.config[side]);
      if (!this.config[side]) continue;
      const value = this.home?.states?.[this.config[side]]?.state;
      const state = value === "on" || value === "off" ? value : "unavailable";
      group.querySelector("path").setAttribute("class",state);
      group.querySelector(".value").textContent = statuses[state];
      labels.push(side + " " + statuses[state]);
    }
    this.shadowRoot.querySelector("svg").setAttribute("aria-label",labels.join(", "));
  }
}

class PiRadarEditor extends HTMLElement {
  setConfig(config) { this.config = {...config}; this.render(); }
  set hass(value) {
    this.home = value;
    const ids = Object.keys(value.states).filter(id=>motionEntity.test(id)).sort();
    const signature = ids.join(",");
    if (signature !== this.signature) { this.signature = signature; this.ids = ids; this.render(); }
  }
  render() {
    if (!this.config) return;
    const root = this.shadowRoot || this.attachShadow({mode:"open"});
    root.replaceChildren();
    for (const side of sides) {
      const label = document.createElement("label");
      label.textContent = side === "front" ? "Front motion " : "Rear motion (optional) ";
      const select = document.createElement("select");
      const current = this.config[side];
      select.add(new Option(side === "rear" ? "None" : "Choose a sensor",""));
      for (const id of new Set([...(this.ids || []), ...(current ? [current] : [])])) {
        if (id !== this.config[side === "front" ? "rear" : "front"]) select.add(new Option(id,id));
      }
      select.value = current || "";
      select.onchange = () => {
        if (side === "rear" && !this.config.front) return;
        if (side === "front" && !select.value) return;
        if (select.value) this.config[side] = select.value;
        else delete this.config[side];
        this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:{...this.config}},bubbles:true,composed:true}));
        this.render();
      };
      label.append(select); root.append(label,document.createElement("br"));
    }
  }
}
customElements.define("pi-radar-card",PiRadarCard);
customElements.define("pi-radar-card-editor",PiRadarEditor);
window.customCards = window.customCards || [];
window.customCards.push({type:"pi-radar-card",name:"Pi Radar",description:"Front and rear radar motion",preview:true});
