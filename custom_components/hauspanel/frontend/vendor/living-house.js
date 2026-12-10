/*! Based on Living House Card v0.6.1 | MIT License | (c) 2026 krystianokris */
(() => {
"use strict";
/* ---------- Living House Card – shared helpers ---------- */
const LHC_VERSION = "0.6.1";
const LHC_BAD = ["unknown", "unavailable", undefined, null, ""];
const LHC_TV_ON = ["on", "playing", "paused", "buffering"];

const lhcEsc = (x) => String(x ?? "").replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
// Quote URLs for CSS before escaping any surrounding HTML attribute.
const lhcCssUrl = (value) => {
  const url = String(value ?? "").replace(/['\\\u0000-\u001f\u007f]/g, (char) => "\\" + char.charCodeAt(0).toString(16) + " ");
  return `url('${url}')`;
};
const lhcIsCard = (c) => !!c && typeof c === "object" && !Array.isArray(c) && typeof c.type === "string";
/* Side-panel tile → Lovelace card config, or null for a plain entity row.
   `camera:` is a shortcut for a picture-entity card; camera_view "live" streams, "auto" shows refreshed snapshots. */
const lhcTileCard = (t) => {
  if (lhcIsCard(t.card)) return t.card;
  if (typeof t.camera !== "string") return null;
  return { type: "picture-entity", entity: t.camera, camera_view: t.camera_view === "live" ? "live" : "auto",
    show_name: !!t.name, ...(t.name ? { name: t.name } : {}), show_state: false };
};
const lhcArr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const lhcUniq = (a) => [...new Set(a.filter(Boolean))];

/* "#f59e0b" | "245,158,11" | [245,158,11] -> "245,158,11" */
function lhcRgb(c, fallback = "96,165,250") {
  if (!c) return fallback;
  const s = String(c).trim();
  const m = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = h.split("").map((x) => x + x).join("");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
  }
  return /^\d+\s*,\s*\d+\s*,\s*\d+$/.test(s) ? s.replace(/\s/g, "") : fallback;
}

/* ---------- i18n ---------- */
const lhcPlPlural = (n, one, few, many) => (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);

const LHC_I18N = {
  en: {
    floor_up: "Floor up", floor_down: "Floor down",
    nav_home: "Home", nav_rooms: "Rooms", nav_energy: "Energy",
    search: "Search", settings: "Settings",
    create_script: "Create HA script",
    tile_confirm: (name) => `Run the action for ${name}?`,
    tile_error: "Could not run the tile action.", card_error: "This card could not be loaded.",
    heat_off_confirm: (name) => `Turn off ${name}?`, heat_error: "Could not change the heating.", lower: "Lower", higher: "Higher",
    create_script_help: "Open the Home Assistant script editor. To add a button here, configure scenes on this card.",
    dn_auto: "Day/night: automatic", dn_day: "Forced day", dn_night: "Forced night",
    status_title: "Home status", all_ok: "All good", alarm_bang: "Alarm!",
    offline: (n) => `${n} ${n === 1 ? "device" : "devices"} offline`,
    lights: "Lights", lights_on: (n) => `${n} on`, all_off: "All off",
    heating: "Heating", heating_active: (n) => `${n} active`, inactive: "Inactive",
    ventilation: "Ventilation", running: "Running", off_f: "Off", no_data: "No data",
    security: "Security", air_quality: "Air quality",
    aq_good: "Good", aq_moderate: "Moderate", aq_unhealthy: "Unhealthy", aq_bad: "Poor",
    off_short: "off", heating_to: (t) => `heating → ${t}°`, target: (t) => `target ${t}°`, idle: "idle",
    air: "Air", purifier_off: "Off", none: "None", toggle_power: "Turn on / off",
    energy: "Energy", home_sfx: "(home)", today: "Today", cost_today: "Cost today",
    stale: "last known", stale_tip: "Weather service is not responding right now",
    occupied: "occupied", free: "free", n_on: (n) => `${n} on`,
    heatmap: "Heat map", lights_on_title: "Lights on", heating_tag: "heating",
    all_off_btn: "Turn all off", all_on_btn: "Turn all on", open_room: "Open room",
    no_entity: "missing entity", on_short: "on", detected: "detected", clear: "clear",
    no_devices: "No devices assigned to this room.",
    at_home: "inside", lights_count: (n) => (n === 1 ? "light" : "lights"), tap_return: "Tap to return",
    configure: "Add an image and rooms in the card configuration – or open the calibration mode.",
    // editor
    ed_title: "Calibration", ed_hint: "Drag labels to move them, drag the corner to resize. Select a room to draw its outline.",
    ed_shape: "Draw outline", ed_focus: "Zoom point", ed_screen: "TV screen", ed_undo: "Undo point", ed_done: "Finish",
    ed_copy: "Copy YAML", ed_copied: "Copied! Paste it into the card config (rooms:)", ed_close: "Close",
    ed_drawing: "Click on the image to add points. Finish when done.", ed_focus_hint: "Click the point the camera should zoom into.",
    ed_yaml_manual: "Copy the YAML below (Ctrl+C) and paste it into the card configuration:",
    // weather
    w: { "clear-night": "Clear", cloudy: "Cloudy", exceptional: "Exceptional", fog: "Fog", hail: "Hail", lightning: "Thunderstorm", "lightning-rainy": "Storm & rain", partlycloudy: "Partly cloudy", pouring: "Pouring", rainy: "Rain", snowy: "Snow", "snowy-rainy": "Sleet", sunny: "Sunny", windy: "Windy", "windy-variant": "Windy" },
    alarm: { armed_home: "Armed (home)", armed_away: "Armed", armed_night: "Armed (night)", armed_vacation: "Armed (vacation)", armed_custom_bypass: "Armed", disarmed: "Disarmed", arming: "Arming…", pending: "Pending…", triggered: "ALARM!" },
    media: { playing: "playing", paused: "paused", buffering: "buffering", on: "on", idle: "idle", off: "off", standby: "standby", unavailable: "offline" },
    // rooms card
    rooms_title: "Rooms", home: "Home", all_rooms: "All rooms",
    lights_n: (n) => `${n} ${n === 1 ? "light" : "lights"} on`, dark: "All dark", everything_ok: "Everything is fine",
    sec_lights: "Lights", sec_climate: "Climate", sec_media: "Media", sec_devices: "Devices", sec_sensors: "Sensors", sec_chart: "Last 24 hours",
    turn_off_all: "Turn all off", turn_on_all: "Turn all on",
    st_on: "On", st_off: "Off", st_running: "Running", st_offline: "offline",
    warm: "Warm", neutral: "Neutral", cool: "Cool",
    hvac: { heat: "Heat", cool: "Cool", auto: "Auto", heat_cool: "Auto", off: "Off", dry: "Dry", fan_only: "Fan" },
    action: { heating: "heating", cooling: "cooling", idle: "idle", off: "off", drying: "drying", fan: "fan" },
    now: (t) => `now ${t}°`, off_big: "Off",
    window_open: (n) => `${n} open`, open: "Open", closed: "Closed", leak: "LEAK!", dry: "Dry", co: "CO!", safe: "Safe",
    motion: "Motion", no_motion: "No motion", water_leak: "Water leak!", waterbox_full: "Water tank full",
    washer_alarm: "Washer: alarm", purifier: "Air purifier", manual: (p) => `Manual · ${p}%`, filter: "Filter",
    pm_unit: "PM2.5 µg/m³", feeder: "Pet feeder", feed_now: "Feed now", portions: (n) => (n === 1 ? "portion" : "portions"),
    feed_confirm: (n) => `Dispense ${n} ${n === 1 ? "portion" : "portions"}?`, litter: "Litter box", clean: "Clean",
    clean_confirm: "Start cleaning the litter box?", washer: "Washer", dryer: "Dryer",
    appl_offline: "Offline – unplugged or no Wi-Fi", min_left: "min left", empty_filter: "Clean the filter",
    loading_history: "Loading history…", no_history: "No history.", no_history_day: "No data from the last 24 h.",
    temperature: "Temperature", humidity: "Humidity", h24: "24 h ago", h18: "18 h", h12: "12 h", h6: "6 h", h0: "now",
    washer_st: { off: "Off", standby: "Standby", running: "Washing", paused: "Paused", alarm: "Alarm!" },
    dryer_st: { idle: "Idle", delay_start_waiting: "Delayed start", running: "Drying", anti_crease: "Anti-crease", finished: "Done" },
    feeder_st: { standby: "Ready", feeding: "Feeding…", feeding_complete: "Fed", fault: "Error" },
    litter_st: { standby: "Clean & ready", cleaning: "Cleaning…", working: "Working", full: "Full!", fault: "Error", caking: "Waiting to clean", occupied: "Cat inside", blocked: "Entrance blocked", off: "Off" },
    preset: { auto: "Auto", sleep: "Sleep", turbo: "Turbo", manual: "Manual" },
    aq_states: { excellent: "Excellent", good: "Good", moderate: "Moderate", poor: "Poor", very_poor: "Very poor" },
    dry_prog: { auto: "Auto", allergy_care: "Allergy care", refresh: "Refresh", sportswear: "Sportswear", towels: "Towels", time: "Timed", cotton: "Cotton", baby_care: "Baby care", synthetic: "Synthetics", wool: "Wool", delicates: "Delicates", quick_30: "Quick 30", shirts: "Shirts", bedding: "Bedding", down: "Down", eco: "Eco" },
    cold: "cold",
    printer: "3D printer", pr_model: "Model", pr_camera: "Camera", pr_layer: "Layer", pr_nozzle: "Nozzle", pr_bed: "Bed",
    pr_ends: (t) => `ends ${t}`, pr_left: "left", pr_pause: "Pause", pr_resume: "Resume", pr_stop: "Stop",
    pr_stop_confirm: "Stop the print? This cannot be undone.", pr_printing: (p) => `Printing ${p}%`, pr_failed: "Print failed!",
    pr_done: "Print done", pr_light: "Chamber light", pr_empty: "empty",
    pr_status: { running: "Printing", pause: "Paused", finish: "Done", failed: "Failed", idle: "Idle", prepare: "Preparing", slicing: "Slicing", init: "Starting", offline: "Offline", unknown: "—" },
    pr_stage: { heating_hotend: "Heating nozzle", heatbed_preheating: "Heating bed", auto_bed_leveling: "Bed levelling", changing_filament: "Changing filament", cleaning_nozzle_tip: "Cleaning nozzle", homing_toolhead: "Homing", filament_loading: "Loading filament", filament_unloading: "Unloading filament", inspecting_first_layer: "Checking first layer", calibrating_extrusion_flow: "Flow calibration", cooling_nozzle: "Cooling nozzle", paused_filament_runout: "Filament ran out!", paused_nozzle_clog: "Nozzle clogged!", paused_user: "Paused by user" },
    tv: "TV", tv_playing: "playing", washing: "Washing", drying: "Drying", clean_air: "Clean air", of_lights: "lights",
    // cats card
    cats_title: "Cat corner", cats_kicker: "Cat corner · live",
    scene_ok: "All good – clean and fed", scene_cleaning: "The litter box is cleaning itself…", scene_litter: (n) => `${n || "The cat"} is in the litter box`,
    scene_eating: (n) => `${n || "The cat"} is eating`, scene_full: "The litter bin is full – empty it", scene_problem: "Litter box problem – check it",
    scene_sleep: "Night mode – quiet", bin_full: "Bin full!", litter_problem: "Litter box problem", visits_today: "Visits today",
    cat_weight: "Cat weight", time_today: "Time today", last_portion: "Last meal", quick_feed: "Quick feed",
    quick_confirm: "Dispense a quick meal?", just_now: "just now", min_ago: (m) => `${m} min ago`, h_ago: (h) => `${h} h ago`,
  },
  de: {
    floor_up: "Etage höher", floor_down: "Etage tiefer", search: "Suchen", settings: "Einstellungen",
    tile_confirm: (name) => `Aktion für „${name}“ ausführen?`, tile_error: "Die Aktion konnte nicht ausgeführt werden.", card_error: "Diese Karte konnte nicht geladen werden.",
    heat_off_confirm: (name) => `„${name}“ ausschalten?`, heat_error: "Die Heizung konnte nicht geändert werden.", lower: "Niedriger", higher: "Höher",
    create_script: "Skript erstellen", create_script_help: "Öffnet den Skript-Editor von Home Assistant.",
    dn_auto: "Tag/Nacht: automatisch", dn_day: "Immer Tag", dn_night: "Immer Nacht",
    status_title: "Hausstatus", all_ok: "Alles in Ordnung", alarm_bang: "Alarm!",
    offline: (n) => `${n} ${n === 1 ? "Gerät" : "Geräte"} offline`,
    lights: "Lichter", lights_on: (n) => `${n} an`, all_off: "Alle aus",
    heating: "Heizung", heating_active: (n) => `${n} aktiv`, inactive: "Inaktiv",
    ventilation: "Lüftung", running: "Läuft", off_f: "Aus", no_data: "Keine Daten",
    security: "Sicherheit", air_quality: "Luftqualität", aq_good: "Gut", aq_moderate: "Mäßig", aq_unhealthy: "Ungesund", aq_bad: "Schlecht",
    off_short: "aus", heating_to: (t) => `heizt → ${t}°`, target: (t) => `Ziel ${t}°`, idle: "bereit",
    air: "Luft", purifier_off: "Aus", none: "Keine", toggle_power: "Ein-/ausschalten",
    energy: "Energie", home_sfx: "(Haus)", today: "Heute", cost_today: "Kosten heute",
    stale: "letzter Stand", stale_tip: "Der Wetterdienst antwortet gerade nicht",
    occupied: "belegt", free: "frei", n_on: (n) => `${n} an`,
    heatmap: "Wärmekarte", lights_on_title: "Eingeschaltete Lichter", heating_tag: "heizt",
    all_off_btn: "Alle ausschalten", all_on_btn: "Alle einschalten", open_room: "Raum öffnen",
    no_entity: "Entität fehlt", on_short: "an", detected: "erkannt", clear: "frei",
    no_devices: "Diesem Raum sind keine Geräte zugeordnet.",
    at_home: "innen", lights_count: (n) => (n === 1 ? "Licht" : "Lichter"), tap_return: "Tippen, um zurückzukehren",
    configure: "Füge in der Konfiguration ein Bild und Räume hinzu.",
    w: { "clear-night": "Klar", cloudy: "Bewölkt", exceptional: "Außergewöhnlich", fog: "Nebel", hail: "Hagel", lightning: "Gewitter", "lightning-rainy": "Gewitter mit Regen", partlycloudy: "Teils bewölkt", pouring: "Starkregen", rainy: "Regen", snowy: "Schnee", "snowy-rainy": "Schneeregen", sunny: "Sonnig", windy: "Windig", "windy-variant": "Windig" },
    alarm: { armed_home: "Scharf (zuhause)", armed_away: "Scharf", armed_night: "Scharf (Nacht)", armed_vacation: "Scharf (Urlaub)", armed_custom_bypass: "Scharf", disarmed: "Unscharf", arming: "Wird scharf…", pending: "Ausstehend…", triggered: "ALARM!" },
    media: { playing: "spielt", paused: "pausiert", buffering: "lädt", on: "an", idle: "bereit", off: "aus", standby: "Standby", unavailable: "offline" },
    tv: "TV", tv_playing: "läuft",
  },
  pl: {
    floor_up: "Piętro wyżej", floor_down: "Piętro niżej",
    nav_home: "Dom", nav_rooms: "Pomieszczenia", nav_energy: "Energia",
    search: "Szukaj", settings: "Ustawienia",
    create_script: "Utwórz skrypt HA",
    tile_confirm: (name) => `Wykonać akcję dla „${name}”?`,
    tile_error: "Nie udało się wykonać akcji kafelka.", card_error: "Nie udało się wczytać tej karty.",
    heat_off_confirm: (name) => `Wyłączyć „${name}”?`, heat_error: "Nie udało się zmienić ogrzewania.", lower: "Mniej", higher: "Więcej",
    create_script_help: "Otwiera edytor skryptów Home Assistanta. Aby dodać tutaj przycisk, skonfiguruj scenes w karcie.",
    dn_auto: "Dzień/noc: automatycznie", dn_day: "Wymuszony dzień", dn_night: "Wymuszona noc",
    status_title: "Status domu", all_ok: "Wszystko OK", alarm_bang: "Alarm!",
    offline: (n) => `${n} ${lhcPlPlural(n, "urządzenie", "urządzenia", "urządzeń")} offline`,
    lights: "Światła", lights_on: (n) => `${n} ${lhcPlPlural(n, "włączone", "włączone", "włączonych")}`, all_off: "Wszystkie wyłączone",
    heating: "Ogrzewanie", heating_active: (n) => `${n} ${lhcPlPlural(n, "aktywne", "aktywne", "aktywnych")}`, inactive: "Nieaktywne",
    ventilation: "Wentylacja", running: "Pracuje", off_f: "Wyłączona", no_data: "Brak danych",
    security: "Bezpieczeństwo", air_quality: "Jakość powietrza",
    aq_good: "Dobra", aq_moderate: "Umiarkowana", aq_unhealthy: "Niezdrowa", aq_bad: "Zła",
    off_short: "wył.", heating_to: (t) => `grzeje → ${t}°`, target: (t) => `cel ${t}°`, idle: "czuwa",
    air: "Powietrze", purifier_off: "Wyłączony", none: "Brak", toggle_power: "Włącz / wyłącz",
    energy: "Energia", home_sfx: "(dom)", today: "Dziś", cost_today: "Koszt dziś",
    stale: "ostatnie dane", stale_tip: "Serwis pogody chwilowo nie odpowiada",
    occupied: "zajęte", free: "wolne", n_on: (n) => `${n} wł.`,
    heatmap: "Mapa ciepła", lights_on_title: "Włączone światła", heating_tag: "grzeje",
    all_off_btn: "Zgaś wszystkie", all_on_btn: "Zapal wszystkie", open_room: "Otwórz pokój",
    no_entity: "brak encji", on_short: "wł.", detected: "wykryto", clear: "brak",
    no_devices: "Brak przypisanych urządzeń w tym pomieszczeniu.",
    at_home: "w domu", lights_count: (n) => lhcPlPlural(n, "światło", "światła", "świateł"), tap_return: "Dotknij, aby wrócić",
    configure: "Dodaj obraz i pokoje w konfiguracji karty – albo otwórz tryb kalibracji.",
    ed_title: "Kalibracja", ed_hint: "Przeciągaj plakietki, róg zmienia rozmiar. Wybierz pokój, żeby narysować jego obrys.",
    ed_shape: "Rysuj obrys", ed_focus: "Punkt przybliżenia", ed_screen: "Ekran TV", ed_undo: "Cofnij punkt", ed_done: "Zakończ",
    ed_copy: "Kopiuj YAML", ed_copied: "Skopiowano! Wklej do konfiguracji karty (rooms:)", ed_close: "Zamknij",
    ed_drawing: "Klikaj na obrazku, żeby dodawać punkty. Na koniec „Zakończ”.", ed_focus_hint: "Kliknij miejsce, które ma być przybliżane.",
    ed_yaml_manual: "Skopiuj YAML poniżej (Ctrl+C) i wklej do konfiguracji karty:",
    w: { "clear-night": "Bezchmurnie", cloudy: "Zachmurzenie", exceptional: "Nietypowo", fog: "Mgła", hail: "Grad", lightning: "Burza", "lightning-rainy": "Burza z deszczem", partlycloudy: "Częściowe zachmurzenie", pouring: "Ulewa", rainy: "Deszcz", snowy: "Śnieg", "snowy-rainy": "Deszcz ze śniegiem", sunny: "Słonecznie", windy: "Wietrznie", "windy-variant": "Wietrznie" },
    alarm: { armed_home: "Uzbrojone (w domu)", armed_away: "Uzbrojone", armed_night: "Uzbrojone (noc)", armed_vacation: "Uzbrojone (urlop)", armed_custom_bypass: "Uzbrojone", disarmed: "Rozbrojone", arming: "Uzbrajanie…", pending: "Oczekiwanie…", triggered: "ALARM!" },
    media: { playing: "odtwarza", paused: "pauza", buffering: "buforuje", on: "włączony", idle: "bezczynny", off: "wyłączony", standby: "czuwanie", unavailable: "offline" },
    rooms_title: "Pomieszczenia", home: "Dom", all_rooms: "Pomieszczenia",
    lights_n: (n) => `${n} ${lhcPlPlural(n, "światło", "światła", "świateł")}`, dark: "Ciemno", everything_ok: "Wszystko w porządku",
    sec_lights: "Światła", sec_climate: "Klimat", sec_media: "Multimedia", sec_devices: "Urządzenia", sec_sensors: "Czujniki", sec_chart: "Ostatnie 24 godziny",
    turn_off_all: "Zgaś wszystkie", turn_on_all: "Zapal wszystkie",
    st_on: "Włączone", st_off: "Wyłączone", st_running: "Pracuje", st_offline: "offline",
    warm: "Ciepłe", neutral: "Neutralne", cool: "Zimne",
    hvac: { heat: "Grzanie", cool: "Chłodzenie", auto: "Auto", heat_cool: "Auto", off: "Wył.", dry: "Osuszanie", fan_only: "Wiatrak" },
    action: { heating: "grzeje", cooling: "chłodzi", idle: "czuwa", off: "wyłączone", drying: "osusza", fan: "wentyluje" },
    now: (t) => `teraz ${t}°`, off_big: "Wył.",
    window_open: (n) => `${n} otwarte`, open: "Otwarte", closed: "Zamknięte", leak: "WYCIEK!", dry: "Sucho", co: "CZAD!", safe: "Bezpiecznie",
    motion: "Wykryto", no_motion: "Brak ruchu", water_leak: "Wyciek wody!", waterbox_full: "Pełny pojemnik",
    washer_alarm: "Pralka: alarm", purifier: "Oczyszczacz", manual: (p) => `Ręczny · ${p}%`, filter: "Filtr",
    pm_unit: "PM2.5 µg/m³", feeder: "Karmnik", feed_now: "Nakarm teraz", portions: (n) => lhcPlPlural(n, "porcja", "porcje", "porcji"),
    feed_confirm: (n) => `Podać ${n} ${lhcPlPlural(n, "porcję", "porcje", "porcji")}?`, litter: "Kuweta", clean: "Sprzątnij",
    clean_confirm: "Uruchomić sprzątanie kuwety?", washer: "Pralka", dryer: "Suszarka",
    appl_offline: "Offline – wyłączona z prądu lub Wi-Fi", min_left: "min do końca", empty_filter: "Wyczyść filtr",
    loading_history: "Wczytywanie historii…", no_history: "Brak historii.", no_history_day: "Brak danych z ostatniej doby.",
    temperature: "Temperatura", humidity: "Wilgotność", h24: "24 h temu", h18: "18 h", h12: "12 h", h6: "6 h", h0: "teraz",
    washer_st: { off: "Wyłączona", standby: "Czuwanie", running: "Pierze", paused: "Pauza", alarm: "Alarm!" },
    dryer_st: { idle: "Bezczynna", delay_start_waiting: "Opóźniony start", running: "Suszy", anti_crease: "Przeciw zagnieceniom", finished: "Gotowe" },
    feeder_st: { standby: "Gotowy", feeding: "Karmi…", feeding_complete: "Nakarmiony", fault: "Błąd" },
    litter_st: { standby: "Czysta, gotowa", cleaning: "Sprzątanie…", working: "Pracuje", full: "Pełna!", fault: "Błąd", caking: "Czeka na sprzątanie", occupied: "Kot w środku", blocked: "Wejście zablokowane", off: "Wyłączona" },
    preset: { auto: "Auto", sleep: "Sen", turbo: "Turbo", manual: "Ręczny" },
    aq_states: { excellent: "Doskonała", good: "Dobra", moderate: "Umiarkowana", poor: "Słaba", very_poor: "Bardzo słaba" },
    dry_prog: { auto: "Auto", allergy_care: "Antyalergiczny", refresh: "Odświeżanie", sportswear: "Sportowe", towels: "Ręczniki", time: "Czasowy", cotton: "Bawełna", baby_care: "Dziecięce", synthetic: "Syntetyki", wool: "Wełna", delicates: "Delikatne", quick_30: "Szybki 30", shirts: "Koszule", bedding: "Pościel", down: "Puch", eco: "Eco" },
    cold: "zimna",
    printer: "Drukarka 3D", pr_model: "Model", pr_camera: "Kamera", pr_layer: "Warstwa", pr_nozzle: "Dysza", pr_bed: "Stół",
    pr_ends: (t) => `koniec ${t}`, pr_left: "do końca", pr_pause: "Pauza", pr_resume: "Wznów", pr_stop: "Stop",
    pr_stop_confirm: "Przerwać wydruk? Tego nie da się cofnąć.", pr_printing: (p) => `Drukuje ${p}%`, pr_failed: "Wydruk nieudany!",
    pr_done: "Wydruk gotowy", pr_light: "Oświetlenie komory", pr_empty: "pusty",
    pr_status: { running: "Drukuje", pause: "Pauza", finish: "Gotowe", failed: "Błąd", idle: "Bezczynna", prepare: "Przygotowanie", slicing: "Przygotowanie pliku", init: "Start", offline: "Offline", unknown: "—" },
    pr_stage: { heating_hotend: "Nagrzewanie dyszy", heatbed_preheating: "Nagrzewanie stołu", auto_bed_leveling: "Poziomowanie stołu", changing_filament: "Zmiana filamentu", cleaning_nozzle_tip: "Czyszczenie dyszy", homing_toolhead: "Bazowanie", filament_loading: "Ładowanie filamentu", filament_unloading: "Wyładowanie filamentu", inspecting_first_layer: "Kontrola 1. warstwy", calibrating_extrusion_flow: "Kalibracja przepływu", cooling_nozzle: "Chłodzenie dyszy", paused_filament_runout: "Skończył się filament!", paused_nozzle_clog: "Zatkana dysza!", paused_user: "Wstrzymane" },
    tv: "TV", tv_playing: "gra", washing: "Pierze", drying: "Suszy", clean_air: "Czyste", of_lights: "świateł",
    cats_title: "Kocia strefa", cats_kicker: "Kocia strefa · na żywo",
    scene_ok: "Wszystko gra – czysto i pełna miska", scene_cleaning: "Kuweta się sprząta…", scene_litter: (n) => `${n || "Kot"} jest w kuwecie`,
    scene_eating: (n) => `${n || "Kot"} je`, scene_full: "Pojemnik kuwety pełny – opróżnij", scene_problem: "Problem z kuwetą – sprawdź",
    scene_sleep: "Tryb nocny – cisza", bin_full: "Pojemnik pełny!", litter_problem: "Problem z kuwetą", visits_today: "Wizyty dziś",
    cat_weight: "Waga kota", time_today: "Czas dziś", last_portion: "Ostatni posiłek", quick_feed: "Szybkie karmienie",
    quick_confirm: "Podać szybki posiłek?", just_now: "przed chwilą", min_ago: (m) => `${m} min temu`, h_ago: (h) => `${h} h temu`,
  },
};

function lhcLang(hass, cfg) {
  const l = String((cfg && cfg.language) || (hass && ((hass.locale && hass.locale.language) || hass.language)) || "en").slice(0, 2).toLowerCase();
  return LHC_I18N[l] ? l : "en";
}
function lhcT(lang, key, arg) {
  const v = (LHC_I18N[lang] && LHC_I18N[lang][key]) ?? LHC_I18N.en[key];
  if (typeof v === "function") return v(arg);
  return v ?? key;
}
function lhcMap(lang, group, key, fallback) {
  const g = (LHC_I18N[lang] && LHC_I18N[lang][group]) || LHC_I18N.en[group] || {};
  return Object.hasOwn(g, key) ? g[key] : fallback ?? key;
}

/* ---------- akcje (sceny) ----------
 * actions: [{ action: "light.turn_off", target: { entity_id: [...] }, data: {...} }]
 * data.temperature może być względna: "+1" / "-0.5" (liczona od obecnego celu termostatu).
 */
async function lhcRunActions(hass, actions) {
  for (const a of lhcArr(actions)) {
    const name = a.action || a.service || a.perform_action;
    if (!name || !name.includes(".")) continue;
    const [domain, service] = name.split(".");
    const data = { ...(a.data || a.service_data || {}) };
    const target = a.target ? { ...a.target } : undefined;
    if (typeof data.temperature === "string" && /^[+-]/.test(data.temperature)) {
      const ent = lhcArr((target && target.entity_id) || data.entity_id)[0];
      const st = ent && hass.states[ent];
      const base = Number(st && st.attributes.temperature);
      if (Number.isFinite(base)) {
        let v = base + parseFloat(data.temperature);
        const mn = st.attributes.min_temp, mx = st.attributes.max_temp;
        if (Number.isFinite(mn)) v = Math.max(mn, v);
        if (Number.isFinite(mx)) v = Math.min(mx, v);
        data.temperature = Math.round(v * 10) / 10;
      } else delete data.temperature;
    }
    await hass.callService(domain, service, data, target);
  }
}

function lhcNavigate(path) {
  history.pushState(null, "", path);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
}

/* ---------- prosty generator YAML (dla trybu kalibracji) ---------- */
function lhcScalar(x) {
  if (x === null || x === undefined) return "null";
  if (typeof x === "number" || typeof x === "boolean") return String(x);
  const s = String(x);
  const plain = /^[A-Za-z_/][\w.\-/+:#%]*( [\w.\-/+:#%]+)*$/.test(s) && !/:\s/.test(s) && !/^(true|false|null|yes|no|on|off)$/i.test(s);
  return plain ? s : JSON.stringify(s);
}
function lhcYaml(v, ind = 0) {
  const pad = "  ".repeat(ind);
  const flat = (o) => o && typeof o === "object" && !Array.isArray(o) && Object.values(o).every((y) => typeof y === "number");
  if (Array.isArray(v)) {
    return v.map((x) => {
      if (Array.isArray(x)) return `${pad}- [${x.map(lhcScalar).join(", ")}]`;
      if (x && typeof x === "object") return `${pad}- ${lhcYaml(x, ind + 1).trimStart()}`;
      return `${pad}- ${lhcScalar(x)}`;
    }).join("\n");
  }
  return Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => {
    if (Array.isArray(x)) {
      if (!x.length) return `${pad}${k}: []`;
      if (x.every((y) => y === null || typeof y !== "object")) return `${pad}${k}: [${x.map(lhcScalar).join(", ")}]`;
      return `${pad}${k}:\n${lhcYaml(x, ind + 1)}`;
    }
    if (flat(x)) return `${pad}${k}: {${Object.entries(x).map(([a, b]) => `${a}: ${b}`).join(", ")}}`;
    if (x && typeof x === "object") return `${pad}${k}:\n${lhcYaml(x, ind + 1)}`;
    return `${pad}${k}: ${lhcScalar(x)}`;
  }).join("\n");
}

/* czas pozostały (sensor w h / min / s) -> "1 h 12 min" */
function lhcDuration(st) {
  if (!st || LHC_BAD.includes(st.state)) return null;
  let v = Number(st.state);
  if (!Number.isFinite(v)) return null;
  const u = (st.attributes.unit_of_measurement || "min").toLowerCase();
  let m = u === "h" ? v * 60 : u === "s" ? v / 60 : u === "d" ? v * 1440 : v;
  m = Math.round(m);
  if (m <= 0) return null;
  const h = Math.floor(m / 60);
  return h ? `${h} h ${m % 60} min` : `${m} min`;
}
function lhcRemainingMin(st) {
  if (!st || LHC_BAD.includes(st.state)) return 0;
  const v = Number(st.state), u = (st.attributes.unit_of_measurement || "min").toLowerCase();
  return Number.isFinite(v) ? (u === "h" ? v * 60 : u === "s" ? v / 60 : v) : 0;
}


// Ready-made houses: `preset: <name>` gives the image + room positions; the user only adds entities.
// Geometry: chip [x,y,w,h], shape [[x,y]...], focus [x,y], glow [x,y,w,h], screen [[x,y]x4] – all in % of the image.
const LHC_PRESETS = {"2-bedrooms":{"rooms":[{"id":"upstairs","label":1,"chip":[2,10,16.2,7.6]},{"id":"downstairs","label":1,"chip":[2,50.1,16.4,7.7]},{"id":"bathroom","chip":[38.6,17.8,17.7,10.1],"shape":[[38,15],[39,9],[50,3.5],[57.5,6.5],[57.5,32],[52,37.5],[44,37.5],[41,30]]},{"id":"storage","chip":[56.3,13,14.9,7.2],"focus":[62,21]},{"id":"bedroom","chip":[17.8,31.5,16.4,10.7],"shape":[[2.5,24],[26,15],[38,15],[41,30],[44,37.5],[24,51],[2.5,43.5]],"glow":[21,30,34,26]},{"id":"kids","chip":[65.1,27.9,19.9,10.7],"shape":[[57.5,6.5],[70,10.5],[91,13.5],[96.5,17.5],[96.5,35.5],[78,44.5],[59,35.5],[57.5,32]]},{"id":"kitchen","chip":[18.8,53.9,17.3,10],"shape":[[55,40.5],[64,43.5],[78.5,45.5],[78,56],[73,62],[62,68.5],[52.5,64.5],[59.5,45]]},{"id":"wc","chip":[13.6,65.1,11.3,10],"shape":[[4.5,60],[18,55],[33,53],[33,66],[25.5,70],[25.5,89],[4.5,82.5]]},{"id":"hall","chip":[33.3,65.4,15,10.1],"shape":[[24,52],[40,45.5],[55,40.5],[59.5,45],[52.5,64.5],[48,72],[44,80],[48.5,88],[40,94],[30.5,88.5],[25.5,89],[25.5,70],[33,66],[33,53]]},{"id":"living","chip":[62.9,72,15.2,10.2],"focus":[71,67],"shape":[[44,80],[48,72],[52.5,64.5],[62,68.5],[73,62],[78,56],[78.5,45.5],[96.5,45],[96.5,76.5],[67,95.5]],"glow":[76,66,40,34],"screen":[[73.7,57.6],[84.3,62.2],[84.3,69.5],[73.7,64.8]]}]},"3-bedrooms":{"rooms":[{"id":"upstairs","label":1,"chip":[1,2,15,9]},{"id":"downstairs","label":1,"chip":[1,45,15,9]},{"id":"bedroom","chip":[12,27,15,13],"shape":[[4,24],[8,17],[29,10],[31,12],[35,36],[28,41],[21,48],[4,42]]},{"id":"bathroom","chip":[36,15,14,13],"shape":[[31,11],[44,6],[50,8],[51,33],[44,36],[36,37],[35,30]]},{"id":"kids","chip":[54,30,15,13],"shape":[[50,7],[58,5],[70,10],[73,36],[66,40],[52,38],[51,34]]},{"id":"guest","chip":[78,31,15,13],"shape":[[71,12],[79,10],[95,17],[95,37],[84,44],[76,42],[73,36]]},{"id":"wc","chip":[11,57,13,13],"shape":[[8,62],[20,54],[29,50],[30,66],[30,86],[23,90],[8,82]]},{"id":"hall","chip":[31,62,12,13],"shape":[[29,51],[36,47],[49,42],[50,58],[44,66],[41,77],[38,88],[30,88],[30,66]]},{"id":"kitchen","chip":[52,46,14,13],"shape":[[49,44],[56,41],[68,44],[68,58],[62,62],[50,59]]},{"id":"living","chip":[60,78,15,13],"shape":[[68,46],[81,45],[82,74],[60,92],[41,77],[44,66],[50,58],[62,62],[68,58]],"screen":[[64,57.5],[73,61.5],[72.5,67.5],[64,64]]}]},"basement":{"rooms":[{"id":"upstairs","label":1,"chip":[0.5,3,13,8]},{"id":"downstairs","label":1,"chip":[0.5,30,13,8]},{"id":"basement","label":1,"chip":[0.5,62,13,8]},{"id":"bedroom","chip":[14,22,14,11],"shape":[[11,19],[18,13],[39,8],[39,32],[33,37],[29,38],[11,33]]},{"id":"bathroom","chip":[41,13,13,11],"shape":[[39,8],[50,5],[57,9],[58,28],[50,30],[39,32]]},{"id":"kids","chip":[68,21,14,11],"shape":[[57,9],[62,10],[86,14],[88,29],[74,35],[58,30]]},{"id":"wc","chip":[15,46,13,11],"shape":[[12,45],[21,41],[35,38],[35,63],[29,66],[12,61]]},{"id":"hall","chip":[36,47,12,11],"shape":[[35,38],[40,33],[55,30],[57,33],[52,46],[45,50],[41,62],[45,66],[35,64]]},{"id":"kitchen","chip":[56,36,13,11],"shape":[[54,34],[65,34],[70,37],[70,46],[62,50],[54,46]]},{"id":"living","chip":[54,58,14,11],"shape":[[70,37],[89,35],[89,59],[68,70],[45,60],[48,55],[62,50],[70,46]],"screen":[[71.5,45],[80,48],[80,53],[71.5,50]]},{"id":"utility","chip":[25,69,14,10],"shape":[[14,68],[48,67],[48,95],[20,96],[14,93]]},{"id":"workshop","chip":[61,68,15,10],"shape":[[50,67],[73,65],[86,63],[87,92],[78,96],[50,95]]}]},"attic":{"rooms":[{"id":"attic","label":1,"chip":[0.5,12,13,8]},{"id":"upstairs","label":1,"chip":[0.5,36,13,8]},{"id":"downstairs","label":1,"chip":[0.5,62,13,8]},{"id":"attic_bedroom","chip":[28,15,14,10],"shape":[[16,27],[34,13],[50,3],[52,3],[52,27],[30,28]]},{"id":"attic_storage","chip":[57,16,15,10],"shape":[[52,3],[66,14],[86,26],[70,27],[52,27]]},{"id":"bedroom","chip":[16,34,14,11],"shape":[[11,31],[30,30],[39,30],[39,49],[28,55],[11,52]]},{"id":"bathroom","chip":[41,31,13,11],"shape":[[39,30],[57,30],[57,46],[50,48],[39,49]]},{"id":"kids","chip":[68,33,14,11],"shape":[[57,30],[89,30],[89,46],[73,53],[58,47]]},{"id":"wc","chip":[16,64,13,11],"shape":[[12,59],[18,57],[35,56],[35,84],[30,86],[12,81]]},{"id":"hall","chip":[37,68,12,11],"shape":[[35,56],[41,57],[55,50],[56,53],[53,64],[46,70],[43,80],[45,88],[35,86]]},{"id":"kitchen","chip":[55,55,13,11],"shape":[[54,54],[66,53],[70,56],[70,64],[64,66],[54,64]]},{"id":"living","chip":[52,82,14,11],"shape":[[70,56],[89,53],[89,79],[68,92],[44,79],[48,72],[64,66],[70,64]],"screen":[[70,63.5],[79,66.5],[79,72],[70,69]]}]},"3-bedrooms-basement":{"rooms":[{"id":"upstairs","label":1,"chip":[0.5,2,13,8]},{"id":"downstairs","label":1,"chip":[0.5,37,13,8]},{"id":"basement","label":1,"chip":[0.5,70,12,8]},{"id":"bedroom","chip":[13,24,14,10.5],"shape":[[5,21],[10,17],[30,13],[35,34],[30,38],[21,45],[5,38]]},{"id":"bathroom","chip":[37,15,13,10.5],"shape":[[30,13],[46,8],[50,10],[51,34],[44,36],[36,35],[35,34]]},{"id":"kids","chip":[55,24,14,10.5],"shape":[[50,9],[52,9],[70,14],[71,35],[64,37],[51,34]]},{"id":"guest","chip":[78,27,14,10.5],"shape":[[70,14],[80,13],[95,20],[95,33],[84,42],[72,39],[71,35]]},{"id":"wc","chip":[12,51,13,10.5],"shape":[[8,50],[17,45],[30,44],[30,71],[22,72],[8,66]]},{"id":"hall","chip":[31,47,12,10.5],"shape":[[30,44],[34,42],[48,39],[49,45],[44,53],[42,60],[41,66],[38,72],[30,72],[30,60]]},{"id":"kitchen","chip":[50,42,13,10.5],"shape":[[47,40],[56,40],[64,42],[64,51],[57,55],[49,54],[48,46]]},{"id":"living","chip":[60,62,14,10.5],"shape":[[64,42],[92,42],[92,63],[86,66],[61,74],[42,68],[42,60],[44,55],[57,56],[64,52]],"screen":[[65.3,49.5],[74.5,53],[74,59],[65,56]]},{"id":"utility","chip":[27,73,14,9],"shape":[[11,72],[47,72],[47,96],[13,96],[11,92]]},{"id":"workshop","chip":[60,73,15,9],"shape":[[47,73],[85,70],[85,95],[78,97],[47,96]]}]},"3-bedrooms-attic":{"rooms":[{"id":"attic","label":1,"chip":[0.5,14,12,8]},{"id":"upstairs","label":1,"chip":[0.5,40,13,8]},{"id":"downstairs","label":1,"chip":[0.5,66,13,8]},{"id":"attic_bedroom","chip":[30,22,14,9.5],"shape":[[13,34],[28,22],[50,4],[51,4],[51,34]]},{"id":"attic_storage","chip":[57,20,14,9.5],"shape":[[51,4],[70,18],[89,34],[51,34]]},{"id":"bedroom","chip":[14,43,14,10.5],"shape":[[6,38],[34,37],[35,55],[30,58],[21,66],[6,59]]},{"id":"bathroom","chip":[36,40,13,10.5],"shape":[[35,37],[50,37],[51,55],[44,57],[36,57],[35,55]]},{"id":"kids","chip":[55,45,14,10.5],"shape":[[50,37],[70,37],[71,57],[64,60],[51,56]]},{"id":"guest","chip":[78,45,14,10.5],"shape":[[70,37],[95,37],[95,57],[84,64],[72,60],[71,57]]},{"id":"wc","chip":[11,72,13,10.5],"shape":[[8,68],[18,66],[30,64],[30,92],[24,96],[8,88]]},{"id":"hall","chip":[30,66,12,10.5],"shape":[[30,64],[34,63],[48,60],[49,66],[44,74],[42,82],[42,90],[36,96],[30,93]]},{"id":"kitchen","chip":[50,61,13,10.5],"shape":[[47,61],[56,61],[64,63],[64,71],[57,75],[49,74],[48,66]]},{"id":"living","chip":[52,80,14,10.5],"shape":[[64,63],[92,63],[92,84],[86,88],[60,99],[42,90],[42,82],[44,75],[57,76],[64,72]],"screen":[[63,70.5],[72,74],[72,81],[63,77.5]]}]},"basement-attic":{"rooms":[{"id":"attic","label":1,"chip":[0.5,9,13,6]},{"id":"upstairs","label":1,"chip":[0.5,29,13,6]},{"id":"downstairs","label":1,"chip":[0.5,51,13,6]},{"id":"basement","label":1,"chip":[0.5,73,13,6]},{"id":"attic_bedroom","chip":[28,16,16,7],"shape":[[3,27],[25,13],[50,3],[50,27]]},{"id":"attic_storage","chip":[58,13,16,7],"shape":[[50,3],[75,14],[97,27],[50,27]]},{"id":"bedroom","chip":[14,37,16,7],"shape":[[5,28],[38,28],[38,44],[33,46],[22,53],[5,47]]},{"id":"bathroom","chip":[42,35,16,7],"shape":[[38,28],[64,28],[64,43],[56,45],[44,46],[38,44]]},{"id":"kids","chip":[72,33,16,7],"shape":[[64,28],[94,28],[94,46],[80,50],[64,44]]},{"id":"wc","chip":[9,58,15,7],"shape":[[5,52],[18,51],[30,50],[30,74],[22,76],[5,70]]},{"id":"hall","chip":[33,54,15,7],"shape":[[30,50],[35,50],[50,47],[50,53],[45,58],[42,62],[42,72],[36,75],[30,74]]},{"id":"kitchen","chip":[51,50,16,7],"shape":[[50,48],[66,50],[70,52],[70,58],[62,60],[52,61],[50,56]]},{"id":"living","chip":[50,66,16,7],"shape":[[70,50],[95,50],[95,70],[66,78],[44,72],[44,63],[52,62],[62,61],[70,59]],"screen":[[72,57.5],[84,60],[84,66.5],[72,64]]},{"id":"utility","chip":[22,76,16,7],"shape":[[6,75],[49,75],[49,95],[13,96],[6,94]]},{"id":"workshop","chip":[60,76,16,7],"shape":[[49,75],[94,74],[94,94],[86,96],[49,95]]}]},"3-bedrooms-basement-attic":{"rooms":[{"id":"attic","label":1,"chip":[0.5,9,13,6]},{"id":"upstairs","label":1,"chip":[0.5,30,13,6]},{"id":"downstairs","label":1,"chip":[0.5,51,13,6]},{"id":"basement","label":1,"chip":[0.5,72,13,6]},{"id":"attic_bedroom","chip":[28,17,16,7],"shape":[[3,28],[25,15],[50,4],[50,28]]},{"id":"attic_storage","chip":[58,13,16,7],"shape":[[50,4],[75,16],[97,28],[50,28]]},{"id":"bedroom","chip":[12,37,16,7],"shape":[[4,30],[36,30],[37,45],[32,47],[22,53],[4,47]]},{"id":"bathroom","chip":[37,33,16,7],"shape":[[36,30],[53,30],[53,44],[46,46],[37,45]]},{"id":"kids","chip":[55,39,16,7],"shape":[[53,30],[72,30],[72,44],[66,47],[54,44]]},{"id":"guest","chip":[78,36,16,7],"shape":[[72,30],[96,30],[96,46],[85,50],[74,47],[72,44]]},{"id":"wc","chip":[9,58,15,7],"shape":[[5,53],[18,52],[29,51],[29,72],[22,74],[5,68]]},{"id":"hall","chip":[32,53,15,7],"shape":[[29,51],[34,50],[50,47],[50,52],[45,57],[42,62],[42,71],[36,74],[29,72]]},{"id":"kitchen","chip":[50,51,16,7],"shape":[[49,49],[64,50],[67,51],[67,57],[60,59],[50,59],[48,54]]},{"id":"living","chip":[48,66,16,7],"shape":[[67,51],[95,49],[95,66],[62,75],[42,70],[42,63],[50,60],[60,60],[67,58]],"screen":[[66,56.5],[75.5,59.5],[75.5,65],[66,62]]},{"id":"utility","chip":[22,75,16,7],"shape":[[6,73],[46,73],[46,95],[11,96],[6,94]]},{"id":"workshop","chip":[60,74,16,7],"shape":[[47,73],[94,72],[94,94],[86,96],[47,95]]}]}};
LHC_PRESETS["home"] = {"rooms":[{"id":"kitchen","chip":[12.7,12.0,15,6.4],"shape":[[10.6,4.5],[29.5,4.3],[30.1,25.6],[12.2,26.0],[10.4,25.4]]},{"id":"storage","chip":[29.8,13.3,13.5,6.4],"shape":[[32.4,6.2],[40.1,6.3],[40.7,20.2],[38.5,25.6],[34.0,25.6],[32.4,24.7]]},{"id":"bedroom","chip":[54.9,18.1,16,6.4],"shape":[[40.3,6.5],[75.3,6.0],[80.8,23.8],[51.1,25.1],[46.8,25.4],[46.2,21.3],[40.3,20.2]]},{"id":"bathroom","chip":[60.8,30.4,16,6.4],"shape":[[56.6,26.9],[70.0,26.4],[81.2,26.2],[83.2,38.2],[59.2,39.2],[57.2,38.2],[56.0,32.3]]},{"id":"kids","chip":[62.8,44.0,16,6.4],"shape":[[58.2,42.4],[84.2,41.4],[85.2,50.2],[59.2,51.5],[57.0,49.2]]},{"id":"hall","chip":[22.7,29.1,13.5,6.4],"shape":[[12.0,28.2],[21.1,27.9],[29.5,29.8],[46.2,28.6],[54.3,27.9],[54.7,35.3],[53.9,41.4],[55.1,45.3],[54.7,51.7],[47.2,52.7],[39.5,53.2],[38.2,51.7],[38.0,37.0],[34.0,35.8],[12.4,35.4]]},{"id":"living","chip":[46.8,76.7,16.5,6.4],"shape":[[39.5,53.4],[54.3,52.9],[59.0,55.5],[84.8,55.0],[88.7,85.3],[73.0,86.3],[72.4,89.7],[60.6,89.9],[42.3,89.7],[39.7,88.5]],"glow":[84.6,75.4,44,30],"screen":[[83.5,71.4],[85.6,71.0],[86.9,78.5],[84.6,79.3]]}]};
const LHC_ROOM_META = {
  upstairs: ["mdi:stairs-up", "Upstairs", "Piętro", "Obergeschoss"], downstairs: ["mdi:home-floor-0", "Ground floor", "Parter", "Erdgeschoss"],
  basement: ["mdi:home-floor-negative-1", "Basement", "Piwnica", "Keller"], attic: ["mdi:home-roof", "Attic", "Poddasze", "Dachgeschoss"],
  bedroom: ["mdi:bed-outline", "Bedroom", "Sypialnia", "Schlafzimmer"], bathroom: ["mdi:shower-head", "Bathroom", "Łazienka", "Bad"],
  kids: ["mdi:teddy-bear", "Kids room", "Pokój dziecka", "Kinderzimmer"], guest: ["mdi:bed-queen-outline", "Guest room", "Pokój gościnny", "Gästezimmer"],
  storage: ["mdi:package-variant-closed", "Storage", "Garderoba", "Abstellraum"], wc: ["mdi:toilet", "WC", "WC", "WC"],
  hall: ["mdi:walk", "Hall", "Korytarz", "Flur"], kitchen: ["mdi:chef-hat", "Kitchen", "Kuchnia", "Küche"], living: ["mdi:sofa-outline", "Living room", "Salon", "Wohnzimmer"],
  utility: ["mdi:water-boiler", "Utility room", "Kotłownia", "Hauswirtschaftsraum"], workshop: ["mdi:hammer-wrench", "Workshop", "Warsztat", "Werkstatt"],
  attic_bedroom: ["mdi:bed-outline", "Bedroom 2", "Sypialnia 2", "Schlafzimmer 2"], attic_storage: ["mdi:archive-outline", "Storage", "Schowek", "Speicher"],
};
const LHC_PRESET_CDN = "./houses/"; // pictures ship with the panel; nothing is loaded from the internet

// Picture of a preset: own `image`, else the `image_base` folder.
function lhcPresetImage(cfg) {
  if (cfg.image) return cfg.image;
  const base = cfg.image_base ? String(cfg.image_base).replace(/\/?$/, "/") : LHC_PRESET_CDN;
  return base + cfg.preset + ".webp";
}

// Returns a full config: preset rooms (in preset order) merged with the user's rooms by id.
// User keys win; `hide: true` removes a preset room; unknown ids with their own `chip` are appended as custom rooms.
function lhcApplyPreset(cfg, lang) {
  if (!cfg || !cfg.preset) return cfg;
  const p = LHC_PRESETS[cfg.preset];
  if (!p) throw new Error(`Unknown preset "${cfg.preset}". Available: ${Object.keys(LHC_PRESETS).join(", ")}`);
  const li = lang === "pl" ? 2 : lang === "de" ? 3 : 1;
  const user = {}; lhcArr(cfg.rooms).forEach((r) => { if (r && r.id) user[String(r.id)] = r; });
  const rooms = [];
  p.rooms.forEach((g) => {
    const u = user[g.id] || {}; delete user[g.id];
    if (u.hide) return;
    const m = LHC_ROOM_META[g.id] || ["mdi:home-outline", g.id, g.id];
    const r = { id: g.id, name: m[li] || m[1], icon: m[0], chip: { x: g.chip[0], y: g.chip[1], w: g.chip[2], h: g.chip[3] } };
    if (g.label) r.label = true;
    if (g.shape) r.shape = g.shape;
    if (g.focus) r.focus = { x: g.focus[0], y: g.focus[1] };
    const o = { ...r, ...u };
    if (u.tv) {
      const tv = Array.isArray(u.tv) || typeof u.tv === "string" ? { entities: u.tv } : u.tv;
      const gl = g.glow ? { x: g.glow[0], y: g.glow[1], w: g.glow[2], h: g.glow[3] } : undefined;
      o.tv = { ...(gl ? { glow: gl } : {}), ...(g.screen ? { screen: g.screen } : {}), ...tv };
    }
    rooms.push(o);
  });
  // Extra rooms need their own position (chip) – otherwise they are not in this picture.
  Object.values(user).forEach((u) => { if (!u.hide && (u.chip || u.x != null)) rooms.push(u); });
  return { ...cfg, image: lhcPresetImage(cfg), rooms };
}


/* ---------- Living House Card – 3D house dashboard ----------
 * type: custom:living-house-card
 */
const LHC_BASE_W = 1480;
const LHC_BASE_H = 820;
// Smaller canvas for small landscape tablets (e.g. 7"): narrower panels, so everything is scaled down less.
const LHC_COMPACT_W = 1180;
const LHC_COMPACT_H = 680;

const LHC_DEFAULTS = {
  image: null,
  title: "Living House",
  subtitle: "Smart Home",
  location: null,
  weather: null,
  weather_fallback_temperature: null,
  sun: "sun.sun",
  alarm: null,
  ventilation: null,
  purifier: null,
  purifier_name: null,
  pm25: null,
  energy: null,          // { power, today, cost, currency }
  printer: null,         // { status, progress, remaining, page }
  main_thermostat: null,
  heating: [],
  nav: null,
  rooms_page: null,
  scenes: [],
  side_panels: {},
  rooms: [],
  fit: true,
  scroll_floors: "auto", // tall houses: show bigger + ▲▼ floor arrows (auto | true | false)
  tilt: true,
  zoom: 2.1,
  weather_fx: true,
  heatmap_range: [16, 26],
  screensaver_minutes: 0,
  editor: true,
};

const LHC_WEATHER_ICON = {
  "clear-night": ["mdi:weather-night", "#b9c7ff"], cloudy: ["mdi:weather-cloudy", "#cfdcf2"], exceptional: ["mdi:alert-circle-outline", "#ffb36a"],
  fog: ["mdi:weather-fog", "#cfdcf2"], hail: ["mdi:weather-hail", "#cfe6ff"], lightning: ["mdi:weather-lightning", "#ffd75e"],
  "lightning-rainy": ["mdi:weather-lightning-rainy", "#ffd75e"], partlycloudy: ["mdi:weather-partly-cloudy", "#ffc94a"],
  pouring: ["mdi:weather-pouring", "#7fb6ff"], rainy: ["mdi:weather-rainy", "#7fb6ff"], snowy: ["mdi:weather-snowy", "#e8f2ff"],
  "snowy-rainy": ["mdi:weather-snowy-rainy", "#cfe6ff"], sunny: ["mdi:weather-sunny", "#ffc94a"], windy: ["mdi:weather-windy", "#cfdcf2"],
  "windy-variant": ["mdi:weather-windy-variant", "#cfdcf2"],
};
const LHC_ALARM_COLOR = { triggered: "#f87171", arming: "#facc15", pending: "#facc15", disarmed: "#94a3b8" };
const LHC_CLOUD = { cloudy: 0.85, partlycloudy: 0.6, rainy: 0.85, pouring: 0.95, "lightning-rainy": 0.95, lightning: 0.8, fog: 0.9, snowy: 0.75, "snowy-rainy": 0.85, hail: 0.85, windy: 0.35, "windy-variant": 0.55, exceptional: 0.5 };
const LHC_RAIN = { rainy: 130, pouring: 260, "lightning-rainy": 200, "snowy-rainy": 80, hail: 90 };
const LHC_SNOW = { snowy: 110, "snowy-rainy": 60 };
const LHC_STARS = { "clear-night": 1, sunny: 1, partlycloudy: 0.55, windy: 0.7, "windy-variant": 0.4, cloudy: 0.12, exceptional: 0.5 };
// Below this star opacity the sky is too bright to see them, so the canvas loop stops.
const LHC_STARS_MIN = 0.05;
const LHC_DN = ["auto", "day", "night"];
const LHC_DN_ICON = { auto: "mdi:theme-light-dark", day: "mdi:weather-sunny", night: "mdi:weather-night" };

class LivingHouseCard extends HTMLElement {
  // Names of the rooms in the ready-made houses, for HausPanel's setup dialog.
  static roomName(id, lang) { const m = LHC_ROOM_META[id] || []; return m[lang === "de" ? 3 : lang === "pl" ? 2 : 1] || m[1] || id; }
  static getStubConfig() {
    return { preset: "2-bedrooms", title: "Living House", weather: "weather.home", rooms: [] };
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._raw = { ...LHC_DEFAULTS, ...config };
    this._cfg = lhcApplyPreset(this._raw, this._lang || lhcLang(this._hass, this._raw));
    this._normalize();
    this._cards = null;
    this._room = null;
    const ls = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
    this._scene = ls("lhc-scene", "");
    this._dn = ls("lhc-dn", "auto");
    this._heatmap = ls("lhc-heatmap", "0") === "1";
    this._trackedList = null;
    if (this._root) this._build();
  }
  _save(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  _t(k, a) { return lhcT(this._lang || "en", k, a); }

  /* config -> wewnętrzna struktura pokoi */
  _normalize() {
    const c = this._cfg;
    const rooms = [], lights = {}, weights = {}, page = {};
    lhcArr(c.rooms).forEach((r, i) => {
      const id = String(r.id || `room${i + 1}`);
      const chip = r.chip || { x: r.x, y: r.y, w: r.w, h: r.h };
      const o = {
        id, name: r.name || id, icon: r.icon || (r.label ? "mdi:layers-outline" : "mdi:home-outline"), label: !!r.label,
        x: Number(chip.x) || 0, y: Number(chip.y) || 0, w: Number(chip.w) || 14, h: Number(chip.h) || 8,
      };
      if (o.label) { rooms.push(o); return; }
      const t = r.temperature;
      if (t) { if (String(t).startsWith("climate.")) o.climateTemp = t; else o.temp = t; }
      if (r.humidity) { if (r.humidity_on_chip === false) o.humExtra = r.humidity; else o.hum = r.humidity; }
      o.heat = lhcArr(r.heating);
      o.presence = r.presence || null;
      const L = lhcArr(r.lights).map((x) => (typeof x === "string" ? { entity: x } : x)).filter((x) => x && x.entity);
      lights[id] = L.map((x) => x.entity);
      L.forEach((x) => { if (x.weight != null) weights[x.entity] = Number(x.weight); });
      o.bulbIcon = !!r.icon_follows_light;
      o.shape = Array.isArray(r.shape) && r.shape.length > 2 ? r.shape : null;
      o.glow = r.glow || (o.shape ? this._bbox(o.shape) : null);
      o.focus = r.focus || null;
      if (r.tv) {
        const tv = r.tv;
        const g = tv.glow || o.glow || { x: o.x + o.w / 2, y: o.y + o.h / 2, w: 20, h: 16 };
        o.tv = { ids: lhcArr(tv.entities || tv.entity), x: g.x, y: g.y, w: g.w, h: g.h, screen: Array.isArray(tv.screen) && tv.screen.length > 2 ? tv.screen : null };
      }
      o.wc = !!o.presence && !o.temp && !o.climateTemp;
      o.lightsLine = !o.temp && !o.climateTemp && !o.presence && lights[id].length > 0;
      o.entities = r.entities
        ? lhcArr(r.entities).map((e) => (typeof e === "string" ? [e, null] : [e.entity, e.name || null])).filter((e) => e[0])
        : lhcUniq([...lights[id], o.temp, o.climateTemp, o.hum || o.humExtra, ...o.heat, o.presence, ...(o.tv ? o.tv.ids.slice(0, 1) : [])]).map((e) => [e, null]);
      if (r.page) page[id] = r.page;
      rooms.push(o);
    });
    this._rooms = rooms;
    this._lights = lights;
    this._weights = weights;
    this._roomPage = page;
    this._allLights = lhcUniq(Object.values(lights).flat());
    this._heatingList = lhcArr(c.heating).map((h) => (typeof h === "string" ? { entity: h } : h)).filter((h) => typeof h?.entity === "string");
    this._scenes = lhcArr(c.scenes).map((s, i) => ({ id: s.id || `scene${i + 1}`, ...s }));
    this._sideEntities = {};
    for (const side of ["left", "right", "heating"]) {
      this._sideEntities[side] = lhcArr(c.side_panels?.[side])
        .map((item) => typeof item === "string" ? { entity: item } : item)
        .filter((item) => item && (typeof item.entity === "string" || typeof item.camera === "string" || lhcIsCard(item.card) || item.tap_action?.action === "navigate"));
    }
    const e = c.energy || {};
    this._energy = typeof e === "string" ? { power: e } : e;
  }
  _bbox(pts) {
    const xs = pts.map((p) => Number(p[0])), ys = pts.map((p) => Number(p[1]));
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) * 0.9, h: (y1 - y0) * 0.9 };
  }
  _navItems() {
    if (Array.isArray(this._cfg.nav)) return this._cfg.nav;
    const n = [{ name: this._t("nav_home"), icon: "mdi:home-outline", active: true }];
    if (this._cfg.rooms_page) n.push({ name: this._t("nav_rooms"), icon: "mdi:floor-plan", navigate: this._cfg.rooms_page });
    if (this._energy.power) n.push({ name: this._t("nav_energy"), icon: "mdi:lightning-bolt-outline", navigate: "/energy" });
    return n;
  }

  getCardSize() { return 14; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }

  connectedCallback() {
    this._onResize = this._onResize || (() => this._fit());
    this._onKey = this._onKey || ((e) => { if (e.key === "Escape" && this._room) this._closePop(); });
    window.addEventListener("resize", this._onResize);
    window.addEventListener("keydown", this._onKey);
    if (!this._ro && window.ResizeObserver) {
      this._ro = new ResizeObserver(() => {
        const w = this.clientWidth;
        if (w !== this._lastW && this._root) { this._lastW = w; this._fit(); }
      });
    }
    if (this._ro) this._ro.observe(this);
    if (!this._io && window.IntersectionObserver) {
      // Pause the weather canvas while the card is scrolled away or on a hidden view.
      this._io = new IntersectionObserver((entries) => {
        this._offscreen = !entries[entries.length - 1].isIntersecting;
        if (this._offscreen) { cancelAnimationFrame(this._fxRaf); this._fxRaf = 0; } else this._startFx();
      });
    }
    if (this._io) this._io.observe(this);
    requestAnimationFrame(() => this._fit());
    this._onActivity = this._onActivity || (() => { if (!this._saverOn) this._armSaver(); });
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach((ev) => window.addEventListener(ev, this._onActivity, { passive: true }));
    this._armSaver();
    if (this._root) this._startFx();
  }
  disconnectedCallback() {
    window.removeEventListener("resize", this._onResize);
    window.removeEventListener("keydown", this._onKey);
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach((ev) => window.removeEventListener(ev, this._onActivity));
    if (this._ro) this._ro.disconnect();
    if (this._io) this._io.disconnect();
    clearTimeout(this._saverT); clearInterval(this._clockI); clearTimeout(this._boltT);
    cancelAnimationFrame(this._fxRaf); this._fxRaf = 0;
  }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    const lang = lhcLang(hass, this._cfg);
    const langChanged = lang !== this._lang;
    if (langChanged) {
      this._lang = lang;
      if (this._raw && this._raw.preset) { this._cfg = lhcApplyPreset(this._raw, lang); this._normalize(); this._trackedList = null; }
    }
    if (!this._root || langChanged) this._build();
    else if (!old || this._changed(old, hass)) this._update();
    if (this._cards) Object.values(this._cards).forEach((c) => { if (c.el) c.el.hass = hass; });
    const now = Date.now();
    if (this._energy.power && (!this._histAt || now - this._histAt > 5 * 60 * 1000)) {
      this._histAt = now;
      this._loadHistory();
    }
  }

  /* ---------- helpers ---------- */
  _tracked() {
    if (this._trackedList) return this._trackedList;
    const c = this._cfg, e = this._energy;
    const pr = c.printer || {};
    const ids = new Set([pr.status, pr.progress, pr.remaining, c.weather, c.weather_fallback_temperature, c.sun, c.alarm, c.ventilation, c.purifier, c.pm25, e.power, e.today, e.cost, c.main_thermostat, ...this._allLights]);
    this._heatingList.forEach((h) => ids.add(h.entity));
    Object.values(this._sideEntities).flat().forEach(({ entity }) => ids.add(entity));
    this._rooms.forEach((r) => {
      [r.temp, r.hum, r.humExtra, r.climateTemp, r.presence, ...(r.heat || []), ...((r.tv && r.tv.ids) || [])].forEach((x) => x && ids.add(x));
      (r.entities || []).forEach((x) => ids.add(x[0]));
    });
    ids.delete(null); ids.delete(undefined);
    this._trackedList = [...ids];
    return this._trackedList;
  }
  _changed(a, b) { return this._tracked().some((id) => a.states[id] !== b.states[id]); }
  _s(id) { return id ? this._hass.states[id] : undefined; }
  _ok(id) { const s = this._s(id); return !!s && !LHC_BAD.includes(s.state); }
  _on(id) { const s = this._s(id); return !!s && s.state === "on"; }
  _num(v, d = 1) { const n = Number(v); return v !== null && v !== "" && v !== undefined && Number.isFinite(n) ? n.toFixed(d) : "—"; }
  _val(id, d = 1) { return this._ok(id) ? this._num(this._s(id).state, d) : "—"; }
  _heating(id) { const s = this._s(id); return !!s && s.attributes.hvac_action === "heating"; }
  _name(id, name) { return name || (this._s(id) && this._s(id).attributes.friendly_name) || id; }
  _time(iso) {
    if (!iso) return "—";
    try { return new Date(iso).toLocaleTimeString(this._lang === "pl" ? "pl-PL" : undefined, { hour: "2-digit", minute: "2-digit", timeZone: this._hass.config.time_zone }); } catch (e) { return "—"; }
  }
  _icon(i, extra = "") { return `<ha-icon icon="${lhcEsc(i)}" ${extra}></ha-icon>`; }
  _roomTemp(r) {
    if (r.temp) return this._val(r.temp);
    if (r.climateTemp) { const s = this._s(r.climateTemp); return this._num(s && s.attributes.current_temperature); }
    return null;
  }
  _roomTempNum(r) { const t = this._roomTemp(r); return t === null || t === "—" ? NaN : Number(t); }
  _focus(r) { return r.focus || (r.glow ? { x: r.glow.x, y: r.glow.y } : { x: r.x + r.w / 2, y: r.y + r.h / 2 }); }
  _isAdmin() { return !!(this._hass && this._hass.user && this._hass.user.is_admin); }

  /* ---------- skalowanie do okna ---------- */
  _fit() {
    const outer = this._root && this._root.querySelector(".outer");
    if (!outer) return;
    const w = this.clientWidth || this.getBoundingClientRect().width;
    const top = Math.max(0, this.getBoundingClientRect().top + (window.scrollY || 0));
    const h = this.hostHeight ? this.hostHeight() : window.innerHeight - top;
    // Big screens always fit; smaller ones fit when they are landscape (a 7" tablet lying down).
    const fit = !!this._cfg.fit && ((w >= 900 && h >= 420) || (w >= 600 && h >= 330 && w >= h * 1.15));
    const zFull = Math.min(w / LHC_BASE_W, h / LHC_BASE_H);
    const compact = fit && zFull < 0.8;
    outer.classList.toggle("fit", fit);
    outer.classList.toggle("fluid", !fit);
    outer.classList.toggle("compact", compact);
    if (fit) {
      const z = compact ? Math.min(w / LHC_COMPACT_W, h / LHC_COMPACT_H) : zFull;
      outer.style.height = `${h}px`;
      outer.style.setProperty("--z", z.toFixed(4));
      requestAnimationFrame(() => this._fitStatus());
    } else {
      outer.style.height = "";
      outer.style.removeProperty("--z");
    }
    this._layoutTall(fit);
    this._applyZoom();
  }

  /* ---------- tall houses (basement + attic): bigger view, ▲▼ moves one floor ---------- */
  _layoutTall(fit) {
    const st = this._el && this._el("stage"), house = st && this._el("house");
    if (!house) return;
    const m = this._cfg.scroll_floors;
    const tall = fit && !this._edit && (m === true || (m !== false && this._ratio && this._ratio < 1.05));
    st.classList.toggle("tall", !!tall);
    if (!tall) { house.style.top = ""; this._floors = null; this._panFloor(0); return; }
    if (!this._wheelOn) this._setupFloorInput(st);
    requestAnimationFrame(() => {
      const sh = st.clientHeight, hh = house.offsetHeight, max = Math.max(0, hh - sh);
      const ys = this._rooms.filter((r) => r.label).map((r) => r.y).sort((a, b) => a - b);
      let t = ys.length ? ys.map((y) => Math.min(max, Math.max(0, (y / 100) * hh - sh * 0.05)))
        : Array.from({ length: Math.ceil(max / (sh * 0.6)) + 1 }, (_, i) => Math.min(max, i * sh * 0.6));
      if (t.length) t[0] = 0; // first stop always shows the roof
      t = t.filter((v, i) => i === 0 || v - t[i - 1] > 24);
      if (t.length && max - t[t.length - 1] > 24) t.push(max);
      this._floors = t.length > 1 ? t : null;
      this._panFloor(0);
    });
  }
  _panFloor(step) {
    const st = this._el && this._el("stage"), house = st && this._el("house");
    if (!house) return;
    const up = this._el("fup") || st.querySelector(".fnav.up"), dn = st.querySelector(".fnav.down");
    if (!this._floors) { up.hidden = dn.hidden = true; ["--vtop", "--vh", "--vy"].forEach((k) => house.style.removeProperty(k)); return; }
    const n = this._floors.length;
    this._floorIx = Math.max(0, Math.min(n - 1, (this._floorIx || 0) + step));
    const px = this._floors[this._floorIx], hh = house.offsetHeight, sh = st.clientHeight;
    this._panPx = px;
    house.style.top = `${-px}px`;
    house.style.setProperty("--vtop", `${(px / hh) * 100}%`);
    house.style.setProperty("--vh", `${(sh / hh) * 100}%`);
    house.style.setProperty("--vy", `${((px + sh / 2) / hh) * 100}%`);
    up.hidden = this._floorIx === 0;
    dn.hidden = this._floorIx === n - 1;
    if (step && this._room) this._applyZoom();
  }
  _setupFloorInput(st) {
    this._wheelOn = true;
    let last = 0, y0 = null;
    const go = (dir) => { const now = Date.now(); if (now - last < 450) return; last = now; this._panFloor(dir); };
    st.addEventListener("wheel", (e) => {
      if (!st.classList.contains("tall") || e.ctrlKey || this._room) return;
      e.preventDefault(); if (Math.abs(e.deltaY) > 4) go(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    st.addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; }, { passive: true });
    st.addEventListener("touchend", (e) => {
      if (y0 === null || !st.classList.contains("tall")) return;
      const dy = e.changedTouches[0].clientY - y0; y0 = null;
      if (Math.abs(dy) > 40) go(dy < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ---------- szkielet ---------- */
  _build() {
    if (!this._root) {
      this._root = this.attachShadow({ mode: "open" });
      this._root.addEventListener("click", (e) => this._click(e));
      this._root.addEventListener("change", (e) => { const sel = e.target; if (sel && sel.dataset && sel.dataset.hsel !== undefined) this._heatSelect(sel); });
      this._root.addEventListener("pointerdown", (e) => this._edPointerDown(e));
    }
    const c = this._cfg;
    // <img src> takes the plain path; only the CSS variable needs url('...').
    const img = c.image ? lhcEsc(c.image) : "";
    const cssImg = c.image ? lhcEsc(lhcCssUrl(c.image)) : "none";
    const [h0, h1] = c.heatmap_range || [16, 26];
    this._root.innerHTML = `
      <style>${LHC_HOUSE_STYLE}</style>
      <div class="outer fluid" style="--img:${cssImg}">
        <div class="bg">
          <div class="night"></div>
          <div class="blur-img"></div>
          <div class="sky"></div><div class="dusk"></div><div class="sun-glow"></div>
          <i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i>
          <div class="clouds"><i class="cl c1"></i><i class="cl c2"></i><i class="cl c3"></i><i class="cl c4"></i><i class="cl c5"></i></div>
          <div class="fog"></div>
          <canvas class="fx" id="fx"></canvas>
          <div class="vignette"></div>
          <div class="flash" id="flash"></div>
        </div>
        <div class="wrap">
          <header class="hd rise" style="--d:0">
            <div class="brand">
              ${this._icon("mdi:home-outline", 'class="logo"')}
              <div><div class="title">${lhcEsc(c.title)}</div><div class="subtitle">${lhcEsc(c.subtitle)}</div></div>
            </div>
            <nav class="nav">
              ${this._navItems().map((n) => `<button class="pill glass ${n.active ? "active" : ""}" ${n.navigate ? `data-nav="${lhcEsc(n.navigate)}"` : ""} ${n.more_info ? `data-more="${lhcEsc(n.more_info)}"` : ""}>${this._icon(n.icon || "mdi:circle-small")}<span>${lhcEsc(n.name)}</span></button>`).join("")}
            </nav>
            <div class="tools">
              ${c.editor && this._isAdmin() ? `<button class="round glass ${this._edit ? "forced" : ""}" id="edbtn" data-edit="1" title="${this._t("ed_title")}">${this._icon("mdi:vector-square-edit")}</button>` : ""}
              <button class="round glass" id="dn" data-dn="1" title="${this._t("dn_" + this._dn)}">${this._icon(LHC_DN_ICON[this._dn])}</button>
            </div>
          </header>

          <aside class="left">
            ${c.weather ? `<section class="panel glass weather rise" style="--d:1" id="weather" data-more="${lhcEsc(c.weather)}"></section>` : ""}
            <section class="panel glass status rise" style="--d:2" id="status"></section>
            ${this._sidePanel("left")}
          </aside>

          <main class="stage" id="stage">
            <div class="house" id="house">
              <div class="tilt" id="tilt">
                <div class="zoomer" id="zoomer">
                  ${img ? `<img src="${img}" alt="" draggable="false" id="himg">` : `<div class="noimg">${this._t("configure")}</div>`}
                  <div class="daylight"></div>
                  ${this._layersHtml()}
                  <div class="glows" id="glows"></div>
                </div>
                <div class="spot" id="spot" data-close></div>
                <div class="chips" id="chips"></div>
                <svg class="edsvg" id="edsvg" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>
              </div>
              <button class="hm-btn glass ${this._heatmap ? "on" : ""}" id="hmbtn" data-heatmap="1" title="${this._t("heatmap")}">${this._icon("mdi:thermometer-lines")}<span>${this._t("heatmap")}</span></button>
              <div class="legend glass" id="legend"><span>${lhcEsc(h0)}°</span><i></i><span>${lhcEsc(h1)}°</span></div>
              <div class="pop glass" id="pop" hidden></div>
              <div class="edpanel glass" id="edpanel" hidden></div>
            </div>
            <button class="fnav up glass" data-fnav="-1" hidden title="${this._t("floor_up")}">${this._icon("mdi:chevron-up")}</button>
            <button class="fnav down glass" data-fnav="1" hidden title="${this._t("floor_down")}">${this._icon("mdi:chevron-down")}</button>
          </main>

          <aside class="right">
            ${this._heatingList.length || this._sideEntities.heating.length ? `<section class="panel glass heat rise" style="--d:1" id="heat"><div id="heat-thermostats"></div>${this._sidePanel("heating")}</section>` : ""}
            ${c.purifier || c.pm25 ? `<section class="panel glass air rise" style="--d:2" id="air"></section>` : ""}
            ${this._energy.power ? `<section class="panel glass energy rise" style="--d:3" id="energy" data-more="${lhcEsc(this._energy.power)}"></section>` : ""}
            ${this._sidePanel("right")}
          </aside>

          <footer class="scenes rise" style="--d:3" id="scenes"></footer>
        </div>
        <div class="saver" id="saver" data-wake="1" hidden></div>
      </div>`;
    this._el = (id) => this._root.getElementById(id);
    const im = this._el("himg");
    if (im) {
      const setRatio = () => { if (!im.naturalWidth) return; this._ratio = im.naturalWidth / im.naturalHeight; this._root.querySelector(".outer").style.setProperty("--ratio", this._ratio.toFixed(5)); this._fit(); };
      if (im.complete) setRatio(); else im.addEventListener("load", setRatio, { once: true });
    }
    this._setupTilt();
    this._renderScenes();
    this._el("house").classList.toggle("heatmap", this._heatmap);
    this._el("house").classList.toggle("editing", !!this._edit);
    if (this._hass) this._update();
    if (this._edit) this._renderEditor();
    this._startFx();
    this._fit();
    requestAnimationFrame(() => this._fit());
    setTimeout(() => this._fit(), 300);
  }

  /* stałe warstwy na obrazie: cień pokoju, kolor LED, poświata TV, ekran TV */
  _layersHtml() {
    const poly = (pts) => `polygon(${pts.map(([x, y]) => `${Number(x)}% ${Number(y)}%`).join(",")})`;
    const box = (g) => `left:${g.x - g.w / 2}%;top:${g.y - g.h / 2}%;width:${Number(g.w)}%;height:${Number(g.h)}%`;
    const shaped = this._rooms.filter((r) => r.shape);
    return `
      <div class="shades">${shaped.filter((r) => (this._lights[r.id] || []).length).map((r) => `<div class="shade" data-shade="${lhcEsc(r.id)}" style="clip-path:${poly(r.shape)}"></div>`).join("")}</div>
      <div class="leds">${shaped.map((r) => `<div class="led" data-led="${lhcEsc(r.id)}" style="clip-path:${poly(r.shape)}"></div>`).join("")}</div>
      <div class="tvs">${this._rooms.filter((r) => r.tv).map((r) => `
        <div class="tvglow-clip" ${r.shape ? `style="clip-path:${poly(r.shape)}"` : ""}><div class="tvglow" data-tv="${lhcEsc(r.id)}" style="${box(r.tv)}"></div></div>
        ${r.tv.screen ? `<div class="tvscreen" data-screen="${lhcEsc(r.id)}" style="clip-path:${poly(r.tv.screen)}"></div>` : ""}`).join("")}</div>`;
  }

  _roomLevel(r) {
    let tot = 0, on = 0;
    for (const id of this._lights[r.id] || []) {
      const s = this._s(id);
      if (!s || LHC_BAD.includes(s.state)) continue;
      const w = this._weights[id] ?? 1;
      tot += w;
      if (s.state === "on") on += w;
    }
    return tot ? on / tot : 1;
  }
  _tvOn(r) { return !!(r.tv && r.tv.ids.some((id) => { const s = this._s(id); return s && LHC_TV_ON.includes(s.state); })); }
  _ledColor(r) {
    for (const id of this._lights[r.id] || []) {
      const s = this._s(id);
      if (s && s.state === "on" && id.startsWith("light.") && Array.isArray(s.attributes.rgb_color)) return s.attributes.rgb_color;
    }
    return null;
  }

  _updateLayers() {
    const root = this._root, day = this._dayFactor();
    this._rooms.forEach((r) => {
      const sh = root.querySelector(`[data-shade="${CSS.escape(r.id)}"]`);
      if (sh) {
        let dark = 0.84 * Math.pow(1 - this._roomLevel(r), 1.1) * (1 - 0.55 * day);
        if (this._tvOn(r)) dark *= 0.82;
        sh.style.opacity = this._edit ? "0" : dark.toFixed(3);
      }
      const led = root.querySelector(`[data-led="${CSS.escape(r.id)}"]`);
      if (led) {
        const c = this._ledColor(r);
        led.style.opacity = c ? "1" : "0";
        if (c) led.style.setProperty("--led", c.join(","));
      }
      const tvg = root.querySelector(`[data-tv="${CSS.escape(r.id)}"]`);
      if (tvg) tvg.classList.toggle("on", this._tvOn(r));
      const scr = root.querySelector(`[data-screen="${CSS.escape(r.id)}"]`);
      if (scr) scr.classList.toggle("off", !this._tvOn(r));
    });
  }

  _setupTilt() {
    const house = this._el("house"), tilt = this._el("tilt");
    if (!this._cfg.tilt || !house) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    house.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || this._room || this._edit) return;
      const r = house.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { tilt.style.transform = `rotateY(${(px * 5).toFixed(2)}deg) rotateX(${(-py * 4).toFixed(2)}deg)`; });
    });
    house.addEventListener("pointerleave", () => { cancelAnimationFrame(raf); tilt.style.transform = ""; });
  }

  /* ---------- części dynamiczne ---------- */
  _update() {
    if (!this._hass || !this._root) return;
    this._renderAmbient();
    this._renderWeather();
    this._renderStatus();
    this._renderHeat();
    this._renderAir();
    this._renderEnergy();
    this._renderSidePanels();
    this._renderHouse();
    if (this._room) this._renderPop();
  }

  /* Rebuild an element only when its markup changed: keeps ha-icon and
     glass (backdrop-filter) layers alive between hass updates. */
  _html(el, html) {
    if (!el) return false;
    if (!this._edit && el._lhcHtml === html) return false;
    el.innerHTML = html;
    el._lhcHtml = html;
    return true;
  }

  _sidePanel(side) {
    const items = this._sideEntities[side];
    if (!items.length) return "";
    // One slot per tile: entity rows are re-rendered, embedded cards stay mounted (a live camera keeps streaming).
    const slots = items.map((item, i) => `<div class="${lhcTileCard(item) ? "side-card" : "side-slot"}" data-slot="${side}:${i}"></div>`).join("");
    return `<div class="side-entities ${side === "heating" ? "" : "panel glass"}" id="entities-${side}">${slots}</div>`;
  }

  _renderSidePanels() {
    Object.entries(this._sideEntities).forEach(([side, items]) => {
      const el = this._el(`entities-${side}`);
      if (!el) return;
      items.forEach((item, index) => {
        const slot = el.querySelector(`[data-slot="${side}:${index}"]`);
        if (!slot) return;
        const card = lhcTileCard(item);
        if (card) return this._mountCard(slot, `${side}:${index}`, card);
        const { entity, name, icon } = item;
        const state = this._s(entity);
        const value = this._hass.formatEntityState
          ? (state ? this._hass.formatEntityState(state) : "—")
          : (state ? [state.state, state.attributes.unit_of_measurement].filter(Boolean).join(" ") : "—");
        this._html(slot, `<button type="button" class="side-entity" data-tile="${side}:${index}">
          ${this._icon(icon || state?.attributes.icon || "mdi:information-outline")}
          <span>${lhcEsc(this._name(entity, name) || item.tap_action?.navigation_path)}</span>${entity ? `<strong>${lhcEsc(value)}</strong>` : ""}
        </button>`);
      });
    });
  }

  /* Any Lovelace card inside a side panel (calendar, buttons, camera …), created with HA's own card helpers. */
  _mountCard(slot, key, config) {
    this._cards = this._cards || {};
    const entry = this._cards[key];
    if (entry && entry.json === JSON.stringify(config)) {
      if (entry.el) {
        entry.el.hass = this._hass;
        if (entry.el.parentNode !== slot) slot.replaceChildren(entry.el);
      }
      return;
    }
    const next = { json: JSON.stringify(config), el: null };
    this._cards[key] = next;
    (async () => {
      let el;
      try {
        const helpers = window.loadCardHelpers ? await window.loadCardHelpers() : null;
        if (!helpers) throw new Error("card helpers unavailable");
        el = await helpers.createCardElement(config);
      } catch (err) {
        console.error("living-house-card side card", err);
        el = document.createElement("div");
        el.className = "card-error";
        el.textContent = this._t("card_error");
      }
      if (this._cards[key] !== next) return;
      next.el = el;
      el.hass = this._hass;
      const live = this._root && this._root.querySelector(`[data-slot="${key}"]`);
      if (live) live.replaceChildren(el);
    })();
  }

  _weather() {
    const c = this._cfg, w = this._s(c.weather);
    if (w && !LHC_BAD.includes(w.state)) {
      const a = w.attributes;
      const snap = { state: w.state, attributes: { temperature: a.temperature, temperature_unit: a.temperature_unit, humidity: a.humidity, wind_speed: a.wind_speed, wind_speed_unit: a.wind_speed_unit } };
      if (!this._lastW || this._lastW.state !== snap.state || this._lastW.attributes.temperature !== snap.attributes.temperature) this._save("lhc-weather", JSON.stringify(snap));
      this._lastW = snap;
      return { ...snap, stale: false };
    }
    if (!this._lastW) { try { this._lastW = JSON.parse(localStorage.getItem("lhc-weather") || "null"); } catch (e) { this._lastW = null; } }
    const out = this._lastW ? { ...this._lastW, attributes: { ...this._lastW.attributes }, stale: true } : { state: "", attributes: {}, stale: true };
    const t = this._s(c.weather_fallback_temperature);
    if (t && !LHC_BAD.includes(t.state)) out.attributes.temperature = t.state;
    return out;
  }
  _weatherLook(state) {
    let [icon, col] = LHC_WEATHER_ICON[state] || ["mdi:weather-cloudy", "#cfdcf2"];
    let label = state ? lhcMap(this._lang, "w", state, state) : this._t("no_data");
    if (this._dayFactor() < 0.5) {
      if (state === "partlycloudy") { icon = "mdi:weather-night-partly-cloudy"; col = "#c7d2fe"; }
      if (state === "sunny") { label = lhcMap(this._lang, "w", "clear-night"); icon = "mdi:weather-night"; col = "#b9c7ff"; }
    }
    return [label, icon, col];
  }

  _renderWeather() {
    const el = this._el("weather");
    if (!el) return;
    const c = this._cfg, w = this._weather(), sun = this._s(c.sun);
    const [label, icon, col] = this._weatherLook(w.state);
    const a = w.attributes;
    const loc = c.location || this._hass.config.location_name || "";
    this._html(el, `
      <div class="w-top">
        <div class="w-icon">${this._icon(icon, `style="color:${col}"`)}</div>
        <div>
          <div class="w-temp">${this._num(a.temperature, 0)}<span>${a.temperature_unit || "°C"}</span></div>
          <div class="w-cond">${lhcEsc(label)}</div>
          <div class="w-loc">${lhcEsc(loc)}${w.stale ? ` <span class="stale" title="${this._t("stale_tip")}">· ${this._t("stale")}</span>` : ""}</div>
        </div>
      </div>
      <div class="w-grid">
        <div>${this._icon("mdi:weather-windy", 'class="ic blue"')}${this._num(a.wind_speed, 0)} ${lhcEsc(a.wind_speed_unit || "km/h")}</div>
        <div>${this._icon("mdi:water-outline", 'class="ic blue"')}${this._num(a.humidity, 0)}%</div>
        <div>${this._icon("mdi:weather-sunset-up", 'class="ic amber"')}${this._time(sun && sun.attributes.next_rising)}</div>
        <div>${this._icon("mdi:weather-sunset-down", 'class="ic amber"')}${this._time(sun && sun.attributes.next_setting)}</div>
      </div>`);
  }

  _renderStatus() {
    const c = this._cfg;
    const lightsOn = this._allLights.filter((id) => this._on(id)).length;
    const heatOn = this._heatingList.filter((h) => this._heating(h.entity)).length;
    const al = this._s(c.alarm);
    const vent = this._s(c.ventilation);
    const pm = Number(this._s(c.pm25) && this._s(c.pm25).state);
    const air = !Number.isFinite(pm) ? [this._t("no_data"), "#94a3b8"] : pm <= 12 ? [this._t("aq_good"), "#4ade80"] : pm <= 35 ? [this._t("aq_moderate"), "#facc15"] : pm <= 55 ? [this._t("aq_unhealthy"), "#fb923c"] : [this._t("aq_bad"), "#f87171"];
    const offline = this._tracked().filter((id) => { const s = this._s(id); return s && s.state === "unavailable"; }).length;
    let head = [this._t("all_ok"), "mdi:check-circle", "#22c55e"];
    if (al && al.state === "triggered") head = [this._t("alarm_bang"), "mdi:alert-circle", "#ef4444"];
    else if (offline) head = [this._t("offline", offline), "mdi:alert-circle-outline", "#f59e0b"];
    const row = (icon, col, name, val, attrs = "") => `
      <div class="s-row" ${attrs}>${this._icon(icon, `style="color:${col}" class="s-ic"`)}<div><div class="s-name">${name}</div><div class="s-val">${val}</div></div></div>`;
    const rows = [];
    if (this._allLights.length) rows.push(row("mdi:lightbulb-outline", lightsOn ? "#facc15" : "#64748b", this._t("lights"), lightsOn ? this._t("lights_on", lightsOn) : this._t("all_off"), `data-room="__lights"`));
    if (this._heatingList.length) rows.push(row("mdi:radiator", heatOn ? "#fb923c" : "#64748b", this._t("heating"), heatOn ? this._t("heating_active", heatOn) : this._t("inactive"), c.main_thermostat ? `data-more="${lhcEsc(c.main_thermostat)}"` : ""));
    if (c.ventilation) rows.push(row("mdi:fan", vent && vent.state === "on" ? "#38bdf8" : "#64748b", this._t("ventilation"), vent ? (vent.state === "on" ? this._t("running") : vent.state === "off" ? this._t("off_f") : this._t("no_data")) : "—", `data-more="${lhcEsc(c.ventilation)}"`));
    if (c.alarm) rows.push(row("mdi:shield-check-outline", al ? LHC_ALARM_COLOR[al.state] || "#4ade80" : "#94a3b8", this._t("security"), al ? lhcEsc(lhcMap(this._lang, "alarm", al.state)) : this._t("none"), `data-more="${lhcEsc(c.alarm)}"`));
    if (c.pm25) rows.push(row("mdi:leaf", air[1], this._t("air_quality"), air[0], `data-more="${lhcEsc(c.pm25)}"`));
    if (c.printer && c.printer.status) {
      const p = c.printer, ps = this._s(p.status), st = ps ? ps.state : "unknown";
      const prog = Math.round(Number(this._s(p.progress) && this._s(p.progress).state) || 0);
      const left = lhcDuration(this._s(p.remaining));
      const val = st === "running" ? `${this._t("pr_printing", prog)}${left ? ` · ${left}` : ""}` : lhcEsc(lhcMap(this._lang, "pr_status", st));
      const col = st === "running" ? "#22d3ee" : st === "failed" ? "#f87171" : st === "pause" ? "#facc15" : st === "finish" ? "#4ade80" : "#64748b";
      const go = p.page && c.rooms_page ? `data-nav="${lhcEsc(c.rooms_page)}#${lhcEsc(p.page)}"` : `data-more="${lhcEsc(p.progress || p.status)}"`;
      rows.push(row(st === "failed" ? "mdi:printer-3d-nozzle-alert" : "mdi:printer-3d-nozzle", col, lhcEsc(p.name || this._t("printer")), val, go));
    }
    const changed = this._html(this._el("status"), `
      <div class="p-title">${this._t("status_title")}</div>
      <div class="s-head">${this._icon(head[1], `style="color:${head[2]}"`)}<span>${head[0]}</span></div>
      ${rows.join("")}`);
    if (changed) this._fitStatus();
  }

  /* gdy wiersze statusu się nie mieszczą – zagęść je (najpierw odstępy, potem ukryj opisy) */
  _fitStatus() {
    const el = this._el("status");
    if (!el) return;
    const check = () => {
      el.classList.remove("tight", "tighter");
      if (el.scrollHeight - el.clientHeight > 1) el.classList.add("tight");
      if (el.scrollHeight - el.clientHeight > 1) el.classList.add("tighter");
    };
    check();
    requestAnimationFrame(check);
  }

  _renderHeat() {
    const el = this._el("heat-thermostats");
    if (!el) return;
    const pend = this._hPend || {};
    const btn = (key, dir, label) => `<button type="button" class="h-btn" data-hstep="${key}:${dir}" aria-label="${label}">${dir < 0 ? "−" : "+"}</button>`;
    const rows = this._heatingList.map((h, i) => {
      const s = this._s(h.entity);
      const dom = h.entity.split(".")[0];
      const live = !!s && !LHC_BAD.includes(s.state);
      const ctl = live && h.controls !== false;
      const name = lhcEsc(this._name(h.entity, h.name));
      // Thermostats and water heaters (e.g. a boiler): current temperature, target and − / +.
      if (dom === "climate" || dom === "water_heater") {
        const heating = this._heating(h.entity);
        const off = !s || s.state === "off" || LHC_BAD.includes(s.state);
        const cur = s ? s.attributes.current_temperature : null;
        const tgt = pend[h.entity] ? pend[h.entity].value : s ? s.attributes.temperature : null;
        const col = heating ? "#fb7a3c" : off ? "#475569" : "#f5a35c";
        const icon = this._icon(h.icon || (dom === "water_heater" ? "mdi:water-boiler" : "mdi:heat-wave"), `style="color:${h.icon ? "#60a5fa" : col}"`);
        const step = ctl && !off && tgt != null;
        return `<div class="h-row ${heating ? "on" : ""}" data-more="${lhcEsc(h.entity)}">
          <div class="h-ic">${icon}</div>
          <div class="h-name">${name}<small class="${pend[h.entity] ? "pend" : ""}">${off ? this._t("off_short") : heating ? this._t("heating_to", this._num(tgt)) : tgt != null ? this._t("target", this._num(tgt)) : this._t("idle")}</small></div>
          ${step ? btn(i, -1, this._t("lower")) : ""}<div class="h-val">${cur != null ? this._num(cur) + "°C" : "—"}</div>${step ? btn(i, 1, this._t("higher")) : ""}
        </div>`;
      }
      const value = s ? (this._hass.formatEntityState?.(s) ?? [s.state, s.attributes.unit_of_measurement].filter(Boolean).join(" ")) : "—";
      const icon = this._icon(h.icon || s?.attributes.icon || "mdi:radiator");
      // Switches (pump, boiler on/off): power button.
      if (ctl && (dom === "switch" || dom === "input_boolean")) {
        const on = s.state === "on";
        return `<div class="side-entity h-ctl" data-more="${lhcEsc(h.entity)}">${icon}<span>${name}</span>
          <button type="button" class="power small ${on ? "on" : ""}" data-htoggle="${i}" title="${this._t("toggle_power")}">${this._icon("mdi:power")}</button></div>`;
      }
      // Numbers (e.g. boiler set point): value with − / +.
      if (ctl && (dom === "number" || dom === "input_number")) {
        const unit = s.attributes.unit_of_measurement || "";
        const v = pend[h.entity] ? pend[h.entity].value : Number(s.state);
        const d = (Number(s.attributes.step) || 1) < 1 ? 1 : 0;
        return `<div class="side-entity h-ctl" data-more="${lhcEsc(h.entity)}">${icon}<span>${name}</span>
          ${btn(i, -1, this._t("lower"))}<strong class="${pend[h.entity] ? "pend" : ""}">${this._num(v, d)}${unit ? " " + lhcEsc(unit) : ""}</strong>${btn(i, 1, this._t("higher"))}</div>`;
      }
      // Selects (e.g. operating mode): option list.
      if (ctl && (dom === "select" || dom === "input_select") && lhcArr(s.attributes.options).length) {
        const opts = lhcArr(s.attributes.options).map((o) => `<option value="${lhcEsc(o)}" ${o === s.state ? "selected" : ""}>${lhcEsc(o)}</option>`).join("");
        return `<div class="side-entity h-ctl" data-more="${lhcEsc(h.entity)}">${icon}<span>${name}</span>
          <select class="h-sel" data-hsel="${i}" aria-label="${name}">${opts}</select></div>`;
      }
      // Sensors and anything else: state only.
      return `<button type="button" class="side-entity" data-more="${lhcEsc(h.entity)}">${icon}<span>${name}</span><strong>${lhcEsc(value)}</strong></button>`;
    }).join("");
    this._html(el, `<div class="p-title">${this._icon("mdi:radiator", 'class="t-ic amber"')}${this._t("heating")}</div>${rows}`);
  }

  /* − / + on a heating row: change the target locally, send it once clicking stops. */
  _heatStep(key) {
    const [i, dir] = key.split(":").map(Number);
    const h = this._heatingList[i], s = h && this._s(h.entity);
    if (!s) return;
    const dom = h.entity.split(".")[0], a = s.attributes;
    const temp = dom === "climate" || dom === "water_heater";
    const step = Number(temp ? a.target_temp_step : a.step) || (dom === "climate" ? 0.5 : 1);
    const min = Number(temp ? a.min_temp : a.min), max = Number(temp ? a.max_temp : a.max);
    this._hPend = this._hPend || {};
    const p = this._hPend[h.entity];
    const base = p ? p.value : Number(temp ? a.temperature : s.state);
    if (!Number.isFinite(base)) return;
    let v = Math.round((base + dir * step) / step) * step;
    if (Number.isFinite(min)) v = Math.max(min, v);
    if (Number.isFinite(max)) v = Math.min(max, v);
    v = Math.round(v * 100) / 100;
    clearTimeout(p && p.timer);
    const timer = setTimeout(async () => {
      try {
        if (temp) await this._hass.callService(dom, "set_temperature", { entity_id: h.entity, temperature: v });
        else await this._hass.callService(dom, "set_value", { entity_id: h.entity, value: v });
      } catch (err) {
        console.error("living-house-card heating", err);
        this._fire("hass-notification", { message: this._t("heat_error") });
      }
      if (this._hPend && this._hPend[h.entity] && this._hPend[h.entity].timer === timer) delete this._hPend[h.entity];
      this._renderHeat();
    }, 900);
    this._hPend[h.entity] = { value: v, timer };
    this._renderHeat();
  }

  async _heatToggle(i) {
    const h = this._heatingList[Number(i)], s = h && this._s(h.entity);
    if (!s) return;
    const dom = h.entity.split(".")[0], on = s.state === "on";
    // Switching heating off by accident is worse than an extra tap, so ask first (confirm: false skips it).
    if (on && h.confirm !== false && !window.confirm(this._t("heat_off_confirm", this._name(h.entity, h.name)))) return;
    try {
      await this._hass.callService(dom, on ? "turn_off" : "turn_on", { entity_id: h.entity });
    } catch (err) {
      console.error("living-house-card heating", err);
      this._fire("hass-notification", { message: this._t("heat_error") });
    }
  }

  async _heatSelect(sel) {
    const h = this._heatingList[Number(sel.dataset.hsel)], s = h && this._s(h.entity);
    if (!s || sel.value === s.state) return;
    try {
      await this._hass.callService(h.entity.split(".")[0], "select_option", { entity_id: h.entity, option: sel.value });
    } catch (err) {
      console.error("living-house-card heating", err);
      this._fire("hass-notification", { message: this._t("heat_error") });
      sel.value = s.state;
    }
  }

  _renderAir() {
    const el = this._el("air");
    if (!el) return;
    const c = this._cfg, f = this._s(c.purifier);
    const on = f && f.state === "on";
    const mode = f ? (f.attributes.preset_mode ? lhcMap(this._lang, "preset", f.attributes.preset_mode, f.attributes.preset_mode) : on ? "Auto" : this._t("purifier_off")) : this._t("none");
    this._html(el, `
      <div class="p-title">${this._icon("mdi:weather-windy", 'class="t-ic blue"')}${this._t("air")}</div>
      ${c.purifier ? `<div class="a-row" data-more="${lhcEsc(c.purifier)}">
        ${this._icon("mdi:air-purifier", 'class="a-dev"')}
        <div class="a-name">${lhcEsc(this._name(c.purifier, c.purifier_name))}<small>${lhcEsc(mode)}</small></div>
        <button class="power ${on ? "on" : ""}" data-toggle="${lhcEsc(c.purifier)}" title="${this._t("toggle_power")}">${this._icon("mdi:power")}</button>
      </div>` : ""}
      ${c.pm25 ? `<div class="a-row" data-more="${lhcEsc(c.pm25)}">
        ${this._icon("mdi:leaf", 'class="a-dev green"')}
        <div class="a-name">PM2.5</div>
        <div class="a-val">${this._val(c.pm25, 0)} µg/m³</div>
      </div>` : ""}`);
  }

  _renderEnergy() {
    const el = this._el("energy");
    if (!el) return;
    const e = this._energy;
    const ps = this._s(e.power);
    const unit = ps && ps.attributes.unit_of_measurement;
    let kw = Number(ps && ps.state);
    if (Number.isFinite(kw) && unit !== "kW") kw /= 1000;
    const cost = this._s(e.cost);
    const cur = e.currency ?? (cost && cost.attributes.unit_of_measurement) ?? "";
    this._html(el, `
      <div class="p-title">${this._icon("mdi:lightning-bolt", 'class="t-ic yellow"')}${this._t("energy")} <span class="dim">${this._t("home_sfx")}</span></div>
      <div class="e-now">${Number.isFinite(kw) ? kw.toFixed(2) : "—"} <span>kW</span></div>
      <div class="spark">${this._spark || ""}</div>
      ${e.today ? `<div class="e-row"><span>${this._t("today")}</span><b>${this._val(e.today, 1)} kWh</b></div>` : ""}
      ${e.cost ? `<div class="e-row"><span>${this._t("cost_today")}</span><b>${cost && !LHC_BAD.includes(cost.state) ? (e.currency ? lhcEsc(e.currency) + this._num(cost.state, 2) : `${this._num(cost.state, 2)} ${lhcEsc(cur)}`) : "—"}</b></div>` : ""}`);
  }

  _heatHue(t) {
    const [lo, hi] = this._cfg.heatmap_range || [16, 26];
    const stops = [[0, 215], [0.25, 200], [0.45, 165], [0.55, 95], [0.65, 48], [0.8, 30], [1, 8]];
    const f = Math.max(0, Math.min(1, (t - lo) / (hi - lo)));
    for (let i = 1; i < stops.length; i++) {
      if (f <= stops[i][0]) { const [f0, h0] = stops[i - 1], [f1, h1] = stops[i]; return h0 + ((f - f0) / (f1 - f0)) * (h1 - h0); }
    }
    return 8;
  }

  _renderHouse() {
    const box = (g) => `left:${g.x - g.w / 2}%;top:${g.y - g.h / 2}%;width:${Number(g.w)}%;height:${Number(g.h)}%`;
    if (this._heatmap) {
      this._html(this._el("glows"), this._rooms.filter((r) => r.glow).map((r) => {
        const t = this._roomTempNum(r);
        return Number.isFinite(t) ? `<div class="glow hm" style="${box(r.glow)};--h:${this._heatHue(t).toFixed(0)}"></div>` : "";
      }).join(""));
    } else {
      this._html(this._el("glows"), this._edit ? "" : this._rooms.filter((r) => r.glow && (this._lights[r.id] || []).length && this._roomLevel(r) > 0.01).map((r) =>
        `<div class="glow lit" style="${box(r.glow)}"></div>`).join(""));
    }
    this._updateLayers();

    this._html(this._el("chips"), this._rooms.map((r) => {
      const pos = `left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%`;
      const ed = this._edit ? `<i class="rz" data-rz="${lhcEsc(r.id)}"></i>` : "";
      const sel = this._edit && this._sel === r.id ? "sel" : "";
      if (r.label) return `<div class="chip glass label ${sel}" style="${pos}" data-chip="${lhcEsc(r.id)}">${this._icon(r.icon, 'class="c-ic blue"')}<span class="c-name">${lhcEsc(r.name)}</span><span class="dot"></span>${ed}</div>`;
      const L = this._lights[r.id] || [];
      const lit = L.some((id) => this._on(id));
      const heat = (r.heat || []).some((id) => this._heating(id));
      let line = "";
      if (r.hum) {
        line = `${this._icon("mdi:water-outline", 'class="l-ic blue"')}<span>${this._val(r.hum, 0)}%</span>${r.temp || r.climateTemp ? `<span>${this._roomTemp(r)}°C</span>` : ""}`;
      } else if (r.temp || r.climateTemp) {
        line = `${this._icon("mdi:heat-wave", `class="l-ic ${heat ? "hot" : "amber"}"`)}<span>${this._roomTemp(r)}°C</span>`;
      } else if (r.wc) {
        const occ = this._on(r.presence);
        line = `${L.length ? this._icon(lit ? "mdi:lightbulb-on" : "mdi:lightbulb-outline", `class="l-ic ${lit ? "yellow" : "grey"}"`) : ""}${this._icon(occ ? "mdi:account" : "mdi:account-outline", `class="l-ic ${occ ? "mint" : "grey"}"`)}<span class="small">${occ ? this._t("occupied") : this._t("free")}</span>`;
      } else if (r.lightsLine) {
        const n = L.filter((id) => this._on(id)).length;
        line = `${this._icon(n ? "mdi:lightbulb-on" : "mdi:lightbulb-outline", `class="l-ic ${n ? "yellow" : "grey"}"`)}<span>${n ? this._t("n_on", n) : this._t("off_short")}</span>`;
      }
      if (this._tvOn(r)) line += this._icon("mdi:television-play", 'class="l-ic tvc"');
      let icon = r.icon, iconCls = "c-ic";
      if (r.bulbIcon) { icon = lit ? "mdi:lightbulb-on" : "mdi:lightbulb-outline"; iconCls += lit ? " yellow" : " grey"; }
      const occ = r.presence && this._on(r.presence);
      const tNum = this._roomTempNum(r);
      const hmStyle = this._heatmap && Number.isFinite(tNum) ? `;--h:${this._heatHue(tNum).toFixed(0)}` : "";
      return `<button class="chip glass ${lit ? "lit" : ""} ${heat ? "heat" : ""} ${hmStyle ? "hmc" : ""} ${sel}" style="${pos}${hmStyle}" data-room="${lhcEsc(r.id)}" data-chip="${lhcEsc(r.id)}">
        ${heat || occ ? `<span class="ping ${heat ? "hot" : "mint"}"></span>` : ""}
        <div class="c-top">${this._icon(icon, `class="${iconCls}"`)}<span class="c-name">${lhcEsc(r.name)}</span></div>
        ${line ? `<div class="c-line">${line}</div>` : ""}${ed}
      </button>`;
    }).join(""));
    if (this._edit) this._renderEdSvg();
  }

  _renderScenes() {
    const el = this._el("scenes");
    el.innerHTML = this._scenes.map((s) => `
      <button class="scene glass ${this._scene === s.id ? "active" : ""}" data-scene="${lhcEsc(s.id)}">
        ${this._icon(s.icon || "mdi:palette-outline", `style="color:${lhcEsc(s.color || "#c7d2fe")}"`)}
        <div class="sc-name">${lhcEsc(s.name || s.id)}</div>${s.sub ? `<div class="sc-sub">${lhcEsc(s.sub)}</div>` : ""}
      </button>`).join("");
    el.hidden = !this._scenes.length;
  }

  /* ---------- przybliżenie pokoju ---------- */
  _applyZoom() {
    const z = this._el && this._el("zoomer");
    if (!z) return;
    const house = this._el("house");
    const r = this._room && this._rooms.find((x) => x.id === this._room);
    house.classList.toggle("zoomed", !!r);
    if (!r) { z.style.transform = ""; return; }
    const f = this._focus(r);
    const fit = this._root.querySelector(".outer").classList.contains("fit");
    const st = this._el("stage"), tall = st && st.classList.contains("tall") && this._floors;
    const tx = fit ? 31 : 50, ty = tall ? (((this._panPx || 0) + st.clientHeight / 2) / house.offsetHeight) * 100 : fit ? 50 : 30;
    z.style.transformOrigin = `${f.x}% ${f.y}%`;
    z.style.transform = `translate(${tx - f.x}%, ${ty - f.y}%) scale(${this._cfg.zoom})`;
    house.style.setProperty("--sx", `${tx}%`);
    house.style.setProperty("--sy", `${ty}%`);
  }

  _renderPop() {
    const pop = this._el("pop");
    let title, rows, hero = "", sub = "";
    if (this._room === "__lights") {
      title = this._t("lights_on_title");
      const on = this._allLights.filter((id) => this._on(id));
      rows = on.length ? on.map((id) => [id, null]) : null;
      pop.classList.add("center");
    } else {
      const r = this._rooms.find((x) => x.id === this._room);
      if (!r) { this._closePop(); return; }
      pop.classList.remove("center");
      title = lhcEsc(r.name);
      rows = r.entities.length ? r.entities : null;
      const t = this._roomTemp(r);
      const humId = r.hum || r.humExtra;
      const lights = this._lights[r.id] || [];
      const lOn = lights.filter((id) => this._on(id)).length;
      const heat = (r.heat || []).some((id) => this._heating(id));
      const bits = [];
      if (t && t !== "—") bits.push(`<div class="hero-v">${this._icon("mdi:thermometer", 'class="amber"')}<b>${t}</b><span>°C</span></div>`);
      if (humId && this._ok(humId)) bits.push(`<div class="hero-v">${this._icon("mdi:water-outline", 'class="blue"')}<b>${this._val(humId, 0)}</b><span>%</span></div>`);
      if (lights.length) bits.push(`<div class="hero-v">${this._icon(lOn ? "mdi:lightbulb-on" : "mdi:lightbulb-outline", `class="${lOn ? "yellow" : "grey"}"`)}<b>${lOn}</b><span>/${lights.length}</span></div>`);
      hero = bits.length ? `<div class="hero">${bits.join("")}</div>` : "";
      sub = heat ? `<span class="tag hot">${this._icon("mdi:fire")}${this._t("heating_tag")}</span>` : "";
      if (lights.length) sub += `<button class="tag btn" data-roomlights="${lhcEsc(r.id)}">${this._icon("mdi:lightbulb-group-outline")}${lOn ? this._t("all_off_btn") : this._t("all_on_btn")}</button>`;
      if (this._roomPage[r.id] && this.openHostRoom) sub += `<button class="tag btn open" data-hostroom="${lhcEsc(this._roomPage[r.id])}">${this._icon("mdi:arrow-top-right")}${this._t("open_room")}</button>`;
      else if (this._cfg.rooms_page && this._roomPage[r.id]) sub += `<button class="tag btn open" data-nav="${lhcEsc(this._cfg.rooms_page)}#${lhcEsc(this._roomPage[r.id])}">${this._icon("mdi:arrow-top-right")}${this._t("open_room")}</button>`;
    }
    const body = rows ? rows.map(([id, name]) => {
      const s = this._s(id);
      const dom = id.split(".")[0];
      let val, ctl = "";
      if (!s) val = `<span class="muted">${this._t("no_entity")}</span>`;
      else if (s.state === "unavailable") val = `<span class="muted">offline</span>`;
      else if (["switch", "light", "fan", "input_boolean"].includes(dom)) {
        val = s.state === "on" ? this._t("on_short") : this._t("off_short");
        ctl = `<button class="tog ${s.state === "on" ? "on" : ""}" data-toggle="${lhcEsc(id)}"><i></i></button>`;
      } else if (dom === "climate") {
        val = `${this._num(s.attributes.current_temperature)}°C${s.attributes.temperature != null ? ` → ${this._num(s.attributes.temperature)}°` : ""} · ${s.state === "off" ? this._t("off_short") : s.attributes.hvac_action === "heating" ? this._t("heating_tag") : lhcEsc(s.state)}`;
      } else if (dom === "media_player") {
        const tt = s.attributes.media_title || s.attributes.app_name;
        val = `${lhcMap(this._lang, "media", s.state, lhcEsc(s.state))}${tt && s.state !== "off" ? ` · ${lhcEsc(tt)}` : ""}`;
      } else if (dom === "binary_sensor") val = s.state === "on" ? this._t("detected") : this._t("clear");
      else val = `${lhcEsc(s.state)} ${lhcEsc(s.attributes.unit_of_measurement)}`;
      const icon = { switch: "mdi:lightbulb-outline", light: "mdi:led-strip-variant", fan: "mdi:fan", climate: "mdi:thermostat", binary_sensor: "mdi:motion-sensor", sensor: "mdi:thermometer", media_player: "mdi:television" }[dom] || "mdi:circle-small";
      const on = s && (s.state === "on" || (dom === "media_player" && LHC_TV_ON.includes(s.state)));
      return `<div class="p-row"><div class="p-main" data-more="${lhcEsc(id)}">${this._icon(icon, `class="p-ic ${on ? "yellow" : ""}"`)}<div><div>${lhcEsc(this._name(id, name))}</div><small>${val}</small></div></div>${ctl}</div>`;
    }).join("") : `<div class="muted pad">${this._t("no_devices")}</div>`;
    pop.innerHTML = `
      <div class="pop-hd"><span>${title}</span><button class="round sm glass" data-close>${this._icon("mdi:close")}</button></div>
      ${hero}${sub ? `<div class="tags">${sub}</div>` : ""}
      <div class="pop-body">${body}</div>`;
    if (pop.hidden) {
      pop.hidden = false;
      pop.classList.remove("show");
      void pop.offsetWidth;
      pop.classList.add("show");
    }
  }

  _openRoom(id) {
    this._room = id;
    const tilt = this._el("tilt");
    if (tilt) tilt.style.transform = "";
    this._applyZoom();
    this._renderPop();
  }
  _closePop() {
    this._room = null;
    const p = this._el("pop");
    if (p) p.hidden = true;
    this._applyZoom();
  }

  /* ---------- wykres energii (24 h) ---------- */
  async _loadHistory() {
    const id = this._energy.power;
    if (!id) return;
    try {
      const start = new Date(Date.now() - 24 * 3600 * 1000);
      const res = await this._hass.callWS({ type: "history/history_during_period", start_time: start.toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true, significant_changes_only: false });
      const pts = (res[id] || []).map((p) => [((p.lu || p.lc) * 1000) || Date.parse(p.last_updated || p.last_changed), Number(p.s ?? p.state)]).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
      if (pts.length < 2) return;
      const N = 72, t0 = start.getTime(), step = (24 * 3600 * 1000) / N, buckets = [];
      let j = 0, last = pts[0][1];
      for (let i = 0; i < N; i++) {
        const end = t0 + (i + 1) * step; let sum = 0, cnt = 0;
        while (j < pts.length && pts[j][0] < end) { sum += pts[j][1]; cnt++; last = pts[j][1]; j++; }
        buckets.push(cnt ? sum / cnt : last);
      }
      const W = 220, H = 46, min = Math.min(...buckets), max = Math.max(...buckets), rng = max - min || 1;
      const xy = buckets.map((v, i) => [(i / (N - 1)) * W, H - 4 - ((v - min) / rng) * (H - 10)]);
      let d = `M${xy[0][0].toFixed(1)},${xy[0][1].toFixed(1)}`;
      for (let i = 1; i < xy.length; i++) {
        const [x0, y0] = xy[i - 1], [x1, y1] = xy[i], mx = (x0 + x1) / 2;
        d += ` C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
      }
      const [lx, ly] = xy[xy.length - 1];
      this._spark = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <defs><linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34d399" stop-opacity=".35"/><stop offset="1" stop-color="#34d399" stop-opacity="0"/></linearGradient></defs>
        <path d="${d} L${W},${H} L0,${H} Z" fill="url(#eg)"/>
        <path class="line" d="${d}" fill="none" stroke="#34d399" stroke-width="2" vector-effect="non-scaling-stroke" pathLength="1"/>
        <circle class="live" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="3" fill="#6ee7b7"/></svg>`;
      this._renderEnergy();
    } catch (e) { /* brak historii */ }
  }

  /* ---------- dzień / noc / pogoda ---------- */
  _dayFactor() {
    if (this._dn === "day") return 1;
    if (this._dn === "night") return 0;
    const s = this._s(this._cfg.sun);
    if (!s) return 0;
    const el = Number(s.attributes.elevation);
    if (!Number.isFinite(el)) return s.state === "above_horizon" ? 1 : 0;
    return Math.max(0, Math.min(1, (el + 5) / 13));
  }

  _renderAmbient() {
    const outer = this._root.querySelector(".outer");
    const d = this._dayFactor();
    const dusk = 1 - Math.abs(2 * d - 1);
    outer.style.setProperty("--day", d.toFixed(3));
    outer.style.setProperty("--dusk", (dusk * dusk).toFixed(3));
    outer.classList.toggle("is-day", d > 0.5);
    const mix = (a, b) => Math.round(a + (b - a) * d);
    const w = this._weather();
    const st = w.state || "";
    const rainy = /rain|pour|lightning|hail/.test(st);
    outer.style.setProperty("--cc", rainy ? `${mix(95, 175)},${mix(105, 185)},${mix(130, 200)}` : `${mix(140, 255)},${mix(155, 255)},${mix(190, 255)}`);
    const fx = this._cfg.weather_fx;
    outer.dataset.weather = st;
    outer.style.setProperty("--cloud", fx ? String(LHC_CLOUD[st] || 0) : "0");
    outer.style.setProperty("--fog", fx && st === "fog" ? "1" : "0");
    const wind = Number(w.attributes.wind_speed) || 0;
    this._fxCfg = { rain: fx ? LHC_RAIN[st] || 0 : 0, snow: fx ? LHC_SNOW[st] || 0 : 0, stars: LHC_STARS[st] ?? 0.3, wind: Math.min(1, wind / 45) + (st.startsWith("windy") ? 0.4 : 0), day: d };
    const bolt = fx && st.startsWith("lightning");
    if (bolt && !this._boltT) this._scheduleBolt();
    if (!bolt && this._boltT) { clearTimeout(this._boltT); this._boltT = null; }
    const dnBtn = this._el("dn");
    if (dnBtn) { dnBtn.title = this._t("dn_" + this._dn); this._html(dnBtn, this._icon(LHC_DN_ICON[this._dn])); dnBtn.classList.toggle("forced", this._dn !== "auto"); }
    this._startFx();
  }

  _scheduleBolt() {
    this._boltT = setTimeout(() => {
      const f = this._el && this._el("flash");
      if (f) { f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); }
      this._scheduleBolt();
    }, 5000 + Math.random() * 10000);
  }

  _startFx() {
    if (this._fxRaf || !this._root || !this.isConnected || this._offscreen) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = 0;
    const loop = (t) => {
      this._fxRaf = requestAnimationFrame(loop);
      if (t - last < 33) return;
      last = t;
      if (!this._drawFx(t / 1000)) { cancelAnimationFrame(this._fxRaf); this._fxRaf = 0; }
    };
    this._fxRaf = requestAnimationFrame(loop);
  }

  _drawFx(t) {
    const cv = this._el && this._el("fx");
    const cfg = this._fxCfg;
    if (!cv || !cfg) return false;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return true;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); this._parts = null; }
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const starA = cfg.stars * (1 - cfg.day);
    const key = `${cfg.rain}|${cfg.snow}|${W}|${H}`;
    if (!this._parts || this._parts.key !== key) {
      const R = Math.random;
      this._parts = {
        key,
        rain: Array.from({ length: cfg.rain }, () => ({ x: R() * W, y: R() * H, l: 10 + R() * 16, v: 520 + R() * 380 })),
        snow: Array.from({ length: cfg.snow }, () => ({ x: R() * W, y: R() * H, r: 0.8 + R() * 2.2, v: 18 + R() * 30, p: R() * 6.28 })),
        stars: Array.from({ length: 110 }, () => ({ x: R() * W, y: R() * H * 0.75, r: 0.4 + R() * 1.1, s: 0.6 + R() * 2.2, p: R() * 6.28 })),
        t,
      };
    }
    const P = this._parts, dt = Math.min(0.1, t - (P.t || t)); P.t = t;
    if (starA > LHC_STARS_MIN) {
      for (const s of P.stars) {
        ctx.globalAlpha = starA * (0.35 + 0.65 * Math.abs(Math.sin(t * s.s + s.p)));
        ctx.fillStyle = "#dbe7ff";
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      }
    }
    if (P.rain.length) {
      const slant = 0.12 + cfg.wind * 0.35;
      ctx.globalAlpha = 0.32 + 0.15 * (1 - cfg.day);
      ctx.strokeStyle = cfg.day > 0.5 ? "#e6f0ff" : "#9fc2ff";
      ctx.lineWidth = 1; ctx.beginPath();
      for (const d of P.rain) {
        d.y += d.v * dt; d.x += d.v * dt * slant;
        if (d.y > H) { d.y = -d.l; d.x = Math.random() * (W + 200) - 200; }
        if (d.x > W) d.x -= W + 200;
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * slant, d.y - d.l);
      }
      ctx.stroke();
    }
    if (P.snow.length) {
      ctx.fillStyle = "#f4f8ff";
      for (const f of P.snow) {
        f.y += f.v * dt; f.x += (Math.sin(t * 0.8 + f.p) * 18 + cfg.wind * 40) * dt;
        if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
        if (f.x > W) f.x -= W;
        if (f.x < 0) f.x += W;
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(f.p);
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    return P.rain.length > 0 || P.snow.length > 0 || starA > LHC_STARS_MIN;
  }

  /* ---------- tablet: wygaszacz ---------- */
  _saverMinutes() {
    const m = Number(this._cfg.screensaver_minutes);
    if (m > 0) return m;
    return /[?&](kiosk|tablet)\b/.test(location.search) ? 3 : 0;
  }
  _armSaver() {
    clearTimeout(this._saverT);
    const m = this._saverMinutes();
    if (!m || !this._root) return;
    this._saverT = setTimeout(() => this._showSaver(), m * 60 * 1000);
  }
  _showSaver() {
    const s = this._el && this._el("saver");
    if (!s || !this.isConnected || this._edit) return;
    if (this._room) this._closePop();
    this._saverOn = true;
    s.hidden = false;
    s.classList.remove("show"); void s.offsetWidth; s.classList.add("show");
    this._renderSaver();
    clearInterval(this._clockI);
    this._clockI = setInterval(() => this._renderSaver(), 10000);
  }
  _hideSaver() {
    const s = this._el && this._el("saver");
    this._saverOn = false;
    clearInterval(this._clockI);
    if (s) s.hidden = true;
    this._armSaver();
  }
  _renderSaver() {
    const s = this._el("saver");
    if (!s || s.hidden || !this._hass) return;
    const tz = this._hass.config.time_zone, now = new Date(), loc = this._lang === "pl" ? "pl-PL" : undefined;
    let time, date;
    try {
      time = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
      date = new Intl.DateTimeFormat(loc, { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(now);
    } catch (e) { time = now.toTimeString().slice(0, 5); date = now.toDateString(); }
    const [hh, mm] = time.split(":");
    const c = this._cfg, w = this._weather();
    const [label, icon, col] = this._weatherLook(w.state);
    const th = this._s(c.main_thermostat);
    const n = this._allLights.filter((id) => this._on(id)).length;
    s.innerHTML = `
      <div class="sv-img"></div>
      <div class="sv-body">
        <div class="sv-time">${hh}<span class="sv-colon">:</span>${mm}</div>
        <div class="sv-date">${lhcEsc(date)}</div>
        <div class="sv-row">
          ${c.weather ? `<div>${this._icon(icon, `style="color:${col}"`)}<b>${this._num(w.attributes.temperature, 0)}°</b><span>${lhcEsc(label)}</span></div>` : ""}
          ${th ? `<div>${this._icon("mdi:home-thermometer-outline", 'class="amber"')}<b>${this._num(th.attributes.current_temperature)}°</b><span>${this._t("at_home")}</span></div>` : ""}
          ${this._allLights.length ? `<div>${this._icon(n ? "mdi:lightbulb-on" : "mdi:lightbulb-outline", `class="${n ? "yellow" : "grey"}"`)}<b>${n}</b><span>${this._t("lights_count", n)}</span></div>` : ""}
        </div>
        <div class="sv-hint">${this._t("tap_return")}</div>
      </div>`;
  }

  /* ---------- TRYB KALIBRACJI ---------- */
  _toggleEdit() {
    this._edit = !this._edit;
    this._sel = null; this._draw = null; this._draft = [];
    if (this._room) this._closePop();
    const house = this._el("house");
    house.classList.toggle("editing", this._edit);
    this._el("edbtn") && this._el("edbtn").classList.toggle("forced", this._edit);
    const tilt = this._el("tilt"); if (tilt) tilt.style.transform = "";
    this._fit();
    this._renderHouse();
    this._renderEditor();
  }
  _renderEditor() {
    const p = this._el("edpanel");
    if (!p) return;
    if (!this._edit) { p.hidden = true; this._el("edsvg").innerHTML = ""; return; }
    p.hidden = false;
    const r = this._sel && this._rooms.find((x) => x.id === this._sel);
    const draw = this._draw;
    p.innerHTML = `
      <div class="ed-hd">${this._icon("mdi:vector-square-edit")}<b>${this._t("ed_title")}</b><button class="round sm glass" data-edclose="1">${this._icon("mdi:close")}</button></div>
      <div class="ed-hint">${draw === "focus" ? this._t("ed_focus_hint") : draw ? this._t("ed_drawing") : this._t("ed_hint")}</div>
      <div class="ed-rooms">${this._rooms.map((x) => `<button class="mchip ${this._sel === x.id ? "on" : ""}" data-edsel="${lhcEsc(x.id)}">${lhcEsc(x.name)}</button>`).join("")}</div>
      ${r && !r.label ? `<div class="ed-acts">
        ${draw ? `<button class="mchip" data-edundo="1">${this._icon("mdi:undo")}${this._t("ed_undo")}</button><button class="mchip on" data-eddone="1">${this._icon("mdi:check")}${this._t("ed_done")}</button>`
        : `<button class="mchip" data-eddraw="shape">${this._icon("mdi:vector-polygon")}${this._t("ed_shape")}</button>
           <button class="mchip" data-eddraw="focus">${this._icon("mdi:crosshairs-gps")}${this._t("ed_focus")}</button>
           ${r.tv ? `<button class="mchip" data-eddraw="screen">${this._icon("mdi:television")}${this._t("ed_screen")}</button>` : ""}`}
      </div>` : ""}
      <div class="ed-foot"><button class="cta" data-edcopy="1">${this._icon("mdi:content-copy")}${this._t("ed_copy")}</button></div>
      <textarea class="ed-yaml" id="edyaml" hidden readonly></textarea>`;
    this._renderEdSvg();
  }
  _renderEdSvg() {
    const svg = this._el("edsvg");
    if (!svg) return;
    const pts = (a) => a.map(([x, y]) => `${Number(x)},${Number(y)}`).join(" ");
    let out = "";
    this._rooms.filter((r) => r.shape).forEach((r) => {
      out += `<polygon points="${pts(r.shape)}" class="ed-poly ${this._sel === r.id ? "sel" : ""}"/>`;
      if (r.tv && r.tv.screen) out += `<polygon points="${pts(r.tv.screen)}" class="ed-poly scr"/>`;
    });
    const r = this._sel && this._rooms.find((x) => x.id === this._sel);
    if (r && !r.label) {
      const f = this._focus(r);
      out += `<circle cx="${Number(f.x)}" cy="${Number(f.y)}" r="1.1" class="ed-focus"/>`;
    }
    if (this._draft && this._draft.length) {
      out += `<polyline points="${pts(this._draft)}" class="ed-draft"/>`;
      this._draft.forEach(([x, y]) => { out += `<circle cx="${x}" cy="${y}" r=".7" class="ed-pt"/>`; });
    }
    svg.innerHTML = out;
    svg.classList.toggle("drawing", !!this._draw);
  }
  _houseXY(e) {
    const rect = this._el("tilt").getBoundingClientRect();
    return [Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10, Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10];
  }
  _edPointerDown(e) {
    if (!this._edit) return;
    const path = e.composedPath();
    const svg = this._el("edsvg");
    if (this._draw && path.includes(svg)) {
      const p = this._houseXY(e);
      const r = this._rooms.find((x) => x.id === this._sel);
      if (this._draw === "focus") { r.focus = { x: p[0], y: p[1] }; this._draw = null; this._renderEditor(); return; }
      this._draft.push(p);
      this._renderEdSvg();
      return;
    }
    /* przeciąganie panelu kalibracji za nagłówek */
    const hd = path.find((n) => n.classList && n.classList.contains("ed-hd"));
    if (hd && !path.find((n) => n.tagName === "BUTTON")) {
      e.preventDefault();
      const panel = this._el("edpanel"), box = this._el("house").getBoundingClientRect(), pr = panel.getBoundingClientRect();
      const ox = e.clientX - pr.left, oy = e.clientY - pr.top;
      const mv = (ev) => {
        panel.style.left = `${Math.max(0, Math.min(box.width - pr.width, ev.clientX - box.left - ox)) / box.width * 100}%`;
        panel.style.top = `${Math.max(0, Math.min(box.height - 40, ev.clientY - box.top - oy)) / box.height * 100}%`;
      };
      const upP = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", upP); };
      window.addEventListener("pointermove", mv);
      window.addEventListener("pointerup", upP);
      return;
    }
    const rz = path.find((n) => n.dataset && n.dataset.rz);
    const chip = path.find((n) => n.dataset && n.dataset.chip);
    if (!chip) return;
    e.preventDefault();
    const r = this._rooms.find((x) => x.id === chip.dataset.chip);
    if (!r) return;
    if (this._sel !== r.id) { this._sel = r.id; this._renderEditor(); }
    const rect = this._el("tilt").getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY, o = { x: r.x, y: r.y, w: r.w, h: r.h };
    const move = (ev) => {
      const dx = ((ev.clientX - sx) / rect.width) * 100, dy = ((ev.clientY - sy) / rect.height) * 100;
      if (rz) { r.w = Math.max(4, Math.round((o.w + dx) * 10) / 10); r.h = Math.max(3, Math.round((o.h + dy) * 10) / 10); }
      else { r.x = Math.round((o.x + dx) * 10) / 10; r.y = Math.round((o.y + dy) * 10) / 10; }
      const el = this._root.querySelector(`[data-chip="${CSS.escape(r.id)}"]`);
      if (el) { el.style.left = `${r.x}%`; el.style.top = `${r.y}%`; el.style.width = `${r.w}%`; el.style.height = `${r.h}%`; }
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); this._renderHouse(); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  _edFinish() {
    const r = this._rooms.find((x) => x.id === this._sel);
    if (r && this._draft.length > 2) {
      if (this._draw === "shape") { r.shape = this._draft; r.glow = this._bbox(r.shape); }
      if (this._draw === "screen" && r.tv) r.tv.screen = this._draft;
    }
    this._draw = null; this._draft = [];
    /* przebuduj warstwy z nowymi obrysami */
    const z = this._el("zoomer");
    z.querySelectorAll(".shades,.leds,.tvs").forEach((n) => n.remove());
    z.querySelector(".daylight").insertAdjacentHTML("afterend", this._layersHtml());
    this._renderHouse();
    this._renderEditor();
  }
  _edYaml() {
    const byId = Object.fromEntries(this._rooms.map((r) => [r.id, r]));
    const r1 = (v) => Math.round(Number(v) * 10) / 10;
    const rooms = lhcArr(this._cfg.rooms).map((src, i) => {
      const id = String(src.id || `room${i + 1}`);
      const r = byId[id];
      const out = { ...src };
      delete out.x; delete out.y; delete out.w; delete out.h;
      if (!src.id) out.id = id;
      if (!r) return out;
      out.chip = { x: r1(r.x), y: r1(r.y), w: r1(r.w), h: r1(r.h) };
      if (r.shape) out.shape = r.shape.map(([x, y]) => [r1(x), r1(y)]);
      if (r.focus) out.focus = { x: r1(r.focus.x), y: r1(r.focus.y) };
      if (r.tv && r.tv.screen) out.tv = { ...(src.tv || {}), screen: r.tv.screen.map(([x, y]) => [r1(x), r1(y)]) };
      return out;
    });
    return `rooms:\n${lhcYaml(rooms, 1)}\n`;
  }
  async _edCopy() {
    const y = this._edYaml();
    const ta = this._el("edyaml");
    try {
      await navigator.clipboard.writeText(y);
      alert(this._t("ed_copied"));
    } catch (e) {
      ta.hidden = false; ta.value = y; ta.focus(); ta.select();
      const hint = document.createElement("div");
      hint.className = "ed-hint"; hint.textContent = this._t("ed_yaml_manual");
      ta.before(hint);
    }
  }

  /* ---------- interakcje ---------- */
  _fire(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true })); }
  _more(id) { this._fire("hass-more-info", { entityId: id }); }

  _click(e) {
    const path = e.composedPath();
    const stop = path.indexOf(this._root);
    const keys = ["hostroom", "fnav", "toggle", "hstep", "htoggle", "hsel", "more", "nav", "tile", "room", "scene", "roomlights", "dn", "heatmap", "wake", "edit", "edsel", "eddraw", "edundo", "eddone", "edcopy", "edclose", "close"];
    const t = (stop >= 0 ? path.slice(0, stop) : path).find((n) => n.dataset && Object.keys(n.dataset).some((k) => keys.includes(k)));
    if (!t) return;
    const d = t.dataset;
    e.stopPropagation();
    if (d.wake) return this._hideSaver();
    if (d.fnav) return this._panFloor(Number(d.fnav));
    if (d.edit || d.edclose) return this._toggleEdit();
    if (this._edit) {
      if (d.edsel) { this._sel = d.edsel; this._draw = null; this._draft = []; this._renderHouse(); return this._renderEditor(); }
      if (d.eddraw) { this._draw = d.eddraw; this._draft = []; return this._renderEditor(); }
      if (d.edundo) { this._draft.pop(); return this._renderEdSvg(); }
      if (d.eddone) return this._edFinish();
      if (d.edcopy) return this._edCopy();
      if (d.room || d.close !== undefined) return;
    }
    if (d.close !== undefined) return this._closePop();
    if (d.dn) {
      this._dn = LHC_DN[(LHC_DN.indexOf(this._dn) + 1) % LHC_DN.length];
      this._save("lhc-dn", this._dn);
      this._renderAmbient();
      return this._updateLayers();
    }
    if (d.heatmap) {
      this._heatmap = !this._heatmap;
      this._save("lhc-heatmap", this._heatmap ? "1" : "0");
      this._el("house").classList.toggle("heatmap", this._heatmap);
      this._el("hmbtn").classList.toggle("on", this._heatmap);
      return this._renderHouse();
    }
    if (d.toggle) {
      const dom = d.toggle.split(".")[0];
      return this._hass.callService(["switch", "light", "fan", "input_boolean"].includes(dom) ? dom : "homeassistant", "toggle", { entity_id: d.toggle });
    }
    if (d.roomlights) {
      const ids = (this._lights[d.roomlights] || []).filter((id) => this._ok(id));
      const anyOn = ids.some((id) => this._on(id));
      return this._hass.callService("homeassistant", anyOn ? "turn_off" : "turn_on", { entity_id: ids });
    }
    if (d.room) {
      if (this._room === d.room) return this._closePop();
      return this._openRoom(d.room);
    }
    if (d.scene) return this._runScene(d.scene);
    if (d.tile) return this._runTile(d.tile);
    if (d.hstep) return this._heatStep(d.hstep);
    if (d.htoggle !== undefined) return this._heatToggle(d.htoggle);
    if (d.hsel !== undefined) return; // the option list handles its own change
    if (d.hostroom) { this._closePop(); return this.openHostRoom(d.hostroom); }
    if (d.nav) return lhcNavigate(d.nav);
    if (d.more) return this._more(d.more);
  }

  async _runTile(key) {
    const [side, index] = key.split(":");
    const tile = this._sideEntities[side]?.[index];
    if (!tile) return;
    const action = tile.tap_action || { action: "more-info" };
    if (action.action === "more-info" && tile.entity) return this._more(tile.entity);
    if (action.action === "navigate" && /^\/(?![\/\\])/.test(action.navigation_path || "")) return lhcNavigate(action.navigation_path);
    if (action.action !== "perform-action" || !tile.entity || !/^[a-z0-9_]+\.[a-z0-9_]+$/.test(action.perform_action || "")) return;
    if (!window.confirm(action.confirmation || this._t("tile_confirm", this._name(tile.entity, tile.name)))) return;
    try {
      await lhcRunActions(this._hass, [{ perform_action: action.perform_action, target: { entity_id: tile.entity } }]);
    } catch (err) {
      console.error("living-house-card tile", err);
      this._fire("hass-notification", { message: this._t("tile_error") });
    }
  }

  async _runScene(id) {
    const s = this._scenes.find((x) => x.id === id);
    if (!s) return;
    if (s.confirm && !confirm(s.confirm)) return;
    try {
      await lhcRunActions(this._hass, s.actions || s.tap_actions || []);
    } catch (err) {
      console.error("living-house-card scene", err);
      return;
    }
    this._scene = id;
    this._save("lhc-scene", id);
    this._renderScenes();
  }
}

const LHC_HOUSE_STYLE = `:host{display:block;container-type:inline-size;--txt:#eaf2ff;--dim:#9fb0cd;--line:rgba(255,255,255,.12);
  font-family:"Inter","Segoe UI",Roboto,system-ui,sans-serif;color:var(--txt)}
*{box-sizing:border-box}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
ha-icon{--mdc-icon-size:20px;display:inline-flex}

/* ---------- tło ---------- */
.outer{position:relative;overflow:hidden;background:#040913;min-height:calc(100vh - var(--header-height,56px))}
.bg{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.bg>*{position:absolute;inset:0}
.night{background:radial-gradient(ellipse at 50% 0%,#0d1730 0%,#040913 65%)}
.blur-img{inset:-12%;background:var(--img) center/cover no-repeat;filter:blur(70px) saturate(1.5) brightness(.42);transform:scale(1.15)}
.sky{opacity:calc(var(--day,0) * .95);transition:opacity 2s;
  background:linear-gradient(180deg,#4a8bd6 0%,#6aa3de 22%,#3d6a9f 52%,#1d3456 78%,#0f1d33 100%);
  filter:brightness(calc(1 - .5 * var(--cloud,0))) saturate(calc(1 - .55 * var(--cloud,0)))}
.dusk{opacity:var(--dusk,0);transition:opacity 2s;
  background:linear-gradient(0deg,rgba(255,138,76,.55) 0%,rgba(244,114,182,.25) 28%,rgba(124,58,237,.12) 48%,transparent 66%)}
.sun-glow{opacity:calc(var(--day,0) * (1 - var(--cloud,0)));transition:opacity 2s;
  background:radial-gradient(circle at 84% 8%,rgba(255,236,170,.75) 0,rgba(255,214,140,.35) 7%,rgba(255,200,120,.08) 22%,transparent 40%)}
.orb{inset:auto;border-radius:50%;filter:blur(60px);animation:drift 22s ease-in-out infinite alternate}
.o1{width:38%;height:48%;left:-6%;top:12%;background:#1d4ed8;opacity:calc(.55 * (1 - var(--day,0) * .7))}
.o2{width:32%;height:42%;right:-6%;top:30%;background:#7c3aed;animation-delay:-8s;opacity:calc(.35 * (1 - var(--day,0) * .7))}
.o3{width:30%;height:35%;left:35%;bottom:-18%;background:#f59e0b;animation-delay:-14s;opacity:.18}
.clouds{opacity:var(--cloud,0);transition:opacity 2s}
.cl{position:absolute;inset:auto;border-radius:50%;filter:blur(26px);
  background:radial-gradient(closest-side,rgba(var(--cc,140,155,190),.7),rgba(var(--cc,140,155,190),.25) 55%,transparent);
  animation:cloud linear infinite}
.c1{width:46%;height:26%;top:2%;left:-50%;animation-duration:95s;animation-delay:-20s}
.c2{width:38%;height:22%;top:16%;left:-50%;animation-duration:130s;animation-delay:-70s}
.c3{width:54%;height:30%;top:-6%;left:-50%;animation-duration:160s;animation-delay:-120s}
.c4{width:34%;height:20%;top:30%;left:-50%;animation-duration:110s;animation-delay:-45s;opacity:.6}
.c5{width:42%;height:24%;top:8%;left:-50%;animation-duration:145s;animation-delay:-5s}
.fog{opacity:calc(var(--fog,0) * .7);filter:blur(30px);animation:fog 40s ease-in-out infinite alternate;
  background:linear-gradient(180deg,transparent 30%,rgba(190,205,225,.35) 55%,rgba(190,205,225,.15) 70%,rgba(190,205,225,.4) 88%)}
.fx{width:100%;height:100%}
.vignette{background:radial-gradient(ellipse 30% 42% at 50% 50%,rgba(6,10,18,.92),rgba(6,10,18,.55) 60%,transparent 100%),radial-gradient(ellipse 80% 70% at 50% 45%,transparent 30%,rgba(3,7,16,calc(.75 - .45 * var(--day,0))) 100%)}
.flash{background:#dfe8ff;opacity:0}
.flash.go{animation:bolt 1.1s ease-out}

/* ---------- szkło (frosted) ---------- */
.glass{position:relative;
  background:linear-gradient(150deg,rgba(255,255,255,.11) 0%,rgba(255,255,255,.035) 45%,rgba(255,255,255,.02) 100%),rgba(12,20,40,.38);
  border:1px solid rgba(255,255,255,.13);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.22),inset 0 -1px 0 rgba(255,255,255,.04),0 14px 44px rgba(0,0,0,.45);
  backdrop-filter:blur(22px) saturate(160%);-webkit-backdrop-filter:blur(22px) saturate(160%)}
.glass::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background:radial-gradient(120% 60% at 0% 0%,rgba(255,255,255,.10),transparent 55%)}

/* ---------- układ ---------- */
.wrap{position:relative;display:grid;gap:14px;padding:14px 18px 16px;
  grid-template-columns:260px minmax(0,1fr) 270px;grid-template-rows:auto minmax(0,1fr) auto;
  grid-template-areas:"hd hd hd" "l c r" "sc sc sc"}
.outer.fit{display:flex;align-items:center;justify-content:center;min-height:0}
.outer.fit .wrap{width:${LHC_BASE_W}px;height:${LHC_BASE_H}px;zoom:var(--z,1);grid-template-rows:60px minmax(0,1fr) 98px}
.hd{grid-area:hd;display:flex;align-items:center;gap:18px;min-width:0}
.left{grid-area:l;display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0}
.right{grid-area:r;display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0}
.outer.fit .status,.outer.fit .energy{flex:1;min-height:0}
.stage{grid-area:c;position:relative;min-width:0;min-height:0;display:grid;place-items:center}
.outer.fit .stage{container-type:size}
.house{position:relative;width:100%;max-width:980px;aspect-ratio:var(--ratio,1.11);container-type:inline-size;user-select:none;perspective:1600px}
.outer.fit .house{width:min(100cqw,calc(100cqh * var(--ratio,1.11)));max-width:none}
/* tall houses: bigger, the visible window moves floor by floor */
.outer.fit .stage.tall{overflow:hidden;place-items:start center}
.outer.fit .stage.tall .house{width:min(100cqw,calc(100cqh * 1.3));top:0;transition:top .6s cubic-bezier(.3,.8,.2,1)}
.stage.tall .hm-btn{top:calc(var(--vtop,0%) + 1%)}
.stage.tall .legend{bottom:auto;top:calc(var(--vtop,0%) + var(--vh,100%) - 6%)}
.stage.tall .pop{top:var(--vy,50%);max-height:calc(var(--vh,100%) * .9)}
.stage.tall .pop.center{top:calc(var(--vtop,0%) + var(--vh,100%) - 3%);bottom:auto;transform:translate(-50%,-100%)}
.fnav{position:absolute;z-index:6;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;color:#e0f2fe;cursor:pointer;
  left:min(calc(50% + min(50cqw, 65cqh) + 14px), calc(100% - 54px));
  background:rgba(37,99,235,.28);border:1px solid rgba(147,197,253,.55);box-shadow:0 0 18px rgba(59,130,246,.35);opacity:.85;transition:opacity .25s,transform .25s}
.fnav ha-icon{--mdc-icon-size:30px}
.fnav:hover{opacity:1;transform:scale(1.1)}
.fnav.up{top:calc(50% - 56px)}.fnav.down{top:calc(50% + 8px)}
.fnav[hidden]{visibility:hidden;display:grid}
.house.zoomed ~ .fnav{opacity:0;pointer-events:none}
.scenes{grid-area:sc;display:flex;gap:12px;justify-content:center;align-items:center;overflow-x:auto;padding:4px 2px;scrollbar-width:none}
.scenes::-webkit-scrollbar,.nav::-webkit-scrollbar{display:none}

/* ---------- nagłówek ---------- */
.brand{display:flex;align-items:center;gap:12px;flex:none}
.logo{--mdc-icon-size:42px;color:#5b9dff;filter:drop-shadow(0 0 10px rgba(80,140,255,.75))}
.title{font-size:23px;font-weight:600;letter-spacing:.2px;white-space:nowrap}
.subtitle{font-size:13.5px;color:var(--dim)}
.nav{display:flex;gap:9px;flex:1;justify-content:center;overflow-x:auto;scrollbar-width:none;padding:6px}
.pill{display:flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;white-space:nowrap;font-size:14.5px;transition:border-color .2s,box-shadow .2s,transform .2s}
.pill ha-icon{--mdc-icon-size:18px;color:#c8d6f0}
.pill:hover{border-color:rgba(147,197,253,.5);transform:translateY(-1px)}
.pill.active{background:linear-gradient(180deg,rgba(59,130,246,.45),rgba(29,78,216,.22));border-color:#3b82f6;box-shadow:0 0 18px rgba(59,130,246,.55),inset 0 0 12px rgba(59,130,246,.3),inset 0 1px 0 rgba(255,255,255,.3)}
.tools{display:flex;gap:10px;flex:none}
.round{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;transition:border-color .2s}
.round:hover{border-color:rgba(147,197,253,.5)}
.round ha-icon{--mdc-icon-size:22px}
.round.sm{width:32px;height:32px}.round.sm ha-icon{--mdc-icon-size:17px}

/* ---------- panele ---------- */
.panel{border-radius:18px;padding:13px 16px;overflow:hidden}
.outer.fit aside:has(.side-entities){overflow-y:auto}
/* small landscape tablets: compact canvas */
.outer.fit.compact .wrap{width:${LHC_COMPACT_W}px;height:${LHC_COMPACT_H}px;gap:10px;padding:10px 12px 12px;
  grid-template-columns:232px minmax(0,1fr) 240px;grid-template-rows:52px minmax(0,1fr) 78px}
.outer.fit.compact aside{overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(147,197,253,.35) transparent}
.outer.fit.compact aside>.panel{flex-shrink:0}
.outer.fit.compact .status,.outer.fit.compact .energy{flex:1 0 auto}
.outer.fit.compact .scene{width:126px;height:74px}
.outer.fit.compact .round{width:42px;height:42px}
/* cards embedded in side panels */
.side-card{margin:6px 0;border-radius:14px;overflow:hidden;
  --ha-card-background:rgba(4,9,20,.35);--card-background-color:rgba(4,9,20,.35);--ha-card-box-shadow:none;
  --ha-card-border-width:0;--ha-card-border-radius:14px;--primary-text-color:#e8eefc;--secondary-text-color:#9fb0cc}
.side-card:first-child{margin-top:0}.side-card:last-child{margin-bottom:0}
.card-error{padding:10px;font-size:12px;color:var(--dim)}
.outer.fit aside:has(.side-entities)>.panel{flex-shrink:0}
.outer.fit aside:has(.side-entities)>.status,.outer.fit aside:has(.side-entities)>.energy{flex:1 0 auto}
.side-entity{display:flex;align-items:center;gap:8px;width:100%;min-height:42px;padding:4px 0;border:0;background:none;color:inherit;text-align:left;cursor:pointer;font:inherit}
.side-entity span{flex:1;overflow-wrap:anywhere}
.side-entity strong{max-width:55%;overflow-wrap:anywhere;text-align:right}
.p-title{display:flex;align-items:center;gap:9px;font-size:18px;font-weight:600;margin-bottom:6px}
.t-ic{--mdc-icon-size:22px}
.dim{color:var(--dim);font-size:14px;font-weight:400}
.muted{color:var(--dim);font-size:13px}.pad{padding:8px 4px}
.blue{color:#60a5fa}.amber{color:#f59e4c}.yellow{color:#facc15}.green{color:#4ade80}.mint{color:#5eead4}.grey{color:#64748b}.hot{color:#fb7a3c}
[data-more],[data-room]{cursor:pointer}

.w-top{display:flex;align-items:center;gap:12px}
.w-icon ha-icon{--mdc-icon-size:64px;filter:drop-shadow(0 4px 14px rgba(255,220,140,.25));animation:float 6s ease-in-out infinite}
.w-temp{font-size:42px;font-weight:300;line-height:1;color:#dbe9ff}
.w-temp span{font-size:26px}
.w-cond{font-size:14.5px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
.w-loc{font-size:12.5px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
.stale{color:#f59e0b}
.w-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px;font-size:14px}
.w-grid div{display:flex;align-items:center;gap:7px}
.w-grid ha-icon{--mdc-icon-size:18px}

.status{display:flex;flex-direction:column}
.s-head{display:flex;align-items:center;gap:10px;padding-bottom:9px;border-bottom:1px solid var(--line);font-size:14.5px}
.s-head ha-icon{--mdc-icon-size:24px}
.s-row{display:flex;align-items:center;gap:13px;padding:8px 6px;margin:0 -6px;border-bottom:1px solid var(--line);border-radius:10px;transition:background .2s;flex:1}
.s-row:hover{background:rgba(255,255,255,.05)}
.s-row:last-child{border-bottom:0}
.s-ic{--mdc-icon-size:27px;flex:none}
.s-name{font-size:14.5px;font-weight:500}.s-val{font-size:12.8px;color:var(--dim);margin-top:1px}

.h-row{display:flex;align-items:center;gap:10px;padding:2px 6px;margin:0 -6px;border-radius:10px;transition:background .2s}
.h-row:hover{background:rgba(255,255,255,.05)}
.h-ic ha-icon{--mdc-icon-size:22px}
.h-row.on .h-ic ha-icon{filter:drop-shadow(0 0 6px rgba(251,122,60,.8));animation:pulse 2s ease-in-out infinite}
.h-name{flex:1;font-size:14px;line-height:1.15}.h-name small{display:block;font-size:11px;color:var(--dim)}
.h-val{font-size:14px;padding:5px 9px;border-radius:10px;background:rgba(4,9,20,.45);border:1px solid var(--line);min-width:60px;text-align:center}
.h-btn{flex:none;width:26px;height:26px;border-radius:50%;border:1px solid var(--line);background:rgba(4,9,20,.35);color:inherit;font:600 15px/1 inherit;cursor:pointer;display:grid;place-items:center;padding:0}
.h-btn:hover{background:rgba(255,255,255,.08)}
.h-row .h-btn{margin:0 -4px}
.h-ctl{cursor:pointer}
.h-ctl strong{flex:none;min-width:56px;text-align:center}
.pend{color:#fbbf24!important}
.power.small{width:30px;height:30px;flex:none;background:none;cursor:pointer}.power.small ha-icon{--mdc-icon-size:18px}
.h-sel{flex:none;max-width:48%;padding:4px 6px;border-radius:8px;border:1px solid var(--line);background:rgba(4,9,20,.55);color:inherit;font:12px inherit}

.a-row{display:flex;align-items:center;gap:12px;padding:6px 0}
.a-row+.a-row{border-top:1px solid var(--line)}
.a-dev{--mdc-icon-size:28px;color:#cbd5e1}
.a-name{flex:1;font-size:14.5px}.a-name small{display:block;font-size:12px;color:var(--dim)}
.a-val{font-size:14.5px}
.power{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;color:#64748b;border:1px solid var(--line);transition:.25s}
.power.on{color:#4ade80;border-color:rgba(74,222,128,.55);box-shadow:0 0 14px rgba(74,222,128,.5),inset 0 0 8px rgba(74,222,128,.25)}

.energy{display:flex;flex-direction:column}
.e-now{font-size:34px;font-weight:500;color:#7cc4ff;line-height:1.1;text-shadow:0 0 18px rgba(96,165,250,.45)}.e-now span{font-size:24px;color:#cfe3ff}
.spark{flex:1 1 0;min-height:18px;max-height:70px;margin:2px 0 4px}.spark svg{width:100%;height:100%;display:block;overflow:visible}
.spark .line{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 1.6s ease-out forwards}
.spark .live{animation:blink 1.6s ease-in-out infinite;filter:drop-shadow(0 0 4px #34d399)}
.e-row{display:flex;justify-content:space-between;font-size:14px;padding:3px 0;color:var(--dim)}.e-row b{color:var(--txt);font-weight:500}

/* ---------- dom ---------- */
.tilt{position:absolute;inset:0;transition:transform .35s ease-out;overflow:hidden;border-radius:24px;
  -webkit-mask-image:radial-gradient(ellipse 62% 60% at 50% 50%,#000 70%,transparent 100%);mask-image:radial-gradient(ellipse 62% 60% at 50% 50%,#000 70%,transparent 100%)}
.house:not(.zoomed) .tilt{-webkit-mask-image:none;mask-image:none;overflow:visible}
.zoomer{position:absolute;inset:0;transition:transform .9s cubic-bezier(.2,.75,.15,1);will-change:transform}
.zoomer img,.daylight{transition:filter 1.5s,opacity 1.5s;
  filter:brightness(calc((1 + .2 * var(--day,0)) * var(--hmb,1))) saturate(calc((1 - .1 * var(--day,0)) * var(--hms,1)))}
.house.heatmap{--hmb:.8;--hms:.4}
.daylight{position:absolute;inset:0;pointer-events:none;mix-blend-mode:soft-light;opacity:calc(var(--day,0) * .9);
  background:linear-gradient(180deg,rgba(200,228,255,.9),rgba(255,240,215,.6));
  -webkit-mask-image:radial-gradient(ellipse 60% 58% at 50% 50%,#000 68%,transparent 100%);mask-image:radial-gradient(ellipse 60% 58% at 50% 50%,#000 68%,transparent 100%)}
.zoomer img{width:100%;height:100%;display:block;border-radius:6px;
  -webkit-mask-image:radial-gradient(ellipse 60% 58% at 50% 50%,#000 68%,transparent 100%);mask-image:radial-gradient(ellipse 60% 58% at 50% 50%,#000 68%,transparent 100%)}
.glows,.chips{position:absolute;inset:0}
.glows{pointer-events:none}
.glow{position:absolute;border-radius:50%;transition:opacity 1.2s ease,background 1.2s ease}
.glow.dark{background:radial-gradient(closest-side,rgba(2,6,18,.55),rgba(2,6,18,0))}
.glow.lit{background:radial-gradient(closest-side,rgba(255,190,110,.18),rgba(255,190,110,0));mix-blend-mode:screen;animation:breathe 6s ease-in-out infinite}
/* światła pokoi, LED, telewizory */
.shades,.leds,.tvs{position:absolute;inset:0;pointer-events:none;transition:opacity .6s}
.shades{filter:blur(5px)}
.shade{position:absolute;inset:0;opacity:0;transition:opacity 1.4s ease;
  background:linear-gradient(170deg,rgb(10,16,38) 0%,rgb(4,8,20) 60%,rgb(3,6,14) 100%)}
.leds{filter:blur(7px);mix-blend-mode:screen}
.led{position:absolute;inset:0;opacity:0;transition:opacity 1.2s ease;
  background:radial-gradient(ellipse at 50% 35%,rgba(var(--led,255,120,200),.45),rgba(var(--led,255,120,200),.14) 60%,transparent 92%)}
.tvglow-clip{position:absolute;inset:0}
.tvglow{position:absolute;border-radius:50%;opacity:0;transition:opacity 1.2s;mix-blend-mode:screen;filter:blur(6px);
  background:radial-gradient(closest-side,rgba(110,150,255,.6),rgba(150,95,255,.28) 55%,transparent)}
.tvglow.on{animation:tv 5.5s ease-in-out infinite}
.tvscreen{position:absolute;inset:0;opacity:0;transition:opacity 1.2s;
  background:linear-gradient(140deg,#06080e 0%,#141a27 42%,#0b0f18 58%,#05070c 100%)}
.tvscreen.off{opacity:.97}
.l-ic.tvc{color:#a78bfa}
.house.heatmap .shades,.house.heatmap .leds,.house.heatmap .tvglow-clip{opacity:0}
.glow.hm{mix-blend-mode:color;background:radial-gradient(closest-side,hsla(var(--h),95%,52%,.95),hsla(var(--h),95%,52%,.6) 55%,hsla(var(--h),95%,52%,0) 100%);animation:none}
.glow.hm::after{content:"";position:absolute;inset:8%;border-radius:50%;mix-blend-mode:screen;background:radial-gradient(closest-side,hsla(var(--h),95%,60%,.28),transparent);animation:breathe 4s ease-in-out infinite}
.chip.hmc{border-color:hsla(var(--h),90%,62%,.75);box-shadow:0 0 1.8cqw hsla(var(--h),90%,55%,.5),inset 0 1px 0 rgba(255,255,255,.2)}
.chip.hmc .c-line span{color:hsl(var(--h),95%,75%);font-weight:600}
.hm-btn{position:absolute;top:1%;right:1%;z-index:4;display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;font-size:13px;transition:.25s}
.hm-btn ha-icon{--mdc-icon-size:17px;color:#fdba74}
.hm-btn:hover{border-color:rgba(253,186,116,.6)}
.hm-btn.on{border-color:#fb923c;background:linear-gradient(180deg,rgba(251,146,60,.4),rgba(234,88,12,.15));box-shadow:0 0 16px rgba(251,146,60,.5),inset 0 1px 0 rgba(255,255,255,.25)}
.legend{position:absolute;left:50%;bottom:1.5%;transform:translateX(-50%);z-index:4;display:none;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;font-size:12px;color:var(--dim)}
.legend i{width:130px;height:8px;border-radius:4px;background:linear-gradient(90deg,hsl(215,90%,55%),hsl(200,90%,55%),hsl(165,90%,50%),hsl(95,90%,50%),hsl(48,95%,55%),hsl(30,95%,55%),hsl(8,95%,55%))}
.house.heatmap .legend{display:flex}
.house.zoomed .hm-btn,.house.zoomed .legend{opacity:0;visibility:hidden;pointer-events:none;-webkit-backdrop-filter:none;backdrop-filter:none}
#dn.forced{border-color:rgba(251,191,36,.6);box-shadow:0 0 12px rgba(251,191,36,.35),inset 0 1px 0 rgba(255,255,255,.2)}

/* ---------- wygaszacz (tablet) ---------- */
.saver{position:fixed;inset:0;z-index:50;background:radial-gradient(ellipse at 50% 30%,#0b1428,#02050c 70%);display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden}
.saver[hidden]{display:none}
.saver.show{animation:fadein 1.2s ease both}
.sv-img{position:absolute;inset:0;background:var(--img) center/contain no-repeat;opacity:.18;animation:kenburns 50s ease-in-out infinite alternate}
.sv-body{position:relative;text-align:center;animation:wander 90s ease-in-out infinite alternate}
.sv-time{font-size:clamp(90px,17vw,240px);font-weight:200;line-height:1;letter-spacing:-.02em;color:#e8f1ff;text-shadow:0 0 50px rgba(96,165,250,.35)}
.sv-colon{animation:blink 2s steps(1) infinite;padding:0 .02em}
.sv-date{font-size:clamp(18px,2.6vw,32px);color:var(--dim);margin:8px 0 36px}
.sv-date::first-letter{text-transform:uppercase}
.sv-row{display:flex;gap:clamp(20px,5vw,56px);justify-content:center;flex-wrap:wrap}
.sv-row>div{display:flex;align-items:center;gap:10px}
.sv-row ha-icon{--mdc-icon-size:clamp(26px,3vw,38px)}
.sv-row b{font-size:clamp(24px,3.2vw,40px);font-weight:400}
.sv-row span{color:var(--dim);font-size:clamp(13px,1.4vw,17px)}
.sv-hint{margin-top:44px;color:#475569;font-size:14px;letter-spacing:.08em}
.spot{position:absolute;inset:-2px;opacity:0;pointer-events:none;transition:opacity .7s ease;cursor:zoom-out;
  background:radial-gradient(circle at var(--sx,50%) var(--sy,50%),transparent 0,transparent 24%,rgba(3,7,16,.55) 46%,rgba(3,7,16,.82) 75%)}
.house.zoomed .spot{opacity:1;pointer-events:auto}
/* zoomed in: labels fade out, then are removed from rendering. opacity:0 alone left their
   frosted-glass blur (backdrop-filter) visible as a matte patch on some GPUs. */
.chips{transition:opacity .35s ease,transform .35s ease,visibility 0s}
.house.zoomed .chips{opacity:0;visibility:hidden;pointer-events:none;transform:scale(.96);transition:opacity .35s ease,transform .35s ease,visibility 0s .35s}
.house.zoomed .chip{-webkit-backdrop-filter:none;backdrop-filter:none}

.chip{position:absolute;display:flex;flex-direction:column;justify-content:center;gap:.35cqw;padding:.5cqw 1.1cqw;border-radius:1.2cqw;
  background:linear-gradient(150deg,rgba(255,255,255,.14),rgba(255,255,255,.04) 50%),rgba(10,16,30,.55);
  text-align:left;overflow:hidden;white-space:nowrap;font-size:clamp(8px,1.62cqw,17px);
  transition:border-color .3s,box-shadow .3s,transform .2s;backdrop-filter:blur(14px) saturate(150%);-webkit-backdrop-filter:blur(14px) saturate(150%)}
.chip:hover{transform:translateY(-2px) scale(1.03);border-color:rgba(147,197,253,.6);box-shadow:0 0 2.2cqw rgba(59,130,246,.45),inset 0 1px 0 rgba(255,255,255,.25)}
.chip.lit{border-color:rgba(250,204,21,.35)}
.chip.heat{box-shadow:0 0 1.6cqw rgba(251,122,60,.35),inset 0 1px 0 rgba(255,255,255,.2)}
.chip.label{flex-direction:row;align-items:center;gap:.8cqw;border-radius:999px;font-size:clamp(9px,1.95cqw,20px);cursor:default}
.chip.label:hover{transform:none;box-shadow:inset 0 1px 0 rgba(255,255,255,.22);border-color:rgba(255,255,255,.13)}
.chip ha-icon{--mdc-icon-size:clamp(10px,2cqw,21px)}
.chip.label ha-icon{--mdc-icon-size:clamp(11px,2.5cqw,26px)}
.c-top{display:flex;align-items:center;gap:.7cqw;font-weight:600}
.c-line{display:flex;align-items:center;gap:.8cqw;color:#e6eefc}
.c-line .small{color:var(--dim);font-size:.85em}
.dot{width:.5cqw;height:.5cqw;border-radius:50%;background:#94a3b8;margin-left:.2cqw}
.ping{position:absolute;top:.7cqw;right:.8cqw;width:.75cqw;height:.75cqw;border-radius:50%}
.ping.hot{background:#fb7a3c}.ping.mint{background:#5eead4}
.ping::after{content:"";position:absolute;inset:0;border-radius:50%;background:inherit;animation:ping 1.8s cubic-bezier(0,0,.2,1) infinite}

/* ---------- panel pokoju ---------- */
.pop{position:absolute;z-index:5;border-radius:20px;padding:14px 16px;overflow:auto;scrollbar-width:thin;
  right:2%;top:50%;transform:translateY(-50%);width:min(44%,380px);max-height:92%;
  background:linear-gradient(150deg,rgba(255,255,255,.13),rgba(255,255,255,.03) 50%),rgba(8,14,28,.62)}
.pop.center{left:50%;right:auto;top:auto;bottom:3%;transform:translateX(-50%)}
.pop[hidden]{display:none}
.pop.show{animation:popin .55s cubic-bezier(.2,.8,.2,1) both}
.pop.center.show{animation:popinc .45s cubic-bezier(.2,.8,.2,1) both}
.pop-hd{display:flex;justify-content:space-between;align-items:center;font-size:19px;font-weight:600;margin-bottom:8px}
.hero{display:flex;gap:16px;padding:6px 0 10px}
.hero-v{display:flex;align-items:baseline;gap:4px}
.hero-v ha-icon{--mdc-icon-size:20px;align-self:center}
.hero-v b{font-size:26px;font-weight:500}.hero-v span{color:var(--dim);font-size:14px}
.tags{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.tag{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;padding:5px 10px;border-radius:999px;border:1px solid var(--line);background:rgba(255,255,255,.05)}
.tag ha-icon{--mdc-icon-size:15px}
.tag.hot{color:#fdba74;border-color:rgba(251,122,60,.4)}
.tag.btn:hover{border-color:rgba(147,197,253,.6);background:rgba(59,130,246,.15)}
.p-row{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid var(--line)}
.p-main{flex:1;display:flex;align-items:center;gap:12px;font-size:14px}
.p-main small{color:var(--dim);font-size:12px}
.p-ic{--mdc-icon-size:21px;color:#94a3b8}
.tog{width:44px;height:24px;border-radius:12px;background:rgba(100,116,139,.45);position:relative;flex:none;transition:.25s;border:1px solid var(--line)}
.tog i{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#cbd5e1;transition:.25s}
.tog.on{background:#2563eb;box-shadow:0 0 12px rgba(59,130,246,.65)}.tog.on i{left:22px;background:#fff}

/* ---------- sceny ---------- */
.scene{flex:none;width:150px;height:90px;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:transform .2s,border-color .2s,box-shadow .2s}
.scene ha-icon{--mdc-icon-size:30px;margin-bottom:3px;transition:transform .3s}
.scene:hover{transform:translateY(-3px);border-color:rgba(147,197,253,.5)}
.scene:hover ha-icon{transform:scale(1.12)}
.scene:active{transform:translateY(0) scale(.97)}
.scene.active{background:linear-gradient(180deg,rgba(59,130,246,.5),rgba(29,78,216,.2));border:1.5px solid #3b82f6;box-shadow:0 0 22px rgba(59,130,246,.6),inset 0 0 16px rgba(59,130,246,.3),inset 0 1px 0 rgba(255,255,255,.3)}
.sc-name{font-size:15.5px;font-weight:600}.sc-sub{font-size:12px;color:var(--dim)}

/* ---------- animacje ---------- */
.rise{animation:rise .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--d,0) * 90ms)}
.house{animation:appear 1.1s ease-out both}
@keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes appear{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
@keyframes popin{from{opacity:0;transform:translate(24px,-50%)}to{opacity:1;transform:translate(0,-50%)}}
@keyframes popinc{from{opacity:0;transform:translate(-50%,18px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes pulse{50%{opacity:.55}}
@keyframes breathe{50%{opacity:.6}}
@keyframes ping{75%,100%{transform:scale(2.6);opacity:0}}
@keyframes blink{50%{opacity:.35}}
@keyframes draw{to{stroke-dashoffset:0}}
@keyframes float{50%{transform:translateY(-4px)}}
@keyframes drift{to{transform:translate(8%,6%) scale(1.12)}}
@keyframes tv{0%{opacity:.75;filter:blur(6px) hue-rotate(0deg)}11%{opacity:.5}19%{opacity:.88;filter:blur(6px) hue-rotate(35deg)}31%{opacity:.58}
  46%{opacity:.92;filter:blur(6px) hue-rotate(-30deg)}58%{opacity:.52}71%{opacity:.82;filter:blur(6px) hue-rotate(18deg)}84%{opacity:.6}100%{opacity:.75;filter:blur(6px) hue-rotate(0deg)}}
@keyframes cloud{from{transform:translateX(0)}to{transform:translateX(420%)}}
@keyframes fog{to{transform:translateX(6%)}}
@keyframes bolt{0%{opacity:0}4%{opacity:.5}9%{opacity:.05}14%{opacity:.35}35%,100%{opacity:0}}
@keyframes fadein{from{opacity:0}to{opacity:1}}
@keyframes kenburns{from{transform:scale(1)}to{transform:scale(1.12) translate(-2%,1%)}}
@keyframes wander{0%{transform:translate(-3%,-2%)}50%{transform:translate(2%,3%)}100%{transform:translate(3%,-3%)}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}

/* ---------- tryb przewijany (telefon / wąskie okno) ---------- */
@container (max-width:1180px){
  .outer.fluid .wrap{grid-template-columns:1fr 1fr;grid-template-areas:"hd hd" "c c" "l r" "sc sc"}
  .outer.fluid .scenes{justify-content:flex-start}
}
@container (max-width:1000px){ .outer.fluid .hd{flex-wrap:wrap}.outer.fluid .nav{order:3;flex-basis:100%;justify-content:flex-start} }
@container (max-width:680px){
  .outer.fluid .wrap{grid-template-columns:minmax(0,1fr);grid-template-areas:"hd" "c" "l" "r" "sc";padding:12px 12px 18px}
  .outer.fluid .title{font-size:20px}.outer.fluid .logo{--mdc-icon-size:36px}.outer.fluid .round{width:42px;height:42px}
  .outer.fluid .scene{width:118px;height:86px}
  .outer.fluid .pop{left:3%;right:3%;width:auto;top:auto;bottom:2%;transform:none;max-height:62%}
  .outer.fluid .pop.center{left:3%;transform:none}
  .outer.fluid .pop.show,.outer.fluid .pop.center.show{animation:popm .45s cubic-bezier(.2,.8,.2,1) both}
}
@keyframes popm{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@container (max-width:620px){ .c-line .small{display:none} }

/* ---------- brak obrazka ---------- */
.noimg{position:absolute;inset:8%;display:grid;place-items:center;text-align:center;padding:24px;border-radius:24px;border:2px dashed rgba(147,197,253,.35);color:var(--dim);font-size:15px;line-height:1.5}

/* ---------- tryb kalibracji ---------- */
.edsvg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:3}
.edsvg.drawing{pointer-events:auto;cursor:crosshair}
.ed-poly{fill:rgba(96,165,250,.08);stroke:rgba(147,197,253,.55);stroke-width:.25;stroke-dasharray:1 .6;vector-effect:non-scaling-stroke}
.ed-poly.sel{fill:rgba(250,204,21,.16);stroke:#facc15;stroke-width:.4;stroke-dasharray:none}
.ed-poly.scr{fill:rgba(167,139,250,.2);stroke:#a78bfa}
.ed-draft{fill:rgba(52,211,153,.12);stroke:#34d399;stroke-width:.4;vector-effect:non-scaling-stroke}
.ed-pt{fill:#34d399;stroke:#fff;stroke-width:.15}
.ed-focus{fill:none;stroke:#f472b6;stroke-width:.45}
.house.editing .chip{cursor:move;outline:1px dashed rgba(147,197,253,.55);outline-offset:2px}
.house.editing .chip:hover{transform:none}
.house.editing .chip.sel{outline:2px solid #facc15;box-shadow:0 0 18px rgba(250,204,21,.45)}
.house.editing .hm-btn,.house.editing .legend{display:none}
.rz{position:absolute;right:-1px;bottom:-1px;width:14px;height:14px;border-radius:4px 0 4px 0;background:#facc15;cursor:nwse-resize;box-shadow:0 0 6px rgba(0,0,0,.5)}
.edpanel{position:absolute;left:1%;top:1%;z-index:6;width:min(46%,360px);border-radius:18px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;font-size:13px}
.edpanel[hidden]{display:none}
.ed-hd{display:flex;align-items:center;gap:8px;font-size:15px;cursor:grab;user-select:none}.ed-hd b{flex:1}
.ed-hd ha-icon{--mdc-icon-size:20px;color:#facc15}
.ed-hint{color:var(--dim);line-height:1.4}
.ed-rooms,.ed-acts{display:flex;gap:6px;flex-wrap:wrap}
.mchip{display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border-radius:999px;font-size:12.5px;border:1px solid var(--line);background:rgba(255,255,255,.05);transition:.2s}
.mchip ha-icon{--mdc-icon-size:15px}
.mchip:hover{border-color:rgba(147,197,253,.6)}
.mchip.on{background:linear-gradient(180deg,rgba(59,130,246,.45),rgba(29,78,216,.2));border-color:#3b82f6;box-shadow:0 0 12px rgba(59,130,246,.45)}
.ed-foot{display:flex;justify-content:flex-end}
.cta{display:inline-flex;align-items:center;gap:7px;padding:9px 15px;border-radius:999px;font-weight:600;font-size:13px;background:linear-gradient(180deg,rgba(59,130,246,.55),rgba(29,78,216,.3));border:1px solid rgba(96,165,250,.7);box-shadow:0 0 16px rgba(59,130,246,.35)}
.cta ha-icon{--mdc-icon-size:16px}
.ed-yaml{width:100%;height:160px;resize:vertical;background:rgba(3,7,16,.7);color:#e2e8f0;border:1px solid var(--line);border-radius:10px;padding:8px;font:12px/1.4 ui-monospace,Consolas,monospace}
.ed-yaml[hidden]{display:none}

/* status: zagęszczanie, gdy brakuje miejsca */
.status.tight .s-row{padding:4px 6px}
.status.tight .s-ic{--mdc-icon-size:22px}
.status.tight .s-name{font-size:13.5px}
.status.tight .s-val{font-size:12px}
.status.tight .s-head{padding-bottom:6px}
.status.tighter .s-val{display:none}
.status.tighter .s-row{padding:3px 6px}

/* ---------- Liquid Glass (Apple-like): bright edge, deep blur, springy touch ---------- */
.glass{
  background:linear-gradient(155deg,rgba(255,255,255,.2) 0%,rgba(255,255,255,.06) 38%,rgba(255,255,255,.03) 62%,rgba(255,255,255,.12) 100%),rgba(14,22,42,.26);
  border:1px solid rgba(255,255,255,.2);
  box-shadow:inset 0 1.5px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(255,255,255,.1),inset 1px 0 0 rgba(255,255,255,.12),inset 0 0 28px rgba(255,255,255,.05),0 18px 50px rgba(0,0,0,.36);
  backdrop-filter:blur(30px) saturate(190%) brightness(1.06);-webkit-backdrop-filter:blur(30px) saturate(190%) brightness(1.06)}
.glass::before{background:radial-gradient(130% 70% at 0% 0%,rgba(255,255,255,.22),transparent 55%),radial-gradient(90% 60% at 100% 100%,rgba(255,255,255,.07),transparent 60%)}
.panel{border-radius:24px}
.chip{border-radius:1.6cqw;transition:transform .5s cubic-bezier(.34,1.56,.64,1),box-shadow .35s,border-color .35s,background .35s}
.chip:hover{transform:translateY(-3px) scale(1.045);border-color:rgba(255,255,255,.5);box-shadow:0 1.2cqw 2.6cqw rgba(0,0,0,.35),inset 0 1.5px 0 rgba(255,255,255,.5)}
.chip:active{transform:scale(.95);transition-duration:.12s}
.chip.lit{background:linear-gradient(155deg,rgba(255,226,150,.30),rgba(255,255,255,.07) 55%),rgba(30,24,12,.30);border-color:rgba(255,214,120,.5);box-shadow:0 0 2.4cqw rgba(255,200,90,.28),inset 0 1.5px 0 rgba(255,255,255,.5)}
.pill{transition:transform .45s cubic-bezier(.34,1.56,.64,1),background .3s,border-color .3s,box-shadow .3s}
.pill:hover{transform:translateY(-2px)}
.pill:active{transform:scale(.95)}
.pill.active{background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,.14));border-color:rgba(255,255,255,.6);box-shadow:0 8px 24px rgba(0,0,0,.28),inset 0 1.5px 0 rgba(255,255,255,.7)}
.round{transition:transform .45s cubic-bezier(.34,1.56,.64,1),border-color .2s}
.round:active{transform:scale(.92)}
.pop{border-radius:26px}
@media (prefers-reduced-motion:reduce){.chip,.pill,.round{transition:none}}
`;

if (!customElements.get("hauspanel-living-house")) {
  customElements.define("hauspanel-living-house", LivingHouseCard);
}

})();
