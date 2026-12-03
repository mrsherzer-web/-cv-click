import { formatClock, clamp } from '../core/utils.js';
import { CAST, ORDER } from '../game/Cast.js';
import { fenceRadius, STREETS, PLACES } from '../world/Layout.js';
const $ = (e) => document.querySelector(e);
const wait = (e) => new Promise((t) => setTimeout(t, e));
export class UI {
  constructor(e) {
    this.game = e;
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
    this.dlgState = null;
    this.subTimer = null;
    this.handlers = {};
    this.screenStack = [];
    this.chat = [];
    this.tasks = [];
    this.photos = [];
    this.buildCompass();
    this.bindMenus();
    this.emberCanvas = $('#embers');
    this.initEmbers();
    document.querySelectorAll('.phone-tabs button').forEach((e) => e.addEventListener('click', () => this.phoneTab(e.dataset.tab)));
    $('#dialogue').addEventListener('click', () => this.dialogueNext());
    $('#viewer').addEventListener('click', () => this.closeViewer());
    this.applySubSize();
  }
  show(e) {
    let t = document.getElementById(e);
    if (t) {
      t.classList.add('show');
      t.classList.remove('hidden');
    }
  }
  hide(e) {
    let t = document.getElementById(e);
    if (t) {
      t.classList.remove('show');
      if (!t.classList.contains('screen')) {
        t.classList.add('hidden');
      }
    }
  }
  isShown(e) {
    let t = document.getElementById(e);
    return t && (t.classList.contains('show') || (!t.classList.contains('screen') && !t.classList.contains('hidden')));
  }
  on(e, t) {
    this.handlers[e] = t;
  }
  bindMenus() {
    document.querySelectorAll('[data-act]').forEach((e) => {
      e.addEventListener('click', (t) => {
        t.stopPropagation();
        this.game.audio?.uiClick?.();
        let n = this.handlers[e.dataset.act];
        if (n) {
          n(e);
        }
      });
    });
  }
  setLoading(e, t) {
    $('#load-bar').style.width = `${Math.round(e * 100)}%`;
    if (t) {
      $('#load-text').textContent = t;
    }
  }
  hud(e) {
    this.el.hud.classList.toggle('hidden', !e);
  }
  cinematic(e) {
    document.body.classList.toggle('cinematic', e);
  }
  updateHUD(e) {
    let t = this.el;
    t.stampDate.textContent = e.date;
    t.stampTime.textContent = formatClock(e.clock);
    let n = Math.round(e.battery);
    t.battFill.style.width = `${n}%`;
    t.battPct.textContent = `${n}%`;
    t.battery.classList.toggle('low', n < 15);
    t.stamina.querySelector('.fill').style.transform = `scaleX(${e.stamina / 100})`;
    t.stamina.style.opacity = +(e.stamina < 99);
    t.oil.style.display = e.hasLamp ? '' : 'none';
    t.oil.querySelector('.fill').style.transform = `scaleX(${e.oil / 100})`;
    let r = [];
    if (e.nv) {
      r.push('<span class="nv">NIGHT VISION</span>');
    }
    if (e.flashlight) {
      r.push('<span>LIGHT ON</span>');
    }
    if (e.past) {
      r.push('<span class="past">◷ 23:58:07 — TIME FROZEN</span>');
    }
    if (e.selfie) {
      r.push('<span>FRONT CAM</span>');
    }
    let i = r.join('');
    if (i !== this._tags) {
      t.tags.innerHTML = i;
      this._tags = i;
    }
    let a = ((-e.yaw * 180) / Math.PI + 360) % 360;
    let o = t.compassStrip.parentElement.clientWidth;
    t.compassStrip.style.transform = `translateX(${o / 2 - a * 3}px)`;
    if (e.target) {
      let n = (((Math.atan2(e.target.x - e.pos.x, -(e.target.z - e.pos.z)) * 180) / Math.PI - a + 540) % 360) - 180;
      n = clamp(n, -75, 75);
      t.compassMarker.style.display = '';
      t.compassMarker.style.left = `${o / 2 + n * 3}px`;
      let r = Math.hypot(e.target.x - e.pos.x, e.target.z - e.pos.z);
      t.objDist.textContent = r > 6 ? `${Math.round(r)}m` : '';
    } else {
      t.compassMarker.style.display = 'none';
      t.objDist.textContent = '';
    }
    if (e.marker && e.markersOn) {
      t.marker.classList.add('on');
      t.marker.style.left = `${e.marker.x}px`;
      t.marker.style.top = `${e.marker.y}px`;
      t.marker.innerHTML = `<span>${Math.round(e.marker.d)}m</span>`;
    } else {
      t.marker.classList.remove('on');
    }
    if (e.embers !== this._embers) {
      this._embers = e.embers;
      t.embers.innerHTML = e.showEmbers ? [0, 1, 2].map((t) => `<div class="slot ${t < e.embers ? 'full' : ''}"></div>`).join('') : '';
    }
    t.crosshair.classList.toggle('active', !!e.promptOn);
    t.eraClock.classList.toggle('on', !!e.past);
    if (e.past) {
      t.eraClock.textContent = `◷ ${Math.round(e.oil)}%`;
    }
  }
  buildCompass() {
    let e = this.el.compassStrip;
    let t = {
      0: 'N',
      45: 'NE',
      90: 'E',
      135: 'SE',
      180: 'S',
      225: 'SW',
      270: 'W',
      315: 'NW',
    };
    let n = '';
    for (let e = -360; e <= 720; e += 15) {
      let r = ((e % 360) + 360) % 360;
      let i = t[r] ?? (r % 45 == 0 ? '' : '·');
      n += `<span style="left:${e * 3}px">${i}</span>`;
    }
    e.innerHTML = n;
  }
  setObjective(e, t = true) {
    this.el.objText.textContent = e || '';
    this.el.obj.style.opacity = +!!e;
    if (t && e) {
      this.el.obj.classList.remove('flash');
      this.el.obj.offsetWidth;
      this.el.obj.classList.add('flash');
      this.game.audio?.objective?.();
    }
  }
  prompt(e, t = 'E') {
    if (!e) {
      this.el.prompt.classList.remove('on');
      return;
    }
    let n = `${this.game.touch ? '' : `<kbd>${t}</kbd>`}${e}`;
    if (n !== this._prompt) {
      this.el.prompt.innerHTML = n;
      this._prompt = n;
    }
    this.el.prompt.classList.add('on');
  }
  hintKeys(e, t = 7000) {
    this.el.hint.innerHTML = e;
    this.el.hint.style.opacity = 1;
    clearTimeout(this._hintT);
    this._hintT = setTimeout(() => {
      this.el.hint.style.opacity = 0;
    }, t);
  }
  subtitle(e, t = null, n = 3800, r = false) {
    let i = this.el.sub;
    let a = t ? CAST[t]?.short || t : '';
    i.innerHTML = (a ? `<span class="who">${a}:</span>` : '') + e;
    i.classList.toggle('narr', r);
    i.classList.add('on');
    clearTimeout(this.subTimer);
    this._subRes?.();
    this.speak(e, t, r);
    return new Promise((e) => {
      this._subRes = e;
      this.subTimer = setTimeout(() => {
        i.classList.remove('on');
        this._subRes = null;
        e();
      }, n);
    });
  }
  clearSubtitle() {
    clearTimeout(this.subTimer);
    this.el.sub.classList.remove('on');
  }
  toast(e, t = 4200) {
    let n = document.createElement('div');
    n.className = 't';
    n.innerHTML = e;
    this.el.toast.appendChild(n);
    setTimeout(() => {
      n.classList.add('out');
      setTimeout(() => n.remove(), 450);
    }, t);
  }
  async titleCard(e, t = '', { style: n = '', hold: r = 2600, fadeIn: i = 900, fadeOut: a = 900, overlay: o = false } = {}) {
    let s = (this.el.tc ||= $('#titlecard'));
    s.className = '';
    if (n) {
      s.classList.add(n);
    }
    if (o) {
      s.classList.add('overlay');
    }
    $('#tc-main').innerHTML = e;
    $('#tc-sub').innerHTML = t;
    s.classList.remove('hidden');
    s.offsetWidth;
    s.style.transition = `opacity ${i}ms`;
    s.classList.add('on');
    await wait(i + r);
    s.style.transition = `opacity ${a}ms`;
    s.classList.remove('on');
    await wait(a);
    s.classList.add('hidden');
  }
  async fade(e, t = 600) {
    let n = $('#fade');
    n.style.transition = `opacity ${t}ms`;
    n.classList.toggle('on', e);
    await wait(t);
  }
  dialogue(e) {
    return new Promise((t) => {
      this.dlgState = {
        lines: e,
        i: -1,
        typing: false,
        choices: [],
        resolve: t,
      };
      this.el.dlg.classList.remove('hidden');
      document.body.classList.add('dlg');
      this.dialogueNext();
    });
  }
  get inDialogue() {
    return !!this.dlgState;
  }
  dialogueNext() {
    let e = this.dlgState;
    if (!e || e.waitChoice) {
      return;
    }
    if (e.typing) {
      this.finishTyping();
      return;
    }
    e.i++;
    if (e.i >= e.lines.length) {
      this.el.dlg.classList.add('hidden');
      document.body.classList.remove('dlg');
      this.dlgState = null;
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      e.resolve(e.choices);
      return;
    }
    let t = e.lines[e.i];
    if (t.do) {
      t.do();
    }
    let n = CAST[t.who];
    let r = $('#dlg-portrait');
    if (n) {
      r.src = this.game.cast.portraits[t.who];
      r.classList.remove('none');
      $('#dlg-name').innerHTML = `${n.name}<small>${n.role}</small>`;
    } else {
      r.classList.add('none');
      $('#dlg-name').innerHTML = t.name || '';
    }
    let i = $('#dlg-text');
    i.classList.toggle('narr', !!t.narr);
    let a = $('#dlg-choices');
    a.innerHTML = '';
    e.full = t.text;
    e.typing = true;
    let o = 0;
    i.textContent = '';
    clearInterval(this._typeT);
    this._typeT = setInterval(() => {
      o += 2;
      i.textContent = e.full.slice(0, o);
      if (o % 6 == 0) {
        this.game.audio?.blip?.(t.who);
      }
      if (o >= e.full.length) {
        this.finishTyping();
      }
    }, 22);
    this.speak(t.text, t.who, t.narr);
  }
  finishTyping() {
    let e = this.dlgState;
    if (!e) {
      return;
    }
    clearInterval(this._typeT);
    e.typing = false;
    $('#dlg-text').textContent = e.full;
    let t = e.lines[e.i];
    if (t.choices) {
      e.waitChoice = true;
      let n = $('#dlg-choices');
      n.innerHTML = '';
      t.choices.forEach((e, t) => {
        let r = document.createElement('button');
        r.className = 'btn';
        r.textContent = `${t + 1}. ${e}`;
        r.addEventListener('click', (e) => {
          e.stopPropagation();
          this.choose(t);
        });
        n.appendChild(r);
      });
    }
  }
  choose(e) {
    let t = this.dlgState;
    if (!t || !t.waitChoice) {
      return;
    }
    t.waitChoice = false;
    t.choices.push(e);
    let n = t.lines[t.i];
    if (n.onChoice) {
      n.onChoice(e);
    }
    if (n.replies && n.replies[e]) {
      t.lines.splice(t.i + 1, 0, ...n.replies[e]);
    }
    this.dialogueNext();
  }
  speak(e, t, n) {
    if (this.game.settings.get('narration') && window.speechSynthesis) {
      try {
        let r = new SpeechSynthesisUtterance(e.replace(/[—…"]/g, ' '));
        r.lang = 'he-IL';
        let i = window.speechSynthesis.getVoices().filter((e) => e.lang && e.lang.startsWith('he'));
        if (i.length) {
          r.voice = i[(ORDER.indexOf(t) + 5) % i.length];
        }
        r.rate = n ? 0.92 : 1.05;
        r.pitch =
          {
            gal: 0.9,
            omer: 0.85,
            yoav: 1,
            dolev: 1.15,
            yiftach: 1.05,
          }[t] ?? 1;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(r);
      } catch {}
    }
  }
  applySubSize() {
    let e = this.game.settings.get('subtitles');
    document.body.classList.toggle('subs-large', e === 'large');
    document.body.classList.toggle('subs-small', e === 'small');
  }
  openPhone(e = 'chat') {
    this.el.phone.classList.remove('hidden');
    document.body.classList.add('phone-open');
    let t = $('.phone-close');
    if (this.game.touch) {
      t.textContent = 'סגירה ✕';
    }
    if (!t._wired) {
      t._wired = true;
      t.addEventListener('click', (e) => {
        e.stopPropagation();
        this.closePhone();
        if (!this.game.touch) {
          this.game.input.requestLock(true);
        }
      });
    }
    this.phoneTab(e);
    $('#ph-time').textContent = formatClock(this.game.clock).slice(0, 5);
    $('#ph-batt').textContent = `${Math.round(this.game.player.battery)}%`;
    this.renderChat();
    this.renderTasks();
    this.renderPhotos();
  }
  closePhone() {
    this.el.phone.classList.add('hidden');
    document.body.classList.remove('phone-open');
  }
  get phoneOpen() {
    return !this.el.phone.classList.contains('hidden');
  }
  phoneTab(e) {
    document.querySelectorAll('.phone-tabs button').forEach((t) => t.classList.toggle('on', t.dataset.tab === e));
    document.querySelectorAll('.phone-body .tab').forEach((t) => t.classList.toggle('on', t.id === 'ph-' + e));
    if (e === 'map') {
      this.drawMap();
    }
    this.phoneTabName = e;
  }
  addMessage(e, t = true) {
    this.chat.push({
      ...e,
      fresh: true,
    });
    if (t && !e.me) {
      let t = CAST[e.from]?.short || e.from || '';
      this.toast(`📱 <b>${t}</b>: ${e.text}`, 5200);
      this.game.audio?.ping?.();
      if (this.game.settings.get('vibration')) {
        this.game.vibrate?.([40, 60, 40]);
      }
    }
    if (this.phoneOpen) {
      this.renderChat();
    }
  }
  renderChat() {
    let e = {
      gal: '#53bdeb',
      omer: '#ffb347',
      yoav: '#25d366',
      dolev: '#ff6b9d',
      yiftach: '#e9edef',
    };
    let t = '<div class="chat-head">החבר׳ה 🔥 קציר<small>גל, עומר, יואב, דולב, את/ה</small></div>';
    for (let n of this.chat) {
      if (n.sys) {
        t += `<div class="msg sys">${n.text}</div>`;
        continue;
      }
      let r = n.from === 'yiftach';
      t += `<div class="msg ${r ? 'me' : ''} ${n.fresh ? 'new' : ''}">${r ? '' : `<div class="from" style="color:${e[n.from] || '#fff'}">${CAST[n.from]?.short || ''}</div>`}${n.text}<div class="tm">${n.time || ''}</div></div>`;
      n.fresh = false;
    }
    let n = $('#ph-chat');
    n.innerHTML = t;
    n.scrollTop = n.scrollHeight;
  }
  setTasks(e) {
    this.tasks = e;
    if (this.phoneOpen) {
      this.renderTasks();
    }
  }
  renderTasks() {
    $('#ph-tasks').innerHTML =
      this.tasks
        .map(
          (e) =>
            `<div class="task ${e.done ? 'done' : ''} ${e.cur ? 'cur' : ''}">${e.done ? '✓ ' : '◦ '}${e.text}${e.note ? `<small>${e.note}</small>` : ''}</div>`,
        )
        .join('') || '<div class="task">אין משימות פתוחות.</div>';
  }
  addPhoto(e, t = '') {
    this.photos.push({
      url: e,
      caption: t,
    });
  }
  renderPhotos() {
    let e = $('#ph-photos');
    e.innerHTML = '';
    for (let t of this.photos) {
      let n = document.createElement('img');
      n.src = t.url;
      n.addEventListener('click', () =>
        this.viewer({
          img: t.url,
          caption: t.caption,
        }),
      );
      e.appendChild(n);
    }
    if (!this.photos.length) {
      e.innerHTML = '<div class="task">אין עדיין תמונות.</div>';
    }
  }
  drawMap() {
    let e = $('#map-canvas');
    let t = e.getContext('2d');
    let n = e.width;
    let r = n / 760;
    let i = n / 2;
    let a = n / 2;
    let o = (e, t) => [i + e * r, a + t * r];
    t.fillStyle = '#0c0d10';
    t.fillRect(0, 0, n, n);
    t.strokeStyle = 'rgba(255,190,90,0.35)';
    t.lineWidth = 2;
    t.setLineDash([6, 6]);
    t.beginPath();
    for (let e = 0; e <= 120; e++) {
      let n = (e / 120) * Math.PI * 2;
      let r = fenceRadius(n);
      let [i, a] = o(Math.cos(n) * r, Math.sin(n) * r);
      if (e) {
        t.lineTo(i, a);
      } else {
        t.moveTo(i, a);
      }
    }
    t.stroke();
    t.setLineDash([]);
    for (let e of STREETS) {
      t.strokeStyle = e.main ? '#6d6f74' : '#4a4c52';
      t.lineWidth = e.width * r * 1.25;
      t.lineCap = 'round';
      t.lineJoin = 'round';
      t.beginPath();
      e.dense.forEach(([e, n], r) => {
        let [i, a] = o(e, n);
        if (r) {
          t.lineTo(i, a);
        } else {
          t.moveTo(i, a);
        }
      });
      if (e.closed) {
        t.closePath();
      }
      t.stroke();
    }
    t.fillStyle = 'rgba(200,190,170,0.18)';
    for (let e of this.game.world.plotsInfo) {
      let n = e.plot;
      t.save();
      let [i, a] = o(n.x, n.z);
      t.translate(i, a);
      t.rotate(-n.rot);
      t.fillRect((-e.info.w / 2) * r, (-e.info.d / 2) * r - 2, e.info.w * r, e.info.d * r);
      t.restore();
    }
    t.font = `700 ${Math.round((n / 720) * 15)}px Heebo, Arial`;
    t.textAlign = 'center';
    t.direction = 'rtl';
    let s = (e, n, r, i = '#d8d2c6') => {
      let [a, s] = o(n, r);
      t.fillStyle = 'rgba(0,0,0,0.6)';
      t.fillText(e, a + 1, s + 1);
      t.fillStyle = i;
      t.fillText(e, a, s);
    };
    s('הבית של יפתח', PLACES.yiftach.x, PLACES.yiftach.z + 22, '#ff9a4a');
    s('התצפית', PLACES.lookout.x + 4, PLACES.lookout.z - 18);
    s('החורבה', PLACES.ruins.x, PLACES.ruins.z + 22);
    s('המחסן', PLACES.shed.x, PLACES.shed.z + 24);
    s('מגדל המים', PLACES.waterTower.x, PLACES.waterTower.z - 10);
    s('מועדון', PLACES.youthClub.x + 8, PLACES.youthClub.z + 18);
    s('מכולת', PLACES.grocery.x - 6, PLACES.grocery.z - 10);
    s('שער', PLACES.gate.x + 10, PLACES.gate.z + 22);
    for (let e of this.game.mapMarkers?.() || []) {
      let [n, r] = o(e.x, e.z);
      t.fillStyle = e.color || '#ff7a1f';
      t.beginPath();
      t.arc(n, r, 7, 0, Math.PI * 2);
      t.fill();
      t.strokeStyle = '#000';
      t.lineWidth = 2;
      t.stroke();
      if (e.label) {
        s(e.label, e.x, e.z - 16, e.color);
      }
    }
    let c = this.game.player;
    let [l, u] = o(c.pos.x, c.pos.z);
    t.save();
    t.translate(l, u);
    t.rotate(-c.yaw);
    t.fillStyle = '#4dc3ff';
    t.beginPath();
    t.moveTo(0, -12);
    t.lineTo(8, 9);
    t.lineTo(0, 4);
    t.lineTo(-8, 9);
    t.closePath();
    t.fill();
    t.restore();
    t.fillStyle = '#888';
    t.font = '12px monospace';
    t.textAlign = 'left';
    t.direction = 'ltr';
    t.fillText('N ↑', 10, 18);
  }
  viewer({ img: e, imgs: t, note: n, sig: r, caption: i }) {
    let a = $('#viewer-inner');
    a.innerHTML = '';
    for (let n of t || (e ? [e] : [])) {
      let e = document.createElement('img');
      e.src = n;
      a.appendChild(e);
    }
    if (n) {
      let e = document.createElement('div');
      e.className = 'note';
      e.textContent = n;
      if (r) {
        let t = document.createElement('div');
        t.className = 'sig';
        t.textContent = r;
        e.appendChild(t);
      }
      a.appendChild(e);
    }
    if (i) {
      let e = document.createElement('div');
      e.className = 'caption';
      e.textContent = i;
      a.appendChild(e);
    }
    this.show('viewer');
    return new Promise((e) => {
      this._viewerRes = e;
    });
  }
  get viewerOpen() {
    return $('#viewer').classList.contains('show');
  }
  closeViewer() {
    this.hide('viewer');
    if (this._viewerRes) {
      let e = this._viewerRes;
      this._viewerRes = null;
      e();
    }
  }
  buildSettings(e) {
    let t = this.game.settings;
    let n = [
      [
        'quality',
        'איכות גרפיקה',
        'select',
        [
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
    let r = $('#set-grid');
    r.innerHTML = '';
    for (let [i, a, o, s] of n) {
      let n = document.createElement('label');
      n.className = 'set-row';
      let c = document.createElement('span');
      c.textContent = a;
      n.appendChild(c);
      let l;
      if (o === 'select') {
        l = document.createElement('select');
        for (let [e, t] of s) {
          let n = document.createElement('option');
          n.value = e;
          n.textContent = t;
          l.appendChild(n);
        }
        l.value = t.get(i);
        l.addEventListener('change', () => {
          t.set(i, l.value);
          e?.(i);
        });
      } else if (o === 'range') {
        l = document.createElement('input');
        l.type = 'range';
        l.min = s[0];
        l.max = s[1];
        l.step = s[2];
        l.value = t.get(i);
        l.addEventListener('input', () => {
          t.set(i, +l.value);
          e?.(i);
        });
      } else {
        l = document.createElement('input');
        l.type = 'checkbox';
        l.checked = !!t.get(i);
        l.addEventListener('change', () => {
          t.set(i, l.checked);
          e?.(i);
        });
      }
      n.appendChild(l);
      r.appendChild(n);
    }
  }
  buildHowTo(e) {
    let t = e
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
    let n = '<h3>שליטה</h3>';
    for (let [e, r] of t) {
      n += `<div class="k"><span>${e}</span><kbd>${r}</kbd></div>`;
    }
    n += '<h3>4D — הממד הרביעי הוא זמן</h3>';
    n +=
      '<p>הנר העתיק שיפתח הדליק קרע את הזמן. לחיצה על <kbd>Q</kbd> מחזירה אותך לשנייה של הפיצוץ — 23:58:07 — כשהכול קפוא: האש, החברים, המכוניות בכביש 6, אפילו הכוכבים. השרוף לא יכול להגיע לשם.</p>';
    n +=
      '<p>אבל השמן בנר נגמר מהר. כשהוא נגמר — חוזרים להווה. בקבוקי שמן זית ממלאים אותו. מה שקיים בעבר (סולם שלם, דלת פתוחה) לא תמיד קיים בהווה — ולהפך.</p>';
    n += '<h3>השרוף</h3>';
    n +=
      '<p>הוא שומע ריצה, את הווספה ואור פנס. בתוך החושך ובהתכופפות קשה לו למצוא אותך. פלאש המצלמה מבהיל אותו לכמה שניות. אם תשמעו את הלב דופק — אל תסתכלו אחורה. או שכן... מצלמת הסלפי (<kbd>T</kbd>) מראה מה מאחוריך.</p>';
    $('#howto-body').innerHTML = n;
  }
  buildCast() {
    let e = $('#cast-grid');
    e.innerHTML = '';
    for (let t of ORDER) {
      let n = CAST[t];
      let r = document.createElement('div');
      r.className = 'cast-card';
      r.innerHTML = `<img src="${this.game.cast.portraits[t]}" alt=""><div class="nm">${n.name}</div><div class="rl">${n.role}</div><div class="bio">${n.bio}</div>`;
      e.appendChild(r);
    }
  }
  async credits(e = false) {
    let t = $('#credits-roll');
    let n = this.game.cast;
    let r = '<h1 class="fire-title"><span>הבית השרוף</span><span class="sub">של יפתח</span></h1>';
    r += '<div class="cr-line">משחק עולם פתוח על פי הסרט</div>';
    r += '<div class="cr-sec">בכיכובם של</div>';
    for (let e of ORDER) {
      let t = CAST[e];
      r += `<div class="cr-person"><img src="${n.portraits[e]}" alt=""><div class="n">${t.name}</div><div class="r">${t.role}</div></div>`;
    }
    r += '<div class="cr-sec">צולם בקציר</div><div class="cr-line">8 באוגוסט 2024 · 22:43</div>';
    r +=
      '<div class="cr-sec">תודה מיוחדת</div><div class="cr-line">לכל מי שנשאר ער עד הזריחה בתצפית</div><div class="cr-line">לווספה של עומר, שעדיין לא מתניעה</div><div class="cr-line">ולגרביים של הלו־קיטי</div>';
    if (n.polaroidUrls.length) {
      r += '<div class="cr-sec">מאחורי הקלעים</div><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">';
      for (let e of n.polaroidUrls) {
        r += `<img src="${e.url}" style="width:150px;height:190px;object-fit:cover;border:6px solid #eee;transform:rotate(${(Math.random() * 6 - 3).toFixed(1)}deg)">`;
      }
      r += '</div>';
    }
    r += '<div class="cr-sec">ועכשיו?</div><div class="cr-line" style="font-size:30px">הסרט — בקרוב.</div>';
    r += `<div class="cr-line" style="margin-top:40vh;color:#666">${e ? 'אף אחד לא יצא משם אותו דבר.' : ''}</div>`;
    t.innerHTML = r;
    t.classList.remove('run');
    t.offsetWidth;
    t.classList.add('run');
    this.show('credits');
    this.embers(true);
    return new Promise((e) => {
      let n = () => {
        this.hide('credits');
        this.embers(false);
        e();
      };
      this._creditsDone = n;
      t.addEventListener('animationend', n, {
        once: true,
      });
    });
  }
  skipCredits() {
    if (this._creditsDone) {
      let e = this._creditsDone;
      this._creditsDone = null;
      e();
    }
  }
  initEmbers() {
    let e = this.emberCanvas;
    let t = e.getContext('2d');
    let n = [];
    let r = () => {
      e.width = innerWidth;
      e.height = innerHeight;
    };
    r();
    window.addEventListener('resize', r);
    for (let e = 0; e < 90; e++) {
      n.push({
        x: Math.random(),
        y: Math.random(),
        v: 0.02 + Math.random() * 0.06,
        s: 0.8 + Math.random() * 2.2,
        p: Math.random() * 10,
      });
    }
    let i = (r) => {
      if (this._embersOn) {
        t.clearRect(0, 0, e.width, e.height);
        for (let i of n) {
          i.y -= i.v * 0.016;
          i.x += Math.sin(r * 0.001 + i.p) * 0.0006;
          if (i.y < -0.05) {
            i.y = 1.05;
            i.x = Math.random();
          }
          let n = 0.5 + Math.sin(r * 0.006 + i.p * 7) * 0.5;
          t.fillStyle = `rgba(255,${120 + n * 80},${40 + n * 30},${0.35 + n * 0.6})`;
          t.beginPath();
          t.arc(i.x * e.width, i.y * e.height, i.s, 0, Math.PI * 2);
          t.fill();
        }
      }
      requestAnimationFrame(i);
    };
    requestAnimationFrame(i);
  }
  embers(e) {
    this._embersOn = e;
    this.emberCanvas.classList.toggle('on', e);
    if (!e) {
      this.emberCanvas.getContext('2d').clearRect(0, 0, this.emberCanvas.width, this.emberCanvas.height);
    }
  }
}
