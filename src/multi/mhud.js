/* Chapter 4: the battle HUD. PLACEHOLDER (no-ops) with the real API: MULTI_SPEC.md section E. */
const MHud = {
  init(ctx) {
    const n = () => {};
    return (ctx.hud = { objective: n, wave: n, boss: n, town: n, say: n, gadgetGet: n, allies: n, show: n, update: n, dispose: n });
  },
  stop() {},
};
window.MHud = MHud;
