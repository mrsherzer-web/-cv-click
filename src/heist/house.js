/* Chapter 3, mission 2: the house job — a villa at night (yard + interior), stealth, loot, the safe. PLACEHOLDER:
   HHouse.open(H, { onDone(result) }) — contract in BAR_SPEC.md section C. */
const HHouse = { active: false, open(H, o) { if (o && o.onDone) o.onDone({ value: 0, items: 0, alarm: false, spotted: false, time: 0 }); return false; }, close() {}, stop() { this.close(); } };
window.HHouse = HHouse;
