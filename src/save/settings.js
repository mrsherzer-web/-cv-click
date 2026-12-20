// Player settings kept in this browser only. Game progress saving arrives in stage H.
const KEY = 'nehorai-game:settings:v1';

export function loadSettings() {
  // volGame: the game's own sounds; volMedia: music, voices and films; lookSens: how fast the view turns
  const defaults = { quality: 'medium', volGame: 1, volMedia: 1, lookSens: 1, invertX: false, invertY: false, rumble: true, bigCaptions: false };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // private mode or storage blocked: settings just won't persist
  }
}
