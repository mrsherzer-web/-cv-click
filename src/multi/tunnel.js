/* Chapter 4: the fall between universes. PLACEHOLDER: MTunnel.open(H, { onDone(result) }) — MULTI_SPEC.md section F. */
const MTunnel = { active: false, open(H, o) { if (o && o.onDone) o.onDone({ sparks: 0, hits: 0, tokens: [], time: 0 }); return false; }, close() {}, stop() { this.close(); } };
window.MTunnel = MTunnel;
