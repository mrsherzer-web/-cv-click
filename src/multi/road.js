/* Chapter 4: the walk up the Katzir road and the portal. PLACEHOLDER: written in phase 2 (MULTI_SPEC.md section G). */
const MRoad = { active: false, open(H, o) { if (o && o.onDone) o.onDone({}); return false; }, close() {}, stop() { this.close(); } };
window.MRoad = MRoad;
