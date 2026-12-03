/**
 * UI — everything that is drawn with the DOM on top of the WebGL canvas.
 *
 *  - full-screen "screens" (boot, loading, menu, pause, settings, how-to, cast, credits, viewer) and the
 *    generic [data-act] button dispatch used by all menus
 *  - the camcorder HUD: date / time stamp, phone battery, stamina, lamp oil, mode tags, compass with objective
 *    marker, objective text and distance, ember slots, on-screen 3D marker, interaction prompt
 *  - subtitles, toasts, key hints, title cards and the black full-screen fade
 *  - the dialogue box: typewriter text, portraits, numbered choices with branching replies and optional
 *    browser speech synthesis
 *  - the in-game phone: group chat, village map (2D canvas), task list, photo gallery
 *  - settings / how-to / cast panels, the credits roll and the ember-particle overlay canvas
 *
 * The class holds presentation state only. Game and Story push data in (updateHUD, setObjective, addMessage,
 * setTasks, ...) and await the promises returned by dialogue(), subtitle(), titleCard(), fade(), viewer() and
 * credits(). Elements are looked up by id in index.html and shown / hidden purely through CSS classes
 * ('show', 'hidden', 'on').
 */
import { formatClock, clamp } from '../core/utils.js';
import { CAST, ORDER } from '../game/Cast.js';
import { fenceRadius, STREETS, PLACES } from '../world/Layout.js';

// Shorthand for document.querySelector.
const $ = (selector) => document.querySelector(selector);

