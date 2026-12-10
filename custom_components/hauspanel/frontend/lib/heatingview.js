// Heating tab: every thermostat of the house on one page, by room, with the temperature now, the target
// (− / +), the mode and a tap into the big dial. Replaces the media tab.
import { h, icon, domainOf, entityName, isUnavailable, clamp } from "./util.js";
import { confirmDialog } from "./dialogs.js";
import { t } from "./i18n.js";

const HEAT_MODES = ["off", "heat", "auto", "heat_cool"];
const MODE_IC = { off: "mdi:power", heat: "mdi:fire", auto: "mdi:calendar-sync", heat_cool: "mdi:sun-snowflake-variant" };

/** A thermostat counts as a heating when it can heat (or is heating right now); cooling-only units stay out. */
export function isHeating(st) {
  if (!st) return false;
  const modes = st.attributes?.hvac_modes || [];
  return modes.some((m) => m === "heat" || m === "heat_cool" || m === "auto") || st.attributes?.hvac_action === "heating";
}

/** All heating entities that are shown: thermostats and water heaters, ordered by room then name. */
export function heatingIds(ctx, hass = ctx.hass) {
  const ids = ctx.model.all.filter((id) => {
    const d = domainOf(id);
    const st = hass.states[id];
    return st && ((d === "climate" && isHeating(st)) || d === "water_heater");
  });
  const area = (id) => ctx.model.areaById.get(ctx.model.areaOf[id])?.name || "￿";
  return ids.sort((a, b) => area(a).localeCompare(area(b)) || entityName(hass, a).localeCompare(entityName(hass, b)));
}

/** Numbers for the summary: how many, how many heat now, the average room temperature. */
export function heatingSummary(hass, ids) {
  const sts = ids.map((id) => hass.states[id]).filter((s) => s && !isUnavailable(s));
  const temps = sts.map((s) => Number(s.attributes.current_temperature)).filter((v) => Number.isFinite(v) && v > -20 && v < 50);
  return {
    total: ids.length,
    active: sts.filter((s) => s.attributes.hvac_action === "heating").length,
    off: sts.filter((s) => s.state === "off").length,
    avg: temps.length ? temps.reduce((a, b) => a + b, 0) / temps.length : null,
  };
}

const fmt = (hass, v) => (v == null || !Number.isFinite(Number(v)) ? "–" : Number(v).toLocaleString(hass.locale?.language || hass.language, { maximumFractionDigits: 1, minimumFractionDigits: 0 }));

/** The state of one heating as a short word: heating now, ready, off. */
export function heatingStatus(st) {
  if (!st || isUnavailable(st)) return "unavailable";
  if (st.state === "off") return "off";
  if (st.attributes.hvac_action === "heating" || st.state === "heating") return "heating";
  return "idle";
}

