// Lupusec (https://www.home-assistant.io/integrations/lupusec/) on the security page: the alarm panel(s) with
// arm / disarm, and everything the Lupus XT reports — door and window contacts, motion, smoke and water,
// power switches and sensors. Shows nothing when the integration is not set up.
import { h, icon, domainOf, entityName, isUnavailable } from "./util.js";
import { promptDialog } from "./dialogs.js";
import { t } from "./i18n.js";

const OPENINGS = new Set(["door", "window", "garage_door", "opening", "lock"]);
const MOTION = new Set(["motion", "occupancy", "presence", "moving"]);
const HAZARDS = new Set(["smoke", "gas", "carbon_monoxide", "moisture", "heat", "safety", "problem", "tamper"]);

/** Entity ids that belong to Lupusec: by integration when Home Assistant tells (hass.entities), else by name. */
export function lupusecIds(hass) {
  const reg = hass.entities || {};
  const hit = Object.keys(hass.states).filter((id) => {
    const p = reg[id]?.platform;
    if (p) return p === "lupusec";
    return /lupus/i.test(id) || /lupus/i.test(hass.states[id]?.attributes?.friendly_name || "");
  });
  return hit;
}

/** Sorts the ids into the groups the card shows. */
export function lupusecGroups(hass, ids = lupusecIds(hass)) {
  const g = { alarms: [], openings: [], motion: [], hazards: [], other: [], switches: [], sensors: [] };
  for (const id of ids) {
    const d = domainOf(id);
    const dc = hass.states[id]?.attributes?.device_class;
    if (d === "alarm_control_panel") g.alarms.push(id);
    else if (d === "binary_sensor") (OPENINGS.has(dc) ? g.openings : MOTION.has(dc) ? g.motion : HAZARDS.has(dc) ? g.hazards : g.other).push(id);
    else if (d === "switch" || d === "light") g.switches.push(id);
    else if (d === "sensor") g.sensors.push(id);
  }
  return g;
}

const ARM = [
  ["alarm_arm_away", "armed_away", "mdi:shield-lock", "lup_away"],
  ["alarm_arm_home", "armed_home", "mdi:shield-home", "lup_home"],
  ["alarm_disarm", "disarmed", "mdi:shield-off-outline", "lup_off"],
];

const stateIcon = (hass, id) => {
  const st = hass.states[id];
  const d = domainOf(id);
  const dc = st?.attributes?.device_class;
  const on = st?.state === "on";
  if (d === "binary_sensor") {
    if (dc === "window") return on ? "mdi:window-open-variant" : "mdi:window-closed-variant";
    if (dc === "door" || dc === "opening" || dc === "garage_door") return on ? "mdi:door-open" : "mdi:door-closed";
    if (MOTION.has(dc)) return on ? "mdi:motion-sensor" : "mdi:motion-sensor-off";
    if (dc === "smoke") return on ? "mdi:smoke-detector-variant-alert" : "mdi:smoke-detector-variant";
    if (dc === "moisture") return on ? "mdi:water-alert" : "mdi:water-check";
    if (dc === "gas" || dc === "carbon_monoxide") return "mdi:molecule-co";
    return on ? "mdi:alert-circle-outline" : "mdi:check-circle-outline";
  }
  if (d === "switch") return on ? "mdi:power-plug" : "mdi:power-plug-off-outline";
  if (d === "light") return on ? "mdi:lightbulb-on" : "mdi:lightbulb-outline";
  if (d === "sensor") return dc === "temperature" ? "mdi:thermometer" : dc === "humidity" ? "mdi:water-percent" : "mdi:gauge";
  return "mdi:shield-outline";
};

/** A short word for a binary sensor: open / closed, movement / quiet, alarm / ok. */
export function lupusecText(st) {
  if (!st || isUnavailable(st)) return t("unavailable") === "unavailable" ? "–" : t("unavailable");
  const dc = st.attributes.device_class;
  const on = st.state === "on";
  if (OPENINGS.has(dc)) return on ? t("lup_open") : t("lup_closed");
  if (MOTION.has(dc)) return on ? t("lup_motion") : t("lup_quiet");
  if (HAZARDS.has(dc)) return on ? t("lup_alarm") : t("lup_ok");
  if (domainOf(st.entity_id || "") === "sensor") return `${st.state}${st.attributes.unit_of_measurement ? " " + st.attributes.unit_of_measurement : ""}`;
  return on ? t("lup_on") : t("lup_off_state");
}