// Resolves after `ms` milliseconds of real time (setTimeout, independent of the game clock).
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class UI {
  /**
   * @param game the Game instance. The UI reads game.settings, game.audio, game.cast, game.touch, game.clock,
   *   game.player, game.world.plotsInfo, game.input and game.mapMarkers() from it.
   */
  constructor(game) {
    this.game = game;
    // Cached HUD and overlay elements (ids from index.html).
    this.el = {
      hud: $('#hud'),
      dlg: $('#dialogue'),
      tc: $('#titlecard'),
      phone: $('#phone'),
      touch: $('#touch'),
      prompt: $('#prompt'),
      sub: $('#subtitle'),
      toast: $('#toast'),
      obj: $('#objective'),
      objText: $('#obj-text'),
      objDist: $('#obj-dist'),
      stampDate: $('#stamp-date'),
      stampTime: $('#stamp-time'),
      battFill: $('#batt-fill'),
      battPct: $('#batt-pct'),
      battery: $('#battery'),
      stamina: $('#m-stamina'),
      oil: $('#m-oil'),
      embers: $('#embers-slots'),
      tags: $('#cam-tags'),
      crosshair: $('#crosshair'),
      compassStrip: $('#compass-strip'),
      compassMarker: $('#compass-marker'),
      marker: $('#marker3d'),
      eraClock: $('#era-clock'),
      hint: $('#hint-keys'),
    };
    // Running dialogue ({ lines, i, typing, full, choices, waitChoice, resolve }) or null when none is open.
    this.dlgState = null;
    // Timeout that hides the current subtitle.
    this.subTimer = null;
    // data-act name -> click callback, filled through on().
    this.handlers = {};
    // Not read anywhere: panel navigation is tracked by Game (currentPanel / panelReturn).
    this.screenStack = [];
    // Phone content. chat: { from, text, time, sys?, fresh }, tasks: { text, done, cur, note? }, photos: { url, caption }.
    // Story resets / restores chat and photos directly, and Game serialises chat into the save.
    this.chat = [];
    this.tasks = [];
    this.photos = [];
    this.buildCompass();
    this.bindMenus();
    this.emberCanvas = $('#embers');
    this.initEmbers();
    document
      .querySelectorAll('.phone-tabs button')
      .forEach((tabButton) => tabButton.addEventListener('click', () => this.phoneTab(tabButton.dataset.tab)));
    // A click / tap on the dialogue box advances it; a click anywhere on the viewer closes it.
    $('#dialogue').addEventListener('click', () => this.dialogueNext());
    $('#viewer').addEventListener('click', () => this.closeViewer());
    this.applySubSize();
  }

  // ------------------------------------------------------------------------------------------------
  // Screens and menu buttons
  // ------------------------------------------------------------------------------------------------

  /** Shows a screen or overlay by element id ('menu', 'pause', 'loading', 'viewer', ...). */
  show(id) {
    const element = document.getElementById(id);
    if (element) {
      element.classList.add('show');
      element.classList.remove('hidden');
    }
  }

  /**
   * Hides an element by id. Full-screen `.screen` sections are display:none unless they carry 'show', so only
   * the other overlays also get the 'hidden' class.
   */
  hide(id) {
    const element = document.getElementById(id);
    if (element) {
      element.classList.remove('show');
      if (!element.classList.contains('screen')) {
        element.classList.add('hidden');
      }
    }
  }

  /** Truthy when the element exists and is visible by the same class rules as show() / hide(). */
  isShown(id) {
    const element = document.getElementById(id);
    return element && (element.classList.contains('show') || (!element.classList.contains('screen') && !element.classList.contains('hidden')));
  }

  /** Registers the click callback for all elements with data-act="<action>". It receives the clicked element. */
  on(action, handler) {
    this.handlers[action] = handler;
  }

  /** Wires every [data-act] element once. Handlers are looked up at click time, so on() may be called later. */
  bindMenus() {
    document.querySelectorAll('[data-act]').forEach((actionEl) => {
      actionEl.addEventListener('click', (event) => {
        event.stopPropagation();
        this.game.audio?.uiClick?.();
        const handler = this.handlers[actionEl.dataset.act];
        if (handler) {
          handler(actionEl);
        }
      });
    });
  }

  /** Loading screen: progress is 0..1, text an optional status line. */
  setLoading(progress, text) {
    $('#load-bar').style.width = `${Math.round(progress * 100)}%`;
    if (text) {
      $('#load-text').textContent = text;
    }
  }

  // ------------------------------------------------------------------------------------------------
  // HUD
  // ------------------------------------------------------------------------------------------------

  /** Shows or hides the whole HUD layer. */
  hud(visible) {
    this.el.hud.classList.toggle('hidden', !visible);
  }

  /** Cinematic mode: body.cinematic fades out every HUD child except the subtitle, plus the touch controls. */
  cinematic(enabled) {
    document.body.classList.toggle('cinematic', enabled);
  }

  /**
   * Per-frame HUD refresh. `state` is a plain snapshot built by Game:
   *   date (string), clock (seconds since midnight), battery / stamina / oil (0..100), hasLamp, nv, flashlight,
   *   past (era === 'past'), selfie, yaw (radians), pos ({ x, z } world), target ({ x, z } world objective or null),
   *   marker ({ x, y } screen px and d metres, or null), markersOn, embers (0..3), showEmbers, promptOn.
   */
  updateHUD(state) {
    const el = this.el;
    el.stampDate.textContent = state.date;
    el.stampTime.textContent = state.timeText || formatClock(state.clock);
    const batteryPct = Math.round(state.battery);
    el.battFill.style.width = `${batteryPct}%`;
    el.battPct.textContent = `${batteryPct}%`;
    el.battery.classList.toggle('low', batteryPct < 15);
    // The stamina bar is visible only while below full; the lamp-oil bar only once the lamp is owned.
    el.stamina.querySelector('.fill').style.transform = `scaleX(${state.stamina / 100})`;
    el.stamina.style.opacity = +(state.stamina < 99);
    el.oil.style.display = state.hasLamp ? '' : 'none';
    el.oil.querySelector('.fill').style.transform = `scaleX(${state.oil / 100})`;
    // Camcorder status tags; the DOM is rewritten only when the tag set changes.
    const tags = [];
    if (state.nv) {
      tags.push('<span class="nv">NIGHT VISION</span>');
    }
    if (state.flashlight) {
      tags.push('<span>LIGHT ON</span>');
    }
    if (state.past) {
      tags.push(`<span class="past">${state.pastTag || '◷ 23:58:07 — TIME FROZEN'}</span>`);
    }
    if (state.selfie) {
      tags.push('<span>FRONT CAM</span>');
    }
    const tagsHtml = tags.join('');
    if (tagsHtml !== this._tags) {
      el.tags.innerHTML = tagsHtml;
      this._tags = tagsHtml;
    }
    // Compass heading in degrees: 0 = north (-z), growing clockwise (east = +x). Yaw grows counter-clockwise,
    // hence the minus sign. The strip is laid out at 3 px per degree and slid so the heading sits at the centre.
    const headingDeg = ((-state.yaw * 180) / Math.PI + 360) % 360;
    const compassWidth = el.compassStrip.parentElement.clientWidth;
    el.compassStrip.style.transform = `translateX(${compassWidth / 2 - headingDeg * 3}px)`;
    if (state.target) {
      // Bearing of the objective relative to the heading, wrapped to -180..180, then pinned to the strip edges (±75°).
      let relDeg = (((Math.atan2(state.target.x - state.pos.x, -(state.target.z - state.pos.z)) * 180) / Math.PI - headingDeg + 540) % 360) - 180;
      relDeg = clamp(relDeg, -75, 75);
      el.compassMarker.style.display = '';
      el.compassMarker.style.left = `${compassWidth / 2 + relDeg * 3}px`;
      const dist = Math.hypot(state.target.x - state.pos.x, state.target.z - state.pos.z);
      el.objDist.textContent = dist > 6 ? `${Math.round(dist)}m` : '';
    } else {
      el.compassMarker.style.display = 'none';
      el.objDist.textContent = '';
    }
    // Floating objective marker, already projected to screen pixels by Game.
    if (state.marker && state.markersOn) {
      el.marker.classList.add('on');
      el.marker.style.left = `${state.marker.x}px`;
      el.marker.style.top = `${state.marker.y}px`;
      el.marker.innerHTML = `<span>${Math.round(state.marker.d)}m</span>`;
    } else {
      el.marker.classList.remove('on');
    }
    // The three ember slots are rebuilt only when the collected count changes.
    if (state.embers !== this._embers) {
      this._embers = state.embers;
      el.embers.innerHTML = state.showEmbers ? [0, 1, 2].map((slot) => `<div class="slot ${slot < state.embers ? 'full' : ''}"></div>`).join('') : '';
    }
    el.crosshair.classList.toggle('active', !!state.promptOn);
    // In the frozen past the era clock shows the remaining lamp oil, i.e. how much time-jump is left.
    el.eraClock.classList.toggle('on', !!state.past);
    if (state.past) {
      el.eraClock.textContent = `◷ ${Math.round(state.oil)}%`;
    }
  }

  /**
   * Builds the compass strip once: a tick every 15° from -360° to 720° (three full turns) at 3 px per degree.
   * Cardinal and intercardinal ticks get their letters, 45° multiples without a name stay empty, the rest a dot.
   */
  buildCompass() {
    const strip = this.el.compassStrip;
    const cardinals = {
      0: 'N',
      45: 'NE',
      90: 'E',
      135: 'SE',
      180: 'S',
      225: 'SW',
      270: 'W',
      315: 'NW',
    };
    let html = '';
    for (let deg = -360; deg <= 720; deg += 15) {
      const wrappedDeg = ((deg % 360) + 360) % 360;
      const label = cardinals[wrappedDeg] ?? (wrappedDeg % 45 == 0 ? '' : '·');
      html += `<span style="left:${deg * 3}px">${label}</span>`;
    }
    strip.innerHTML = html;
  }

  /** Sets the objective line ('' hides it). With flash it replays the CSS flash animation and the objective sound. */
  setObjective(text, flash = true) {
    this.el.objText.textContent = text || '';
    this.el.obj.style.opacity = +!!text;
    if (flash && text) {
      this.el.obj.classList.remove('flash');
      // Reading offsetWidth forces a reflow so that re-adding the class restarts the animation.
      this.el.obj.offsetWidth;
      this.el.obj.classList.add('flash');
      this.game.audio?.objective?.();
    }
  }

  /** Interaction prompt; falsy text hides it. The key cap is left out on touch devices. */
  prompt(text, key = 'E') {
    if (!text) {
      this.el.prompt.classList.remove('on');
      return;
    }
    const html = `${this.game.touch ? '' : `<kbd>${key}</kbd>`}${text}`;
    if (html !== this._prompt) {
      this.el.prompt.innerHTML = html;
      this._prompt = html;
    }
    this.el.prompt.classList.add('on');
  }

  /** Shows a controls hint (HTML) that fades out after durationMs. */
  hintKeys(html, durationMs = 7000) {
    this.el.hint.innerHTML = html;
    this.el.hint.style.opacity = 1;
    clearTimeout(this._hintT);
    this._hintT = setTimeout(() => {
      this.el.hint.style.opacity = 0;
    }, durationMs);
  }

  // ------------------------------------------------------------------------------------------------
  // Subtitles, toasts, title cards, fade
  // ------------------------------------------------------------------------------------------------

  /**
   * Shows a subtitle line for durationMs. `who` is a cast id (its short name is prefixed) or any display name.
   * Returns a promise that resolves when the line times out, or at once when a newer subtitle replaces it.
   */
  subtitle(text, who = null, durationMs = 3800, isNarration = false) {
    const subEl = this.el.sub;
    const speakerName = who ? CAST[who]?.short || who : '';
    subEl.innerHTML = (speakerName ? `<span class="who">${speakerName}:</span>` : '') + text;
    subEl.classList.toggle('narr', isNarration);
    subEl.classList.add('on');
    clearTimeout(this.subTimer);
    // Release whoever is still awaiting the previous line.
    this._subRes?.();
    this.speak(text, who, isNarration);
    return new Promise((resolve) => {
      this._subRes = resolve;
      this.subTimer = setTimeout(() => {
        subEl.classList.remove('on');
        this._subRes = null;
        resolve();
      }, durationMs);
    });
  }

  /** Hides the subtitle immediately. A pending subtitle() promise is not resolved by this. */
  clearSubtitle() {
    clearTimeout(this.subTimer);
    this.el.sub.classList.remove('on');
  }

  /** Stacks a notification (HTML) in the toast column; it animates out and is removed after durationMs. */
  toast(html, durationMs = 4200) {
    const toastEl = document.createElement('div');
    toastEl.className = 't';
    toastEl.innerHTML = html;
    this.el.toast.appendChild(toastEl);
    setTimeout(() => {
      toastEl.classList.add('out');
      setTimeout(() => toastEl.remove(), 450);
    }, durationMs);
  }

  /**
   * Full-screen title card: fade in, hold, fade out (all in ms). Resolves once it is hidden again.
   * style is a CSS variant ('fire', 'chapter', ...); overlay drops the black background so the scene stays visible.
   */
  async titleCard(main, sub = '', { style = '', hold = 2600, fadeIn = 900, fadeOut = 900, overlay = false } = {}) {
    const card = (this.el.tc ||= $('#titlecard'));
    card.className = '';
    if (style) {
      card.classList.add(style);
    }
    if (overlay) {
      card.classList.add('overlay');
    }
    $('#tc-main').innerHTML = main;
    $('#tc-sub').innerHTML = sub;
    card.classList.remove('hidden');
    // Force a reflow so the opacity transition really starts from 0.
    card.offsetWidth;
    card.style.transition = `opacity ${fadeIn}ms`;
    card.classList.add('on');
    await wait(fadeIn + hold);
    card.style.transition = `opacity ${fadeOut}ms`;
    card.classList.remove('on');
    await wait(fadeOut);
    card.classList.add('hidden');
  }

  /** Fades the black #fade layer in (true) or out (false); resolves when the transition is over. */
  async fade(toBlack, durationMs = 600) {
    const fadeEl = $('#fade');
    fadeEl.style.transition = `opacity ${durationMs}ms`;
    fadeEl.classList.toggle('on', toBlack);
    await wait(durationMs);
  }

  // ------------------------------------------------------------------------------------------------
  // Dialogue
  // ------------------------------------------------------------------------------------------------

  /**
   * Runs a dialogue. Each line: { who (cast id) or name, text, narr?, do?(), choices?: string[],
   * onChoice?(index), replies?: line[][] }. Resolves with the indices of all choices made, in order,
   * once the player has clicked past the last line.
   */
  dialogue(lines) {
    return new Promise((resolve) => {
      this.dlgState = {
        lines,
        i: -1, // index of the line on screen
        typing: false, // typewriter still running
        choices: [], // choice indices picked so far
        resolve,
      };
      this.el.dlg.classList.remove('hidden');
      document.body.classList.add('dlg');
      this.dialogueNext();
    });
  }

  /** True while a dialogue is open (Game routes input to dialogueNext() / choose() meanwhile). */
  get inDialogue() {
    return !!this.dlgState;
  }

  /**
   * Advance request (click, tap or key). While the line is still typing it completes the line instead, while
   * a choice is pending it is ignored, and after the last line it closes the box and resolves dialogue().
   */
  dialogueNext() {
    const dlg = this.dlgState;
    if (!dlg || dlg.waitChoice) {
      return;
    }
    if (dlg.typing) {
      this.finishTyping();
      return;
    }
    dlg.i++;
    if (dlg.i >= dlg.lines.length) {
      this.el.dlg.classList.add('hidden');
      document.body.classList.remove('dlg');
      this.dlgState = null;
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      dlg.resolve(dlg.choices);
      return;
    }
    const line = dlg.lines[dlg.i];
    // Per-line side effect supplied by the caller (Story uses it for camera framing and poses).
    if (line.do) {
      line.do();
    }
    // Cast members get their portrait and role; anyone else only the free-form line.name.
    const member = CAST[line.who];
    const portrait = $('#dlg-portrait');
    if (member) {
      portrait.src = this.game.cast.portraits[line.who];
      portrait.classList.remove('none');
      $('#dlg-name').innerHTML = `${member.name}<small>${member.role}</small>`;
    } else {
      portrait.classList.add('none');
      $('#dlg-name').innerHTML = line.name || '';
    }
    const textEl = $('#dlg-text');
    textEl.classList.toggle('narr', !!line.narr);
    const choicesEl = $('#dlg-choices');
    choicesEl.innerHTML = '';
    // Typewriter: reveal 2 more characters every 22 ms, with a voice blip every third tick.
    dlg.full = line.text;
    dlg.typing = true;
    let charCount = 0;
    textEl.textContent = '';
    clearInterval(this._typeT);
    this._typeT = setInterval(() => {
      charCount += 2;
      textEl.textContent = dlg.full.slice(0, charCount);
      if (charCount % 6 == 0) {
        this.game.audio?.blip?.(line.who);
      }
      if (charCount >= dlg.full.length) {
        this.finishTyping();
      }
    }, 22);
    this.speak(line.text, line.who, line.narr);
  }

  /** Shows the whole current line at once and, if it offers choices, builds the numbered choice buttons. */
  finishTyping() {
    const dlg = this.dlgState;
    if (!dlg) {
      return;
    }
    clearInterval(this._typeT);
    dlg.typing = false;
    $('#dlg-text').textContent = dlg.full;
    const line = dlg.lines[dlg.i];
    if (line.choices) {
      dlg.waitChoice = true;
      const choicesEl = $('#dlg-choices');
      choicesEl.innerHTML = '';
      line.choices.forEach((choiceText, choiceIndex) => {
        const button = document.createElement('button');
        button.className = 'btn';
        button.textContent = `${choiceIndex + 1}. ${choiceText}`;
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          this.choose(choiceIndex);
        });
        choicesEl.appendChild(button);
      });
    }
  }

  /**
   * Picks a choice of the current line: records it, calls line.onChoice and splices the matching replies
   * branch in right after the current line before advancing.
   */
  choose(choiceIndex) {
    const dlg = this.dlgState;
    if (!dlg || !dlg.waitChoice) {
      return;
    }
    dlg.waitChoice = false;
    dlg.choices.push(choiceIndex);
    const line = dlg.lines[dlg.i];
    if (line.onChoice) {
      line.onChoice(choiceIndex);
    }
    if (line.replies && line.replies[choiceIndex]) {
      dlg.lines.splice(dlg.i + 1, 0, ...line.replies[choiceIndex]);
    }
    this.dialogueNext();
  }

  /**
   * Optional text-to-speech (the 'narration' setting) through the browser's Hebrew voices. Cast members get
   * different voices (when several exist) and pitches; narration is read a little slower.
   */
  speak(text, who, isNarration) {
    if (this.game.settings.get('narration') && window.speechSynthesis) {
      try {
        const utterance = new SpeechSynthesisUtterance(text.replace(/[—…"]/g, ' '));
        utterance.lang = 'he-IL';
        const hebrewVoices = window.speechSynthesis.getVoices().filter((voice) => voice.lang && voice.lang.startsWith('he'));
        // Spread the cast over the installed voices; unknown speakers (index -1) all share one.
        if (hebrewVoices.length) {
          utterance.voice = hebrewVoices[(ORDER.indexOf(who) + 5) % hebrewVoices.length];
        }
        utterance.rate = isNarration ? 0.92 : 1.05;
        utterance.pitch =
          {
            gal: 0.9,
            omer: 0.85,
            yoav: 1,
            dolev: 1.15,
            yiftach: 1.05,
          }[who] ?? 1;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
      } catch {}
    }
  }

  /** Applies the 'subtitles' size setting (small / medium / large) as a body class. */
  applySubSize() {
    const size = this.game.settings.get('subtitles');
    document.body.classList.toggle('subs-large', size === 'large');
    document.body.classList.toggle('subs-small', size === 'small');
  }

  // ------------------------------------------------------------------------------------------------
  // Phone: chat, map, tasks, photos
  // ------------------------------------------------------------------------------------------------

  /** Opens the phone on a tab ('chat' | 'map' | 'tasks' | 'photos') and refreshes all of its content. */
  openPhone(tab = 'chat') {
    this.el.phone.classList.remove('hidden');
    document.body.classList.add('phone-open');
    const closeBtn = $('.phone-close');
    if (this.game.touch) {
      closeBtn.textContent = 'סגירה ✕';
    }
    // The close button is wired lazily, once. On desktop, closing re-requests pointer lock.
    if (!closeBtn._wired) {
      closeBtn._wired = true;
      closeBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        this.closePhone();
        if (!this.game.touch) {
          this.game.input.requestLock(true);
        }
      });
    }
    this.phoneTab(tab);
    // Status bar: HH:MM of the game clock and the phone battery.
    $('#ph-time').textContent = formatClock(this.game.clock).slice(0, 5);
    $('#ph-batt').textContent = `${Math.round(this.game.player.battery)}%`;
    this.renderChat();
    this.renderTasks();
    this.renderPhotos();
  }

  /** Hides the phone. Pointer lock is the caller's business. */
  closePhone() {
    this.el.phone.classList.add('hidden');
    document.body.classList.remove('phone-open');
  }

  /** True while the phone overlay is visible. */
  get phoneOpen() {
    return !this.el.phone.classList.contains('hidden');
  }

  /** Switches the phone tab. The map canvas is redrawn every time its tab is shown. */
  phoneTab(tab) {
    document.querySelectorAll('.phone-tabs button').forEach((button) => button.classList.toggle('on', button.dataset.tab === tab));
    document.querySelectorAll('.phone-body .tab').forEach((pane) => pane.classList.toggle('on', pane.id === 'ph-' + tab));
    if (tab === 'map') {
      this.drawMap();
    }
    // Remembers the tab last shown.
    this.phoneTabName = tab;
  }

  /**
   * Appends a group-chat message ({ from: cast id, text, time, sys? }). With notify it also pops a toast,
   * pings and (if enabled) vibrates. `fresh` marks it for the one-time arrival animation in renderChat().
   */
  addMessage(msg, notify = true) {
    this.chat.push({
      ...msg,
      fresh: true,
    });
    if (notify && !msg.me) {
      const senderName = CAST[msg.from]?.short || msg.from || '';
      this.toast(`📱 <b>${senderName}</b>: ${msg.text}`, 5200);
      this.game.audio?.ping?.();
      if (this.game.settings.get('vibration')) {
        this.game.vibrate?.([40, 60, 40]);
      }
    }
    if (this.phoneOpen) {
      this.renderChat();
    }
  }

  /** Rebuilds the chat tab and scrolls to the newest message. Messages from 'yiftach' are the player's own bubbles. */
  renderChat() {
    // Sender name colours of the group chat.
    const nameColors = {
      gal: '#53bdeb',
      omer: '#ffb347',
      yoav: '#25d366',
      dolev: '#ff6b9d',
      yiftach: '#e9edef',
    };
    let html = '<div class="chat-head">החבר׳ה 🔥 קציר<small>גל, עומר, יואב, דולב, את/ה</small></div>';
    for (const msg of this.chat) {
      if (msg.sys) {
        html += `<div class="msg sys">${msg.text}</div>`;
        continue;
      }
      const isMe = msg.from === 'yiftach';
      html += `<div class="msg ${isMe ? 'me' : ''} ${msg.fresh ? 'new' : ''}">${isMe ? '' : `<div class="from" style="color:${nameColors[msg.from] || '#fff'}">${CAST[msg.from]?.short || ''}</div>`}${msg.text}<div class="tm">${msg.time || ''}</div></div>`;
      msg.fresh = false;
    }
    const chatEl = $('#ph-chat');
    chatEl.innerHTML = html;
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  /** Replaces the task list ({ text, done, cur, note? }[]). */
  setTasks(tasks) {
    this.tasks = tasks;
    if (this.phoneOpen) {
      this.renderTasks();
    }
  }

  /** Rebuilds the task tab: done tasks get a check mark, the current one the 'cur' highlight. */
  renderTasks() {
    $('#ph-tasks').innerHTML =
      this.tasks
        .map(
          (task) =>
            `<div class="task ${task.done ? 'done' : ''} ${task.cur ? 'cur' : ''}">${task.done ? '✓ ' : '◦ '}${task.text}${task.note ? `<small>${task.note}</small>` : ''}</div>`,
        )
        .join('') || '<div class="task">אין משימות פתוחות.</div>';
  }

  /** Adds a picture to the phone gallery. */
  addPhoto(url, caption = '') {
    this.photos.push({
      url,
      caption,
    });
  }

  /** Rebuilds the gallery; tapping a thumbnail opens it in the viewer. */
  renderPhotos() {
    const photosEl = $('#ph-photos');
    photosEl.innerHTML = '';
    for (const photo of this.photos) {
      const thumb = document.createElement('img');
      thumb.src = photo.url;
      thumb.addEventListener('click', () =>
        this.viewer({
          img: photo.url,
          caption: photo.caption,
        }),
      );
      photosEl.appendChild(thumb);
    }
    if (!this.photos.length) {
      photosEl.innerHTML = '<div class="task">אין עדיין תמונות.</div>';
    }
  }

  /**
   * Draws the village map on the square #map-canvas. World metres map to pixels with the world origin at the
   * canvas centre and 760 m across the full width; world +x is right and +z is down, so north (-z) is up.
   */
  drawMap() {
    const canvas = $('#map-canvas');
    const g = canvas.getContext('2d');
    const size = canvas.width;
    const scale = size / 760; // pixels per world metre
    const cx = size / 2;
    const cy = size / 2;
    // World (x, z) -> canvas pixel.
    const toMap = (wx, wz) => [cx + wx * scale, cy + wz * scale];
    g.fillStyle = '#0c0d10';
    g.fillRect(0, 0, size, size);
    // Perimeter fence: dashed outline sampled from the polar fence radius.
    g.strokeStyle = 'rgba(255,190,90,0.35)';
    g.lineWidth = 2;
    g.setLineDash([6, 6]);
    g.beginPath();
    for (let i = 0; i <= 120; i++) {
      const angle = (i / 120) * Math.PI * 2;
      const radius = fenceRadius(angle);
      const [x, y] = toMap(Math.cos(angle) * radius, Math.sin(angle) * radius);
      if (i) {
        g.lineTo(x, y);
      } else {
        g.moveTo(x, y);
      }
    }
    g.stroke();
    g.setLineDash([]);
    // Streets, drawn a little wider than to scale; main roads are lighter.
    for (const street of STREETS) {
      g.strokeStyle = street.main ? '#6d6f74' : '#4a4c52';
      g.lineWidth = street.width * scale * 1.25;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      street.dense.forEach(([wx, wz], i) => {
        const [x, y] = toMap(wx, wz);
        if (i) {
          g.lineTo(x, y);
        } else {
          g.moveTo(x, y);
        }
      });
      if (street.closed) {
        g.closePath();
      }
      g.stroke();
    }
    // House footprints, rotated by the plot orientation.
    g.fillStyle = 'rgba(200,190,170,0.18)';
    for (const entry of this.game.world.plotsInfo) {
      const plot = entry.plot;
      g.save();
      const [x, y] = toMap(plot.x, plot.z);
      g.translate(x, y);
      g.rotate(-plot.rot);
      g.fillRect((-entry.info.w / 2) * scale, (-entry.info.d / 2) * scale - 2, entry.info.w * scale, entry.info.d * scale);
      g.restore();
    }
    // Place names (Hebrew, right-to-left), each with a 1 px drop shadow.
    g.font = `700 ${Math.round((size / 720) * 15)}px Heebo, Arial`;
    g.textAlign = 'center';
    g.direction = 'rtl';
    const drawLabel = (text, wx, wz, color = '#d8d2c6') => {
      const [x, y] = toMap(wx, wz);
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillText(text, x + 1, y + 1);
      g.fillStyle = color;
      g.fillText(text, x, y);
    };
    drawLabel('הבית של יפתח', PLACES.yiftach.x, PLACES.yiftach.z + 22, '#ff9a4a');
    drawLabel('התצפית', PLACES.lookout.x + 4, PLACES.lookout.z - 18);
    drawLabel('החורבה', PLACES.ruins.x, PLACES.ruins.z + 22);
    drawLabel('המחסן', PLACES.shed.x, PLACES.shed.z + 24);
    drawLabel('מגדל המים', PLACES.waterTower.x, PLACES.waterTower.z - 10);
    drawLabel('מועדון', PLACES.youthClub.x + 8, PLACES.youthClub.z + 18);
    drawLabel('מכולת', PLACES.grocery.x - 6, PLACES.grocery.z - 10);
    drawLabel('שער', PLACES.gate.x + 10, PLACES.gate.z + 22);
    // Story markers: the current objective and optional points of interest.
    for (const marker of this.game.mapMarkers?.() || []) {
      const [x, y] = toMap(marker.x, marker.z);
      g.fillStyle = marker.color || '#ff7a1f';
      g.beginPath();
      g.arc(x, y, 7, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#000';
      g.lineWidth = 2;
      g.stroke();
      if (marker.label) {
        drawLabel(marker.label, marker.x, marker.z - 16, marker.color);
      }
    }
    // Player arrow: points up (north) at yaw 0 and turns with the yaw.
    const player = this.game.player;
    const [playerX, playerY] = toMap(player.pos.x, player.pos.z);
    g.save();
    g.translate(playerX, playerY);
    g.rotate(-player.yaw);
    g.fillStyle = '#4dc3ff';
    g.beginPath();
    g.moveTo(0, -12);
    g.lineTo(8, 9);
    g.lineTo(0, 4);
    g.lineTo(-8, 9);
    g.closePath();
    g.fill();
    g.restore();
    g.fillStyle = '#888';
    g.font = '12px monospace';
    g.textAlign = 'left';
    g.direction = 'ltr';
    g.fillText('N ↑', 10, 18);
  }

  // ------------------------------------------------------------------------------------------------
  // Note / photo viewer
  // ------------------------------------------------------------------------------------------------

  /**
   * Opens the full-screen viewer with any mix of images (img or imgs[]), a note with an optional signature,
   * and a caption. Resolves when the player closes it.
   */
  viewer({ img, imgs, note, sig, caption }) {
    const container = $('#viewer-inner');
    container.innerHTML = '';
    for (const url of imgs || (img ? [img] : [])) {
      const imgEl = document.createElement('img');
      imgEl.src = url;
      container.appendChild(imgEl);
    }
    if (note) {
      const noteEl = document.createElement('div');
      noteEl.className = 'note';
      noteEl.textContent = note;
      if (sig) {
        const sigEl = document.createElement('div');
        sigEl.className = 'sig';
        sigEl.textContent = sig;
        noteEl.appendChild(sigEl);
      }
      container.appendChild(noteEl);
    }
    if (caption) {
      const captionEl = document.createElement('div');
      captionEl.className = 'caption';
      captionEl.textContent = caption;
      container.appendChild(captionEl);
    }
    this.show('viewer');
    return new Promise((resolve) => {
      this._viewerRes = resolve;
    });
  }

  /** True while the viewer screen is shown. */
  get viewerOpen() {
    return $('#viewer').classList.contains('show');
  }

  /** Closes the viewer and resolves the pending viewer() promise. */
  closeViewer() {
    this.hide('viewer');
    if (this._viewerRes) {
      const resolve = this._viewerRes;
      this._viewerRes = null;
      resolve();
    }
  }

  // ------------------------------------------------------------------------------------------------
  // Menu panels and credits
  // ------------------------------------------------------------------------------------------------

  /**
   * Builds the settings panel from the table below: [settings key, Hebrew label, control kind, options].
   * 'select' options are [value, label] pairs, 'range' options are [min, max, step], 'check' has none.
   * Every edit is written straight to game.settings; onChange(key) is an optional extra callback.
   */
  buildSettings(onChange) {
    const settings = this.game.settings;
    const rows = [
      [
        'quality',
        'איכות גרפיקה',
        'select',
        [
          ['auto', 'אוטומטית (מומלץ)'],
          ['low', 'נמוכה'],
          ['medium', 'בינונית'],
          ['high', 'גבוהה'],
          ['ultra', 'אולטרה'],
        ],
      ],
      ['sensitivity', 'רגישות מבט', 'range', [0.3, 2.5, 0.05]],
      ['invertY', 'היפוך ציר אנכי', 'check'],
      ['fov', 'שדה ראייה', 'range', [55, 95, 1]],
      ['master', 'עוצמה כללית', 'range', [0, 1, 0.05]],
      ['music', 'מוזיקה', 'range', [0, 1, 0.05]],
      ['sfx', 'אפקטים', 'range', [0, 1, 0.05]],
      [
        'camera',
        'מצלמה',
        'select',
        [
          ['first', 'גוף ראשון'],
          ['third', 'גוף שלישי'],
        ],
      ],
      [
        'subtitles',
        'גודל כתוביות',
        'select',
        [
          ['small', 'קטן'],
          ['medium', 'בינוני'],
          ['large', 'גדול'],
        ],
      ],
      ['markers', 'סמן יעד על המסך', 'check'],
      ['vibration', 'רטט 4D (טלפון/בקר)', 'check'],
      ['narration', 'הקראת דיאלוגים (קול מחשב)', 'check'],
    ];
    const grid = $('#set-grid');
    grid.innerHTML = '';
    for (const [key, labelText, kind, options] of rows) {
      const row = document.createElement('label');
      row.className = 'set-row';
      const nameEl = document.createElement('span');
      nameEl.textContent = labelText;
      row.appendChild(nameEl);
      let control;
      if (kind === 'select') {
        control = document.createElement('select');
        for (const [value, optionLabel] of options) {
          const option = document.createElement('option');
          option.value = value;
          option.textContent = optionLabel;
          control.appendChild(option);
        }
        control.value = settings.get(key);
        control.addEventListener('change', () => {
          settings.set(key, control.value);
          onChange?.(key);
        });
      } else if (kind === 'range') {
        control = document.createElement('input');
        control.type = 'range';
        control.min = options[0];
        control.max = options[1];
        control.step = options[2];
        control.value = settings.get(key);
        control.addEventListener('input', () => {
          settings.set(key, +control.value);
          onChange?.(key);
        });
      } else {
        control = document.createElement('input');
        control.type = 'checkbox';
        control.checked = !!settings.get(key);
        control.addEventListener('change', () => {
          settings.set(key, control.checked);
          onChange?.(key);
        });
      }
      row.appendChild(control);
      grid.appendChild(row);
    }
  }

  /** Fills the how-to-play panel: the control list for touch or keyboard, then the time-jump and monster rules. */
  buildHowTo(isTouch) {
    const bindings = isTouch
      ? [
          ['תזוזה', 'ג׳ויסטיק משמאל'],
          ['מבט', 'גרירה בצד ימין'],
          ['פעולה', 'E'],
          ['פנס', '🔦'],
          ['פלאש (מבהיל את השרוף)', '📸'],
          ['ראיית לילה', 'NV'],
          ['קפיצה בזמן', '⌛'],
          ['טלפון', '📱'],
        ]
      : [
          ['תזוזה', 'W A S D'],
          ['מבט', 'עכבר (או גרירה)'],
          ['ריצה', 'Shift'],
          ['התכופפות', 'C'],
          ['קפיצה', 'Space'],
          ['פעולה / דיבור', 'E'],
          ['פנס הטלפון', 'F'],
          ['פלאש מצלמה', 'R / קליק ימני'],
          ['ראיית לילה', 'N'],
          ['קפיצה בזמן (הנר)', 'Q'],
          ['גוף ראשון / שלישי', 'V'],
          ['מצלמה קדמית (סלפי)', 'T'],
          ['טלפון: צ׳אט, מפה, משימות', 'Tab'],
          ['מפה', 'M'],
          ['הפסקה', 'Esc'],
        ];
    let html = '<h3>שליטה</h3>';
    for (const [action, keyLabel] of bindings) {
      html += `<div class="k"><span>${action}</span><kbd>${keyLabel}</kbd></div>`;
    }
    html += '<h3>4D — הממד הרביעי הוא זמן</h3>';
    html +=
      '<p>הנר העתיק שיפתח הדליק קרע את הזמן. לחיצה על <kbd>Q</kbd> מחזירה אותך לשנייה של הפיצוץ — 23:58:07 — כשהכול קפוא: האש, החברים, המכוניות בכביש 6, אפילו הכוכבים. השרוף לא יכול להגיע לשם.</p>';
    html +=
      '<p>אבל השמן בנר נגמר מהר. כשהוא נגמר — חוזרים להווה. בקבוקי שמן זית ממלאים אותו. מה שקיים בעבר (סולם שלם, דלת פתוחה) לא תמיד קיים בהווה — ולהפך.</p>';
    html += '<h3>השרוף</h3>';
    html +=
      '<p>הוא שומע ריצה, את הווספה ואור פנס. בתוך החושך ובהתכופפות קשה לו למצוא אותך. פלאש המצלמה מבהיל אותו לכמה שניות. אם תשמעו את הלב דופק — אל תסתכלו אחורה. או שכן... מצלמת הסלפי (<kbd>T</kbd>) מראה מה מאחוריך.</p>';
    $('#howto-body').innerHTML = html;
  }

  /** Fills the cast screen with one portrait card per character, in ORDER. */
  buildCast() {
    const grid = $('#cast-grid');
    grid.innerHTML = '';
    for (const id of ORDER) {
      const member = CAST[id];
      const card = document.createElement('div');
      card.className = 'cast-card';
      card.innerHTML = `<img src="${this.game.cast.portraits[id]}" alt=""><div class="nm">${member.name}</div><div class="rl">${member.role}</div><div class="bio">${member.bio}</div>`;
      grid.appendChild(card);
    }
  }

  /**
   * Builds and plays the credits roll (a CSS scroll animation) with the ember overlay on. Resolves when the
   * animation ends or skipCredits() is called. afterEnding adds the closing line shown after finishing the story.
   */
  async credits(afterEnding = false) {
    const roll = $('#credits-roll');
    const cast = this.game.cast;
    let html = '<h1 class="fire-title"><span>הבית השרוף</span><span class="sub">של יפתח</span></h1>';
    html += '<div class="cr-line">משחק עולם פתוח על פי הסרט</div>';
    html += '<div class="cr-sec">בכיכובם של</div>';
    for (const id of ORDER) {
      const member = CAST[id];
      html += `<div class="cr-person"><img src="${cast.portraits[id]}" alt=""><div class="n">${member.name}</div><div class="r">${member.role}</div></div>`;
    }
    html += '<div class="cr-sec">צולם בקציר</div><div class="cr-line">8 באוגוסט 2024 · 22:43</div>';
    html +=
      '<div class="cr-sec">תודה מיוחדת</div><div class="cr-line">לכל מי שנשאר ער עד הזריחה בתצפית</div><div class="cr-line">לווספה של עומר, שעדיין לא מתניעה</div><div class="cr-line">ולגרביים של הלו־קיטי</div>';
    if (cast.polaroidUrls.length) {
      html += '<div class="cr-sec">מאחורי הקלעים</div><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">';
      for (const polaroid of cast.polaroidUrls) {
        html += `<img src="${polaroid.url}" style="width:150px;height:190px;object-fit:cover;border:6px solid #eee;transform:rotate(${(Math.random() * 6 - 3).toFixed(1)}deg)">`;
      }
      html += '</div>';
    }
    html += '<div class="cr-sec">ועכשיו?</div><div class="cr-line" style="font-size:30px">הסרט — בקרוב.</div>';
    html += `<div class="cr-line" style="margin-top:40vh;color:#666">${afterEnding ? 'אף אחד לא יצא משם אותו דבר.' : ''}</div>`;
    roll.innerHTML = html;
    // Restart the scroll animation from the top.
    roll.classList.remove('run');
    roll.offsetWidth;
    roll.classList.add('run');
    this.show('credits');
    this.embers(true);
    return new Promise((resolve) => {
      // Shared by the natural end of the scroll animation and by skipCredits().
      const finish = () => {
        this.hide('credits');
        this.embers(false);
        resolve();
      };
      this._creditsDone = finish;
      roll.addEventListener('animationend', finish, {
        once: true,
      });
    });
  }

  /** Ends a running credits roll early. */
  skipCredits() {
    if (this._creditsDone) {
      const finish = this._creditsDone;
      this._creditsDone = null;
      finish();
    }
  }

  // ------------------------------------------------------------------------------------------------
  // Ember particle overlay
  // ------------------------------------------------------------------------------------------------

  /**
   * Sets up the full-window ember canvas and its animation loop. Particles live in normalised screen space:
   * x, y in 0..1, v = rise speed (screen heights per second), s = radius in px, p = phase offset.
   * The loop always runs but only draws while embers(true) is active.
   */
  initEmbers() {
    const canvas = this.emberCanvas;
    const g = canvas.getContext('2d');
    const particles = [];
    const resize = () => {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    for (let i = 0; i < 90; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        v: 0.02 + Math.random() * 0.06,
        s: 0.8 + Math.random() * 2.2,
        p: Math.random() * 10,
      });
    }
    const tick = (now) => {
      if (this._embersOn) {
        g.clearRect(0, 0, canvas.width, canvas.height);
        for (const ember of particles) {
          // Rise by a fixed 16 ms step per frame with a slow sideways sway; re-enter at the bottom once off the top.
          ember.y -= ember.v * 0.016;
          ember.x += Math.sin(now * 0.001 + ember.p) * 0.0006;
          if (ember.y < -0.05) {
            ember.y = 1.05;
            ember.x = Math.random();
          }
          // Flicker between dim orange and bright yellow.
          const glow = 0.5 + Math.sin(now * 0.006 + ember.p * 7) * 0.5;
          g.fillStyle = `rgba(255,${120 + glow * 80},${40 + glow * 30},${0.35 + glow * 0.6})`;
          g.beginPath();
          g.arc(ember.x * canvas.width, ember.y * canvas.height, ember.s, 0, Math.PI * 2);
          g.fill();
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** Turns the ember overlay on or off (and wipes the canvas when turning it off). */
  embers(on) {
    this._embersOn = on;
    this.emberCanvas.classList.toggle('on', on);
    if (!on) {
      this.emberCanvas.getContext('2d').clearRect(0, 0, this.emberCanvas.width, this.emberCanvas.height);
    }
  }
}
