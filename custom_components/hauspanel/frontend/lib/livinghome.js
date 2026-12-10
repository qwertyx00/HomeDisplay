// The 3D house as the Home screen: the Living House Card (vendor/living-house.js), set up from
// HausPanel's own rooms and shown inside HausPanel. Rooms are matched to the house picture by their
// names; "Set up the house" in edit mode picks the picture and which area is which room.
import { h, icon, domainOf } from "./util.js";
import { t } from "./i18n.js";
import { countedLights } from "./model.js";
import { showChangeButtons } from "./editlock.js";
import { openSheet } from "./dialogs.js";

export const HOUSE_CARD = "hauspanel-living-house";
export const PRESETS = ["home", "2-bedrooms", "3-bedrooms", "basement", "attic", "3-bedrooms-basement", "3-bedrooms-attic", "basement-attic", "3-bedrooms-basement-attic"];

/** The rooms of the ready-made houses and the area names (German, English) that belong to them. The order matters. */
const MATCHERS = [
  ["living", /wohn|living|salon|stube|lounge/],
  ["kitchen", /k(ü|ue)che|kitchen/],
  ["wc", /\bwc\b|toilet|klo\b/],
  ["bathroom", /\bbad\b|badezimmer|bath|dusche/],
  ["hall", /flur|diele|\bgang\b|\bhall|corridor|eingang|entrance|treppe/],
  ["utility", /hauswirtschaft|\bhwr\b|heizung|heizraum|technik|wasch|utility|boiler|laundry/],
  ["workshop", /werkstatt|workshop|hobby/],
  ["attic_storage", /dachboden|speicher|\bloft\b/],
  ["attic_bedroom", /dach.*(schlaf|zimmer)|attic.*(room|bed)/],
  ["kids", /kind|kids|child|nursery/],
  ["guest", /g(ä|ae)ste|\bgast|guest|b(ü|ue)ro|office|arbeitszimmer/],
  ["bedroom", /schlaf|bedroom|eltern/],
  ["storage", /abstell|vorrat|storage|garderobe|ankleide|closet/],
];

const ROOMS_IN = {
  "2-bedrooms": ["bathroom", "storage", "bedroom", "kids", "kitchen", "wc", "hall", "living"],
  "3-bedrooms": ["bedroom", "bathroom", "kids", "guest", "wc", "hall", "kitchen", "living"],
};
/** The rooms of the own floor plan (vendor/houses/home.webp). */
const HOME_ROOMS = ["kitchen", "storage", "bedroom", "bathroom", "kids", "hall", "living"];
const EXTRA = { basement: ["utility", "workshop"], attic: ["attic_bedroom", "attic_storage"] };

/** Every room id of a ready-made house ("3-bedrooms-basement" …). */
export function presetRooms(preset) {
  if (preset === "home") return HOME_ROOMS;
  const three = preset.startsWith("3-bedrooms");
  const out = [...ROOMS_IN[three ? "3-bedrooms" : "2-bedrooms"]];
  for (const [part, ids] of Object.entries(EXTRA)) if (preset.includes(part)) out.push(...ids);
  return out;
}

/** Area → room of the house picture: { living: area, … }. Each area and each room is used once. */
export function matchRooms(areas) {
  const out = {};
  const used = new Set();
  for (const [id, re] of MATCHERS) {
    const area = areas.find((a) => !used.has(a.id) && re.test(String(a.name || "").toLowerCase()));
    if (!area) continue;
    out[id] = area;
    used.add(area.id);
  }
  return out;
}

/** The ready-made house that has the most of these rooms, with a basement or attic only when needed. */
export function pickPreset(matched) {
  const three = !!matched.guest;
  const basement = !!(matched.utility || matched.workshop);
  const attic = !!(matched.attic_bedroom || matched.attic_storage);
  if (basement && attic) return three ? "3-bedrooms-basement-attic" : "basement-attic";
  if (basement) return three ? "3-bedrooms-basement" : "basement";
  if (attic) return three ? "3-bedrooms-attic" : "attic";
  return three ? "3-bedrooms" : "2-bedrooms";
}

const houseAreas = (ctx) => ctx.roomList().filter((a) => a.id !== "_other");

