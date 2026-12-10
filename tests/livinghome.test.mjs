// The 3D house on Home: rooms are matched to the house picture by their names.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LIB } from "./fake.mjs";

const { matchRooms, pickPreset, presetRooms, houseChoice } = await import(LIB + "livinghome.js");
const areas = (...names) => names.map((name, i) => ({ id: `a${i}`, name }));
const names = (m) => Object.fromEntries(Object.entries(m).map(([k, a]) => [k, a.name]));

test("German room names find their room in the house", () => {
  assert.deepEqual(names(matchRooms(areas("Wohnzimmer", "Küche", "Bad", "Gäste-WC", "Kinderzimmer", "Schlafzimmer", "Büro", "Flur"))), {
    living: "Wohnzimmer", kitchen: "Küche", bathroom: "Bad", wc: "Gäste-WC", kids: "Kinderzimmer", bedroom: "Schlafzimmer", guest: "Büro", hall: "Flur",
  });
});

test("the house picture follows the rooms there are", () => {
  assert.equal(pickPreset(matchRooms(areas("Living room", "Bedroom"))), "2-bedrooms");
  assert.equal(pickPreset(matchRooms(areas("Office", "Werkstatt"))), "3-bedrooms-basement");
  assert.equal(pickPreset(matchRooms(areas("Dachboden"))), "attic");
  assert.ok(presetRooms("3-bedrooms-basement").includes("workshop"));
});

test("a saved setup wins over the names, and an area that is gone drops out", () => {
  const list = areas("Wohnzimmer", "Hobbyraum");
  const c = houseChoice(list, { preset: "basement", rooms: { living: "a1", kitchen: "gone" } });
  assert.equal(c.preset, "basement");
  assert.deepEqual(names(c.matched), { living: "Hobbyraum" });
});
