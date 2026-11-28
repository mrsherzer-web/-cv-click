/* Chapter 4 "THE BATTLE OF KATZIR": the story script (phase 2). Until then this is the LAB: it opens the battle
   scene with whatever modules exist (world, effects, hero, swarm, HUD) so each one can be developed and tested alone.
   Lab helpers: HMultiStory.ctx, HMultiStory.wave(n) (n scouts), HMultiStory.lab === true. */
const HMultiStory = {
  H: null, ctx: null, lab: true, t0: 0,
  begin(H, free) {
    this.H = H; this.t0 = H.time;
    const T = H.T, scene = new T.Scene(); (H.extraScenes || (H.extraScenes = [])).push(scene);
    const ctx = this.ctx = MCore.create(H, scene); ctx.director = this;
    MKatzir.build(ctx, { set: 'battle', quality: H.q }); MFX.init(ctx); MHud.init(ctx); MSwarm.init(ctx); MAllies.init(ctx);
    const p = ctx.world.points.hilltop; MHero.spawn(ctx, { x: p.x, z: p.z, h: p.h, gadgets: ['pulse', 'boots', 'shield', 'missiles', 'beam'] });
    H.tod = 2; H.todTarget = null; H.applyTod(); HAI.maxTraffic = 0; HAI.patrols = 0;
    H.interior = { scene, pointerLock: true, exposure: 1, grade: 0, bloomTh: 1.15, touchButtons: () => [],
      update: (dt) => { ctx.step(dt); ctx.world.update(dt); ctx.hero.update(dt); if (ctx.allies.update) ctx.allies.update(dt); ctx.swarm.update(dt); ctx.fx.update(dt); ctx.hud.update(dt); },
      camera: (dt, cam, mouse) => ctx.hero.camera(dt, cam, mouse) };
    H.state = 'interior';
    if (window.HAudio) HAudio.music(null);
  },
  wave(n) { return this.ctx.swarm.wave({ groups: [{ kind: 'scout', n: n || 5 }] }); },
  update(dt) {}, blips() { return []; }, safeZone() { return false; }, fail() {},
  pauseStats() { const s = Math.max(0, (this.H ? this.H.time : 0) - this.t0); return `<div><span>${t('s_time')}</span><b dir="ltr">${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}</b></div>`; },
  stop() { const c = this.ctx; if (c) { for (const k of ['hero', 'swarm', 'allies', 'hud', 'fx', 'world']) { try { if (c[k] && c[k].dispose) c[k].dispose(); } catch (e) { console.error(e); } } } this.ctx = null; this.H = null; },
};
window.HMultiStory = HMultiStory;
