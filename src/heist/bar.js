/* Chapter 3, mission 2: the LAVA LOUNGE — a smoky stoner bar; Nehorai and Dolev at the shesh-besh table. PLACEHOLDER:
   HBar.open(H, { onDone(result) }) — contract in BAR_SPEC.md section B. */
const HBar = { active: false, open(H, o) { if (o && o.onDone) o.onDone({ shots: 0, dice: null, cut: 0.5 }); return false; }, close() {}, stop() { this.close(); } };
window.HBar = HBar;