/** Which house, and which area stands in which of its rooms: as saved in the setup, else found by the names. */
export function houseChoice(areas, saved) {
  if (!saved) {
    const matched = matchRooms(areas);
    // The own floor plan has no guest room: an office or study takes the room that is the kids' room in the picture.
    if (!matched.kids && matched.guest) matched.kids = matched.guest;
    return { preset: "home", matched };
  }
  const matched = {};
  for (const [room, areaId] of Object.entries(saved.rooms || {})) {
    const area = areas.find((a) => a.id === areaId);
    if (area) matched[room] = area;
  }
  return { preset: PRESETS.includes(saved.preset) ? saved.preset : pickPreset(matched), matched };
}

/** The card configuration HausPanel builds from its rooms. */
export function autoConfig(ctx) {
  const hass = ctx.hass;
  const s = ctx.settings.s;
  const { preset, matched } = houseChoice(houseAreas(ctx), s.livingHome);
  const of = (area, domain) => (area.all || []).filter((id) => domainOf(id) === domain);
  const climates = [];
  const rooms = presetRooms(preset).map((id) => {
    const area = matched[id];
    // Rooms the house doesn't have stay unlabelled; with no match at all the whole picture keeps its labels.
    if (!area) return Object.keys(matched).length ? { id, hide: true } : { id };
    const climate = of(area, "climate");
    climates.push(...climate);
    const room = { id, name: area.name, page: area.id };
    const lights = countedLights(s, of(area, "light"));
    if (lights.length) room.lights = lights;
    const temperature = area.temperature || climate[0];
    if (temperature) room.temperature = temperature;
    if (area.humidity) room.humidity = area.humidity;
    if (climate.length) room.heating = climate;
    const tv = of(area, "media_player").filter((e) => hass.states[e]?.attributes.device_class === "tv");
    if (tv.length) room.tv = tv;
    return room;
  });
  const scenes = ctx.allScenes().slice(0, 5).map((id) => {
    const name = hass.states[id]?.attributes.friendly_name || id;
    return {
      id, name, icon: hass.states[id]?.attributes.icon || "mdi:palette-outline",
      confirm: s.sceneConfirm !== false ? t("lh_scene_confirm", { name }) : undefined,
      actions: [{ action: "scene.turn_on", target: { entity_id: id } }],
    };
  });
  const config = { preset, scroll_floors: preset === "home" ? false : "auto", title: hass.config?.location_name || "HausPanel", subtitle: "Smart Home", rooms, scenes };
  const weather = s.weather || ctx.model.weather[0];
  if (weather) config.weather = weather;
  const alarm = ctx.model.security.find((id) => domainOf(id) === "alarm_control_panel");
  if (alarm) config.alarm = alarm;
  if (climates.length) {
    config.main_thermostat = climates[0];
    config.heating = climates.slice(0, 6).map((entity) => ({ entity }));
  }
  return config;
}

/** What the card gets: the house from HausPanel's rooms plus what HausPanel decides itself. */
export function cardConfig(ctx) {
  return {
    ...autoConfig(ctx),
    image_base: new URL("../vendor/houses/", import.meta.url).href,
    language: ctx.hass.locale?.language || ctx.hass.language,
    nav: [], // HausPanel has its own tabs
    editor: false,
    fit: true,
    screensaver_minutes: 0, // HausPanel has its own screensaver
  };
}

const loadCard = () => import("../vendor/living-house.js");

/** One card per panel, kept across redraws so an open room and the weather animation stay. */
function houseCard(ctx) {
  const own = (ctx._livingHouse ||= {});
  if (!own.card) {
    own.card = document.createElement(HOUSE_CARD);
    own.card.openHostRoom = (areaId) => ctx.tapRoom(areaId);
    own.card.hostHeight = () => own.card.parentElement?.clientHeight || window.innerHeight;
    // Details of a device open in HausPanel's popups.
    own.card.addEventListener("hass-more-info", (e) => {
      if (!e.detail?.entityId) return;
      e.stopPropagation();
      ctx.openDetails(e.detail.entityId);
    });
    if (window.ResizeObserver) {
      let last = 0;
      own.observer = new ResizeObserver((entries) => {
        const height = Math.round(entries[0].contentRect.height);
        if (height === last) return;
        last = height;
        own.card._fit?.();
      });
    }
  }
  return own;
}

