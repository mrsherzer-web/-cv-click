/* Chapter 3, mission 2 "SHESH-BESH": the story script (written last). Until then a placeholder LAB: night, the hero and a
   car downtown, so the bar and the house modules can be opened from the console: HBar.open(Heist, {...}), HHouse.open(Heist, {...}). */
const HCrewStory2 = {
  H: null,
  begin(H, free) {
    this.H = H; const x = -105, z = 3.5;
    H.spawnPlayer(x + 3, z + 3, Math.PI / 2); H.setPlayerCar(H.makeCar('sports', x, z, Math.PI / 2));
    H.tod = 0; H.todTarget = null; H.applyTod(); HAI.maxTraffic = 8; HAI.patrols = 0; H.state = 'play';
  },
  update(dt) {}, blips() { return []; }, safeZone() { return false; }, onEnterCar() {}, onExitCar() {},
  fail(kind) { const H = this.H; if (!H || H.state !== 'play') return; HAI.reset(); H.player.hp = 100; },
  stop() { this.H = null; },
};
window.HCrewStory2 = HCrewStory2;
