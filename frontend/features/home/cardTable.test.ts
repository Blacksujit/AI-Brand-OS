import assert from "node:assert/strict";
import { test } from "node:test";
import { CardTable, type CardSpec } from "@/features/home/cardTable";

const SLOT = { x: 100, y: 60, angle: 0 };
const card = (id: string, x: number, y: number, angle = 0.05): CardSpec => ({ id, w: 150, h: 70, home: { x, y, angle } });
const table = (): CardTable => new CardTable(900, 500, [card("a", 500, 100), card("b", 750, 100), card("c", 500, 300)]);

function run(desk: CardTable, seconds: number): void {
  for (let t = 0; t < seconds; t += 1 / 120) desk.step(1 / 120);
}

test("card table: untouched cards lie still where they were put", () => {
  const desk = table();
  run(desk, 2);
  assert.ok(desk.resting());
  assert.deepEqual(desk.at("a"), { x: 500, y: 100, angle: 0.05 });
});

test("card table: a card goes to its slot, straight, and pushes nothing there", () => {
  const desk = table();
  desk.placeOn("a", SLOT);
  desk.placeOn("b", SLOT);
  run(desk, 3);
  assert.deepEqual(desk.at("a"), SLOT);
  assert.deepEqual(desk.at("b"), SLOT);
  assert.ok(desk.resting());
  desk.sendHome("a");
  run(desk, 3);
  assert.ok(desk.loose("a"));
  assert.ok(Math.abs(desk.at("a").x - 500) < 1);
});

test("card table: a hard toss stays on the desk and comes to rest", () => {
  const desk = table();
  desk.grab("a", { x: 500, y: 100 });
  for (let i = 0; i < 12; i++) {
    desk.drag({ x: 500 + i * 60, y: 100 + i * 50 });
    run(desk, 1 / 60);
  }
  desk.letGo();
  run(desk, 8);
  const { x, y } = desk.at("a");
  assert.ok(x > 0 && x < 900 && y > 0 && y < 500, `${x}, ${y}`);
  assert.ok(desk.resting());
});

test("card table: a card already in its slot starts there", () => {
  const desk = new CardTable(900, 500, [{ ...card("a", 500, 100), slot: SLOT }]);
  assert.deepEqual(desk.at("a"), SLOT);
  assert.ok(desk.resting());
});