function show(ctx, box) {
  const own = houseCard(ctx);
  const config = cardConfig(ctx);
  const sig = JSON.stringify(config);
  if (own.sig !== sig) {
    own.card.setConfig(config);
    own.sig = sig;
  }
  box.replaceChildren(own.card);
  own.card.hass = ctx.hass;
  own.observer?.disconnect();
  own.observer?.observe(box);
}

const presetLabel = (preset) => preset === "home" ? t("lh_home") : [t("lh_bedrooms", { n: preset.startsWith("3-bedrooms") ? 3 : 2 }),
  preset.includes("basement") ? t("lh_basement") : null, preset.includes("attic") ? t("lh_attic") : null].filter(Boolean).join(" + ");

/** Set up the house: pick the picture and say which of your areas is which of its rooms. */
export async function openHouseSetup(ctx) {
  await loadCard();
  const areas = houseAreas(ctx);
  const choice = houseChoice(areas, ctx.settings.s.livingHome);
  let preset = choice.preset;
  const picked = Object.fromEntries(Object.entries(choice.matched).map(([room, a]) => [room, a.id]));
  const lang = String(ctx.hass.locale?.language || ctx.hass.language || "en").slice(0, 2);
  const roomName = (id) => customElements.get(HOUSE_CARD).roomName(id, lang);
  const select = (options, value, onChange) => {
    const el = h("select", { class: "hp-input" }, options.map(([v, label]) => h("option", { value: v }, label)));
    el.value = value;
    el.addEventListener("change", () => onChange(el.value));
    return el;
  };
  const picture = h("img", { alt: "" });
  const rows = h("div", { class: "hp-lh-rows" });
  const draw = () => {
    picture.src = new URL(`../vendor/houses/${preset}.webp`, import.meta.url).href;
    rows.replaceChildren(...presetRooms(preset).map((room) => h("label", { class: "hp-lh-row" }, h("span", {}, roomName(room)),
      select([["", t("lh_none")], ...areas.map((a) => [a.id, a.name])], picked[room] || "", (areaId) => {
        // An area stands in one room only.
        for (const k of Object.keys(picked)) if (picked[k] === areaId) delete picked[k];
        if (areaId) picked[room] = areaId;
        else delete picked[room];
        draw();
      }))));
  };
  const house = select(PRESETS.map((p) => [p, presetLabel(p)]), preset, (v) => { preset = v; draw(); });
  const save = h("button", { class: "hp-chip active" }, t("save"));
  const auto = h("button", { class: "hp-chip" }, t("lh_auto"));
  const sheet = openSheet(ctx, { title: t("lh_setup"), subtitle: t("lh_setup_hint"),
    content: h("div", { class: "hp-lh-setup" }, h("label", { class: "hp-lh-row" }, h("span", {}, t("lh_house")), house), picture, rows,
      h("div", { class: "hp-lh-actions" }, auto, save)) });
  draw();
  save.addEventListener("click", () => {
    const shown = presetRooms(preset);
    const rooms = Object.fromEntries(Object.entries(picked).filter(([room]) => shown.includes(room)));
    ctx.settings.update((x) => { x.livingHome = { preset, rooms }; });
    sheet.close();
  });
  auto.addEventListener("click", () => {
    ctx.settings.update((x) => { delete x.livingHome; });
    sheet.close();
  });
}

/** The Home screen with the 3D house. */
export function livingHome(ctx) {
  const box = h("div", { class: "hp-lh-box" });
  const bar = ctx.editing && showChangeButtons(ctx)
    ? h("div", { class: "hp-lh-bar" },
      h("button", { class: "hp-chip", onclick: () => openHouseSetup(ctx) }, icon("mdi:home-edit-outline"), t("lh_setup")),
      h("button", { class: "hp-chip", onclick: () => ctx.settings.update((x) => { x.homeView = "classic"; }) }, icon("mdi:view-grid-outline"), t("lh_classic")))
    : null;
  const el = h("div", { class: "hp-lh" }, bar, box);
  el.update = (hass) => {
    if (!box.firstChild?.setConfig) return;
    box.firstChild.hass = hass;
  };
  ctx.live.push(el);
  loadCard().then(() => {
    // A newer redraw has taken over meanwhile.
    if (ctx.live.includes(el)) show(ctx, box);
  }).catch((e) => {
    console.error("HausPanel: could not show the house", e);
    box.replaceChildren(h("div", { class: "hp-empty" }, t("lh_failed")));
  });
  return el;
}