export function heatingView(ctx) {
  const root = h("div", { class: "hp-heat" });
  const pending = new Map(); // id → target the user just set, until Home Assistant reports it
  const timers = new Map();
  let sig = "";

  const setTarget = (id, v) => {
    pending.set(id, v);
    clearTimeout(timers.get(id));
    timers.set(id, setTimeout(() => {
      const d = domainOf(id) === "water_heater" ? "water_heater" : "climate";
      ctx.hass.callService(d, "set_temperature", { entity_id: id, temperature: v });
      setTimeout(() => pending.delete(id), 4000);
    }, 600));
  };

  const card = (id) => {
    const hass = ctx.hass;
    const st = hass.states[id];
    const a = st.attributes;
    const status = heatingStatus(st);
    const area = ctx.model.areaById.get(ctx.model.areaOf[id])?.name;
    const step = a.target_temp_step || (a.temperature_unit === "°F" ? 1 : 0.5);
    const min = a.min_temp ?? 5;
    const max = a.max_temp ?? 30;
    const hasTarget = a.temperature != null || pending.has(id);
    const target = pending.get(id) ?? a.temperature;
    const cur = a.current_temperature ?? (domainOf(id) === "water_heater" ? a.current_temperature : null);

    const big = h("b", { class: "hp-heat-now" }, fmt(hass, cur), h("small", {}, "°"));
    const tgt = h("span", { class: "hp-heat-target" }, hasTarget ? fmt(hass, target) + "°" : "–");
    const nudge = (dir) => {
      const base = Number(pending.get(id) ?? a.temperature ?? cur ?? 20);
      const next = clamp(Math.round((base + dir * step) / step) * step, min, max);
      tgt.textContent = fmt(hass, next) + "°";
      setTarget(id, next);
    };
    const minus = h("button", { class: "hp-round hp-heat-step", "aria-label": "−", disabled: !hasTarget || status === "off" || status === "unavailable", onclick: (e) => { e.stopPropagation(); nudge(-1); } }, icon("mdi:minus"));
    const plus = h("button", { class: "hp-round hp-heat-step", "aria-label": "+", disabled: !hasTarget || status === "off" || status === "unavailable", onclick: (e) => { e.stopPropagation(); nudge(1); } }, icon("mdi:plus"));

    const modes = domainOf(id) === "water_heater" ? (a.operation_list || []) : (a.hvac_modes || []).filter((m) => HEAT_MODES.includes(m));
    const modeRow = h("div", { class: "hp-heat-modes" }, modes.map((m) => {
      const active = st.state === m;
      return h("button", { class: `hp-heat-mode ${active ? "active" : ""}`, title: m, "aria-label": m, "aria-pressed": active,
        onclick: (e) => {
          e.stopPropagation();
          if (domainOf(id) === "water_heater") ctx.hass.callService("water_heater", "set_operation_mode", { entity_id: id, operation_mode: m });
          else ctx.hass.callService("climate", "set_hvac_mode", { entity_id: id, hvac_mode: m });
        } }, icon(MODE_IC[m] || "mdi:thermostat"), h("span", {}, t(`th_mode_${m}`) !== `th_mode_${m}` ? t(`th_mode_${m}`) : m));
    }));

    const el = h("div", { class: `hp-heat-card ${status}`, role: "button", tabindex: 0, dataset: { id } },
      h("div", { class: "hp-heat-head" },
        h("span", { class: "hp-heat-ic" }, icon(status === "heating" ? "mdi:radiator" : status === "off" ? "mdi:radiator-off" : "mdi:radiator-disabled")),
        h("div", { class: "hp-heat-name" }, h("b", {}, area || entityName(hass, id)), area ? h("small", {}, entityName(hass, id, area)) : null),
        h("span", { class: "hp-heat-badge" }, t(`heat_${status}`))),
      h("div", { class: "hp-heat-mid" }, big,
        h("div", { class: "hp-heat-set" }, minus, h("div", { class: "hp-heat-settext" }, h("small", {}, t("heat_target")), tgt), plus)),
      modeRow);
    el.addEventListener("click", () => ctx.openDetails(id));
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === el) ctx.openDetails(id); });
    return el;
  };

  const bulk = (mode) => {
    const ids = heatingIds(ctx).filter((id) => domainOf(id) === "climate" && (ctx.hass.states[id].attributes.hvac_modes || []).includes(mode));
    if (!ids.length) return;
    confirmDialog(ctx, { title: t(mode === "off" ? "heat_all_off" : "heat_all_on"), text: t("heat_bulk_text", { n: ids.length }), ok: t("done"),
      onOk: () => ctx.hass.callService("climate", "set_hvac_mode", { entity_id: ids, hvac_mode: mode }) });
  };

  const draw = () => {
    const hass = ctx.hass;
    const ids = heatingIds(ctx);
    if (!ids.length) {
      root.replaceChildren(h("div", { class: "hp-empty" }, icon("mdi:radiator-off"), t("heat_none")));
      return;
    }
    const sum = heatingSummary(hass, ids);
    const summary = h("div", { class: `hp-card hp-heat-summary ${sum.active ? "hot" : ""}` },
      h("span", { class: "hp-heat-sum-ic" }, icon(sum.active ? "mdi:fire" : "mdi:radiator")),
      h("div", { class: "hp-heat-sum-text" }, h("b", {}, sum.active ? t("heat_active_n", { n: sum.active }) : t("heat_all_quiet")),
        h("small", {}, [t("heat_n", { n: sum.total }), sum.avg != null ? t("heat_avg", { v: fmt(hass, sum.avg) }) : null, sum.off ? t("heat_off_n", { n: sum.off }) : null].filter(Boolean).join(" · "))),
      h("div", { class: "hp-heat-sum-btns" },
        h("button", { class: "hp-chip", onclick: () => bulk("heat") }, icon("mdi:fire"), t("heat_all_on")),
        h("button", { class: "hp-chip", onclick: () => bulk("off") }, icon("mdi:power"), t("heat_all_off"))));
    root.replaceChildren(summary, h("div", { class: "hp-heat-grid" }, ids.map(card)));
  };

  root.update = (hass) => {
    const ids = heatingIds(ctx, hass);
    const next = ids.map((id) => {
      const s = hass.states[id];
      return `${id}|${s.state}|${s.attributes.temperature}|${s.attributes.current_temperature}|${s.attributes.hvac_action}`;
    }).join(";");
    if (next === sig) return;
    sig = next;
    draw();
  };
  root.update(ctx.hass);
  ctx.live.push(root);
  return root;
}