export function lupusecCard(ctx) {
  if (!lupusecIds(ctx.hass).length) return null;
  const root = h("div", { class: "hp-card hp-lup" });
  let sig = "";

  const call = async (id, service) => {
    const st = ctx.hass.states[id];
    const data = { entity_id: id };
    if (st?.attributes?.code_format && service !== "alarm_disarm" ? st.attributes.code_arm_required : st?.attributes?.code_format) {
      const code = await promptDialog(ctx, t("lup_code"));
      if (code === null) return;
      data.code = code;
    }
    ctx.hass.callService("alarm_control_panel", service, data);
  };

  const alarmRow = (id) => {
    const hass = ctx.hass;
    const st = hass.states[id];
    const state = st?.state || "unknown";
    const alert = state === "triggered";
    const row = h("div", { class: `hp-lup-alarm ${state} ${alert ? "alert" : ""}` },
      h("div", { class: "hp-lup-alarm-head" },
        h("span", { class: "hp-lup-alarm-ic" }, icon(alert ? "mdi:shield-alert" : state === "disarmed" ? "mdi:shield-off-outline" : "mdi:shield-check")),
        h("div", {}, h("b", {}, entityName(hass, id)), h("small", {}, t(`lup_state_${state}`) !== `lup_state_${state}` ? t(`lup_state_${state}`) : state))),
      h("div", { class: "hp-lup-modes" }, ARM.map(([service, target, ic, label]) =>
        h("button", { class: `hp-lup-mode ${state === target ? "active" : ""}`, onclick: () => call(id, service) }, icon(ic), h("span", {}, t(label))))));
    return row;
  };

  const chip = (id) => {
    const hass = ctx.hass;
    const st = hass.states[id];
    const d = domainOf(id);
    const on = st?.state === "on";
    const alert = on && (d === "binary_sensor") && (HAZARDS.has(st.attributes.device_class) || OPENINGS.has(st.attributes.device_class));
    const bat = st?.attributes?.battery_level ?? st?.attributes?.battery;
    const el = h("button", { class: `hp-lup-chip ${on ? "on" : ""} ${alert ? "alert" : ""} ${isUnavailable(st) ? "unavail" : ""}`, title: entityName(hass, id) },
      icon(stateIcon(hass, id)),
      h("div", {}, h("b", {}, entityName(hass, id)), h("small", {}, d === "sensor" ? lupusecText({ ...st, entity_id: id }) : d === "switch" || d === "light" ? (on ? t("lup_on") : t("lup_off_state")) : lupusecText(st))),
      bat != null && Number(bat) < 20 ? icon("mdi:battery-alert-variant-outline", "hp-lup-bat") : null);
    el.addEventListener("click", () => {
      if (d === "switch" || d === "light") ctx.hass.callService(d, "toggle", { entity_id: id });
      else ctx.openDetails(id);
    });
    return el;
  };

  const section = (key, ids, ic) => (ids.length ? h("div", { class: "hp-lup-sec" },
    h("div", { class: "hp-label" }, icon(ic), t(`lup_${key}`), h("span", { class: "hp-count" }, String(ids.length))),
    h("div", { class: "hp-lup-grid" }, ids.map(chip))) : null);

  const draw = () => {
    const hass = ctx.hass;
    const g = lupusecGroups(hass);
    const open = [...g.openings, ...g.hazards].filter((id) => hass.states[id]?.state === "on").length;
    const head = h("div", { class: "hp-lup-head" },
      h("span", { class: "hp-lup-logo" }, icon("mdi:shield-home")),
      h("div", {}, h("b", {}, "Lupusec"), h("small", {}, open ? t("lup_open_n", { n: open }) : t("lup_all_ok"))));
    root.classList.toggle("alert", open > 0 || g.alarms.some((id) => hass.states[id]?.state === "triggered"));
    root.replaceChildren(...[head, ...g.alarms.map(alarmRow),
      section("openings", g.openings, "mdi:door-open"), section("motion", g.motion, "mdi:motion-sensor"),
      section("hazards", g.hazards, "mdi:smoke-detector-variant"), section("other", g.other, "mdi:alert-circle-outline"),
      section("switches", g.switches, "mdi:power-plug"), section("sensors", g.sensors, "mdi:thermometer")].filter(Boolean));
  };

  root.update = (hass) => {
    const next = lupusecIds(hass).map((id) => `${id}|${hass.states[id]?.state}`).join(";");
    if (next === sig) return;
    sig = next;
    draw();
  };
  root.update(ctx.hass);
  ctx.live.push(root);
  return root;
}
