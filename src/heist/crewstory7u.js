/* Chapter 5 "PREMIERE": the chapter's own HUD (src/heist/crewstory7u.js), mixed into HCrewStory7.
   Letterbox, scene card, fail / continue cards, the choice panel (no default, no countdown), action buttons (keyboard + touch),
   chips (a timer, a meter), the timing bar, the phone call, the tap marker, the reticle, black-and-white, the end card.
   Everything sits in #c7-ui inside H.stage (1280 x 720 stage pixels), so it scales with the stage on a phone. */
(function () {
  'use strict';
  const S7 = window.HCrewStory7; if (!S7) return;
  const clamp = S7.clamp;
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  Object.assign(S7, {
    CSS: `
    #c7-ui { position:absolute; inset:0; pointer-events:none; z-index:8; font-family:var(--body, system-ui); color:#fff; }
    #c7-ui .lb { position:absolute; left:0; right:0; height:54px; background:#000; transform:scaleY(0); transition:transform .5s cubic-bezier(.3,.7,.2,1); }
    #c7-ui .lb.t { top:0; transform-origin:top; } #c7-ui .lb.b { bottom:0; transform-origin:bottom; } #c7-ui.cine .lb { transform:scaleY(1); } #c7-ui.cine .chips { opacity:0; }
    #stage.compact:has(#c7-ui.cine) #lk-ui .lk-sub { bottom:62px !important; } /* the subtitles stand above the black bar, in an arena and in a car too */
    #hhud.c7-cine > .hh-obj, #hhud.c7-cine > .hh-tr, #hhud.c7-cine > .hh-speed, #hhud.c7-cine > .hh-help, #hhud.c7-cine > .hh-prompt, #hhud.c7-cine > .hh-bl, #hhud.c7-cine > .hh-tl, #hhud.c7-cine > .hh-toasts { opacity:0 !important; transition:opacity .3s; }
    #hhud.c7-on .hh-money { display:none; }
    #hhud.c7-on .hh-toasts { top:22px; right:214px; max-width:250px; } [dir="rtl"] #hhud.c7-on .hh-toasts { right:auto; left:214px; }
    #c7-ui .c7card { position:absolute; left:6%; bottom:21%; opacity:0; transform:translateY(10px); transition:opacity .6s, transform .6s; text-shadow:0 2px 14px rgba(0,0,0,.85); }
    [dir="rtl"] #c7-ui .c7card { left:auto; right:6%; text-align:right; }
    #c7-ui .c7card.on { opacity:1; transform:none; }
    #c7-ui:not(.touch) .c7card.up { bottom:37%; }   /* over a gunfight's or a drive's HUD: clear of the weapon panel, the round map and the speed in the corners (set in tick) */
    [dir="rtl"] #c7-ui.touch.ride .c7card { right:11%; }   /* a drive on a phone in Hebrew: beside the camera button, not under it */
    #c7-ui.touch .c7card { bottom:auto; top:27%; } #c7-ui.touch .c7card b { font-size:28px; } #c7-ui.touch .c7card strong { font-size:44px; }
    #c7-ui .c7card b { display:block; font:400 34px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:5px; color:#ffc94a; }
    #c7-ui .c7card strong { display:block; font:400 54px/1.1 'Secular One','Bebas Neue',sans-serif; margin-top:2px; }
    #c7-ui .c7card span { display:block; font:700 17px/1 var(--body, system-ui); letter-spacing:3px; opacity:.8; margin-top:8px; }
    #c7-ui .fail, #c7-ui .cont, #c7-ui .choice { position:absolute; left:50%; top:50%; width:620px; transform:translate(-50%, -46%); opacity:0; transition:opacity .35s, transform .35s; padding:20px 26px 22px; border-radius:16px;
      background:linear-gradient(180deg, rgba(20,14,26,.9), rgba(10,8,14,.94)); border:1px solid rgba(255,201,74,.35); box-shadow:0 12px 48px rgba(0,0,0,.6); text-align:center; visibility:hidden; }
    #c7-ui .fail.on, #c7-ui .cont.on, #c7-ui .choice.on { opacity:1; transform:translate(-50%, -50%); pointer-events:auto; visibility:visible; }
    #c7-ui .cont small, #c7-ui .choice small { display:block; font:700 14px/1 var(--body, system-ui); letter-spacing:4px; color:#ffc94a; }
    #c7-ui .fail b, #c7-ui .cont b { display:block; font:400 44px/1.1 'Secular One','Bebas Neue',sans-serif; margin:8px 0 6px; }
    #c7-ui .fail p, #c7-ui .cont p { margin:0 0 12px; font:500 19px/1.45 var(--body, system-ui); opacity:.92; }
    #c7-ui .pbar { height:4px; border-radius:2px; background:rgba(255,255,255,.14); overflow:hidden; } #c7-ui .pbar i { display:block; height:100%; background:#ff6b5c; transform:scaleX(0); transform-origin:left; } [dir="rtl"] #c7-ui .pbar i { transform-origin:right; }
    #c7-ui .fail { border-color:rgba(255,80,80,.55); } #c7-ui .fail b { color:#ff6b5c; }
    #c7-ui button { pointer-events:auto; font:800 19px/1.15 var(--body, system-ui); color:#fff; border-radius:16px; border:1px solid rgba(255,255,255,.4); background:rgba(10,6,14,.72); cursor:pointer; padding:14px 24px; margin:8px 6px 0; min-height:56px; -webkit-tap-highlight-color:transparent; touch-action:none; }
    #c7-ui button.y { background:#ffc94a; color:#1a1208; border-color:#ffc94a; }
    #c7-ui button:disabled, #c7-ui button.off { opacity:.35; }
    #c7-ui .fail:not(.on) button, #c7-ui .cont:not(.on) button, #c7-ui .choice:not(.on) button { pointer-events:none; }
    #c7-ui.touch .fail button, #c7-ui.touch .cont button { min-height:92px; min-width:220px; font-size:24px; padding:14px 30px; }
    #c7-ui .choice { width:760px; top:56%; border-color:rgba(255,255,255,.3); background:linear-gradient(180deg, rgba(8,8,12,.55), rgba(6,6,10,.78)); }
    #c7-ui .choice.low { top:74%; } #c7-ui .choice .q { font:400 30px/1.2 'Secular One','Bebas Neue',sans-serif; margin:6px 0 4px; }
    #c7-ui .choice .ops { display:flex; gap:14px; justify-content:center; flex-wrap:wrap; }
    #c7-ui .choice button { flex:1 1 280px; min-height:96px; font-size:25px; padding:14px 18px; }
    #c7-ui .choice button em { display:block; font:500 15px/1.3 var(--body, system-ui); font-style:normal; opacity:.75; margin-top:6px; }
    #c7-ui .choice button i { font-style:normal; opacity:.5; font-size:14px; margin-inline-end:8px; }
    #c7-ui .choice button.f { outline:3px solid #ffc94a; }
    #c7-ui .acts { position:absolute; right:26px; bottom:170px; display:flex; flex-direction:column-reverse; align-items:flex-end; gap:10px; max-width:420px; }
    [dir="rtl"] #c7-ui .acts { right:auto; left:26px; align-items:flex-start; }
    #c7-ui.touch .acts { right:26px; left:auto; align-items:flex-end; bottom:150px; } #c7-ui.touch.ride .acts { bottom:250px; right:96px; }
    #c7-ui .acts button { margin:0; min-width:150px; background:rgba(255,201,74,.92); color:#1a1208; border-color:#ffc94a; box-shadow:0 6px 22px rgba(0,0,0,.45); }
    #c7-ui .acts button.alt { background:rgba(10,6,14,.78); color:#fff; border-color:rgba(255,255,255,.45); }
    #c7-ui .acts button kbd { font:700 12px/1 ui-monospace,monospace; opacity:.6; margin-inline-start:10px; border:1px solid currentColor; border-radius:5px; padding:2px 5px; }
    #c7-ui.touch .acts button { min-height:92px; min-width:180px; font-size:23px; } #c7-ui.touch .acts button kbd { display:none; }
    #c7-ui .acts.row { flex-direction:row; flex-wrap:nowrap; justify-content:flex-end; max-width:620px; direction:ltr; } #c7-ui .acts.row button { min-width:96px; } #c7-ui:not(.touch) .acts.row { max-width:700px; } #c7-ui:not(.touch) .acts.row button { min-width:min-content; } [dir="rtl"] #c7-ui.ride:not(.touch) .acts { bottom:calc(28px + 180px * var(--u, 1)); }
    /* on a phone a button marked "above" sits on a line of its own over the row, so the row stays as short as it was and clear of the subtitles */
    #c7-ui.touch .acts.row.wrap { flex-wrap:wrap-reverse; } #c7-ui.touch .acts.row.wrap::after { content:''; flex-basis:100%; height:0; order:1; } #c7-ui.touch .acts.row.wrap button.up1 { order:2; }
    #c7-ui.dark .chips, #c7-ui.dark .tip, #c7-ui.dark .acts { opacity:0 !important; } #c7-ui.dark .acts button { pointer-events:none; } #c7-ui .chips, #c7-ui .acts { transition:opacity .2s; }   /* a cut to black takes the meters, the hint and the action row with it */
    #c7-ui .chips { position:absolute; top:18px; right:22px; display:flex; flex-direction:column; gap:8px; align-items:stretch; } [dir="rtl"] #c7-ui .chips { right:auto; left:22px; }
    #c7-ui.touch .chips { right:104px; } [dir="rtl"] #c7-ui.touch .chips { right:auto; left:104px; } #c7-ui.touch.gun .chips, [dir="rtl"] #c7-ui.touch.gun .chips { top:284px; right:auto; left:22px; } #c7-ui.touch.ride .chips { top:52px; right:calc(92px + 150px * var(--u, 1)); } [dir="rtl"] #c7-ui.touch.ride .chips { right:auto; left:calc(92px + 150px * var(--u, 1)); }
    #c7-ui .chip { min-width:150px; padding:7px 14px 8px; border-radius:12px; background:rgba(8,8,12,.62); border:1px solid rgba(255,255,255,.18); text-align:center; }
    #c7-ui .chip small { display:block; font:700 12px/1 var(--body, system-ui); letter-spacing:2px; opacity:.8; }
    #c7-ui .chip b { display:block; font:400 30px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:2px; margin-top:3px; }
    #c7-ui .chip .m { height:8px; border-radius:4px; background:rgba(255,255,255,.16); overflow:hidden; margin-top:6px; } #c7-ui .chip .m i { display:block; height:100%; width:100%; transform-origin:left; transform:scaleX(0); background:currentColor; } [dir="rtl"] #c7-ui .chip .m i { transform-origin:right; }
    #c7-ui .chip.warn b { color:#ff6b5c; }
    #c7-ui .tip { --tip0:132px; position:absolute; top:var(--tip0); left:50%; transform:translateX(-50%); padding:8px 16px; border-radius:10px; background:rgba(8,8,12,.6); font:600 17px/1.3 var(--body, system-ui); opacity:0; transition:opacity .25s; white-space:nowrap; }
    #stage:has(#c7-ui) #lk-ui .lk-sub span { white-space:pre-line; }   /* a line spoken in English: its translation starts a line of its own */
    #c7-ui .tip.on { opacity:1; } #c7-ui.gun:not(.touch) .tip { --tip0:182px; } #c7-ui.touch .tip { font-size:20px; white-space:normal; max-width:660px; box-sizing:border-box; text-align:center; text-wrap:balance; } #c7-ui.touch.gun .tip { font-size:17px; white-space:nowrap; max-width:none; } [dir="ltr"] #c7-ui.touch.gun .tip { left:22px; transform:none; max-width:470px; white-space:normal; text-align:left; }
    #c7-ui .tbar { position:absolute; left:50%; top:400px; width:520px; height:30px; transform:translateX(-50%); border-radius:15px; background:rgba(8,8,12,.75); border:2px solid rgba(255,255,255,.5); overflow:hidden; display:none; }
    #c7-ui .tbar.on { display:block; } #c7-ui .tbar .z { position:absolute; top:0; bottom:0; background:#3fd47a; opacity:.85; } #c7-ui .tbar .k { position:absolute; top:-3px; bottom:-3px; width:8px; margin-left:-4px; background:#fff; border-radius:4px; box-shadow:0 0 10px #fff; }
    #c7-ui .phone { position:absolute; top:128px; right:24px; width:300px; border-radius:18px; overflow:hidden; background:#0b0b10; border:2px solid rgba(255,255,255,.35); box-shadow:0 10px 40px rgba(0,0,0,.6); display:none; } #c7-ui.touch .phone { right:104px; } [dir="rtl"] #c7-ui.touch .phone { right:24px; }
    #c7-ui .phone.on { display:block; } #c7-ui .phone canvas { display:block; width:300px; height:188px; } #c7-ui .phone span { display:block; padding:7px 10px 8px; font:700 14px/1 var(--body, system-ui); text-align:center; color:#7dffb0; }
    #c7-ui .ping { position:absolute; width:74px; height:74px; margin:-37px 0 0 -37px; border-radius:50%; border:4px solid #ffe08a; box-shadow:0 0 22px #ffe08a; opacity:0; }
    #c7-ui .ping.go { animation:c7ping .7s ease-out; } @keyframes c7ping { 0% { opacity:1; transform:scale(.3); } 100% { opacity:0; transform:scale(1.5); } }
    #c7-ui .ret { position:absolute; left:50%; top:50%; width:30px; height:30px; margin:-15px 0 0 -15px; border:2px solid rgba(255,255,255,.75); border-radius:50%; display:none; } #c7-ui .ret.on { display:block; } #c7-ui .ret.hot { border-color:#ffc94a; box-shadow:0 0 14px #ffc94a; transform:scale(1.25); }
    #c7-ui .c7skip { position:absolute; top:auto; right:24px; bottom:64px; padding:9px 18px; margin:0; min-height:48px; border-radius:999px; font-size:16px; } [dir="rtl"] #c7-ui .c7skip { right:auto; left:24px; } #c7-ui.touch .c7skip { min-height:84px; padding:0 30px; font-size:21px; }
    #c7-ui .fin { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,.0); opacity:0; transition:opacity 1.2s; }
    #c7-ui .fin.on { opacity:1; } #c7-ui .fin b { font:400 92px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:8px; color:#ffe2b8; text-shadow:0 0 40px rgba(255,170,60,.6), 0 4px 18px #000; }
    #c7-ui .mark { position:absolute; padding:5px 10px; border-radius:8px; font:800 15px/1 var(--body, system-ui); transform:translate(-50%, -130%); background:rgba(8,8,12,.7); border:2px solid currentColor; white-space:nowrap; display:none; }
    #hresults.c7-res { -webkit-backdrop-filter:none; backdrop-filter:none; background:transparent; }
    #hresults.c7-res .c7-bg { position:absolute; inset:0; background:radial-gradient(ellipse at 50% 40%, rgba(10,6,16,.4), rgba(6,4,10,.9) 75%); }
    #hresults.c7-res .panel { position:relative; width:860px; max-width:95%; max-height:696px; overflow:auto; padding:14px 28px 16px; border-color:rgba(255,201,74,.5); background:linear-gradient(180deg, rgba(34,18,12,.9), rgba(14,9,20,.94)); }
    #hresults.c7-res .c7-pass { display:block; font:400 22px/1 'Bebas Neue','Secular One',sans-serif; letter-spacing:4px; color:#ffc94a; }
    #hresults.c7-res h2 { font-family:'Secular One','Bebas Neue',sans-serif; font-size:52px; font-weight:400; margin:2px 0 4px; color:#fff; text-shadow:0 0 34px rgba(255,150,60,.75); }
    #hresults.c7-res p { margin:0 0 8px; } #hresults.c7-res .c7-end { font-style:italic; color:#ffe2b8; } #hresults.c7-res .statlist { margin:6px 0 12px; font-size:16px; } #hresults.c7-res .btn { margin:4px 6px; }
    @media (max-height: 500px) { #hresults.c7-res .panel { padding:10px 18px 12px; } #hresults.c7-res h2 { font-size:34px; } #hresults.c7-res .statlist { font-size:13px; margin:2px 0 6px; } }
    `,
    ui() {
      const H = this.H; if (!H || !H.stage) return;
      if (!document.getElementById('c7-style')) { const st = document.createElement('style'); st.id = 'c7-style'; st.textContent = this.CSS; document.head.appendChild(st); }
      const old = document.getElementById('c7-ui'); if (old) old.remove();
      const root = document.createElement('div'); root.id = 'c7-ui'; if (typeof Input !== 'undefined' && Input.touchMode) root.classList.add('touch');
      root.innerHTML = `<div class="lb t"></div><div class="lb b"></div>
        <div class="c7card"><b></b><strong></strong><span></span></div>
        <div class="chips"></div><div class="tip"></div><div class="tbar"><div class="z"></div><div class="k"></div></div>
        <div class="ret"></div><div class="ping"></div><div class="mark"></div>
        <div class="phone"><canvas width="300" height="188"></canvas><span></span></div>
        <div class="acts"></div>
        <div class="choice"><small></small><div class="q"></div><div class="ops"></div></div>
        <div class="fail"><b></b><p></p><div class="pbar"><i></i></div><button type="button" class="y" data-a="retry"></button></div>
        <div class="cont"><small></small><b></b><p></p><button type="button" class="y" data-a="yes"></button><button type="button" data-a="no"></button></div>
        <div class="fin"><b></b></div>
        <button class="c7skip" type="button" hidden></button>`;
      H.stage.appendChild(root);
      const q = s => root.querySelector(s);
      const $ = this.$ = { root, card: q('.c7card'), cardC: q('.c7card b'), cardN: q('.c7card strong'), cardL: q('.c7card span'), chips: q('.chips'), tip: q('.tip'), tbar: q('.tbar'), tz: q('.tbar .z'), tk: q('.tbar .k'),
        ret: q('.ret'), ping: q('.ping'), mark: q('.mark'), phone: q('.phone'), phoneC: q('.phone canvas'), phoneS: q('.phone span'), acts: q('.acts'),
        choice: q('.choice'), chK: q('.choice small'), chQ: q('.choice .q'), chO: q('.choice .ops'),
        fail: q('.fail'), failT: q('.fail b'), failS: q('.fail p'), failBar: q('.fail .pbar i'), failB: q('.fail [data-a=retry]'),
        cont: q('.cont'), contK: q('.cont small'), contQ: q('.cont b'), contS: q('.cont p'), contY: q('.cont [data-a=yes]'), contN: q('.cont [data-a=no]'), fin: q('.fin'), finT: q('.fin b'), skip: q('.c7skip') };
      $.skip.textContent = t('c7_skip'); $.failB.textContent = t('c7_retry'); $.contK.textContent = t('c7_title'); $.contQ.textContent = t('c7_contQ'); $.contY.textContent = t('c7_cont'); $.contN.textContent = t('c7_restart'); $.finT.textContent = t('c7_fin');
      $.skip.addEventListener('pointerdown', e => { stop(e); this._skipReq = true; });
      const fg = e => { stop(e); if (this.failGo) this.failGo(); }; $.failB.addEventListener('pointerdown', fg); $.failB.addEventListener('click', fg);
      $.contY.addEventListener('click', e => { stop(e); this.cont(true); }); $.contN.addEventListener('click', e => { stop(e); this.cont(false); });
      this.chipEls = {}; this.markEls = [$.mark];
    },
    clearHud() { try { if (HHud.setObjective) HHud.setObjective('', []); HHud.help(''); HHud.prompt(); if (HHud.hideBanner) HHud.hideBanner(); } catch (e) {} },
    cine(on) { if (HHud.el) HHud.el.classList.toggle('c7-cine', !!on); if (this.$) this.$.root.classList.toggle('cine', !!on); },
    // the scene card: "02 · DON'T LOOK AT THE CAMERA / a chase to the river"
    card(n, sec) {
      const $ = this.$; if (!$) return; const run = this.run;
      $.cardC.textContent = '0' + n; $.cardN.textContent = t('c7_n' + n); $.cardL.textContent = t('c7_p' + n); $.card.classList.add('on');
      this.at(this.k(sec || 4.5), () => { if (this.$ && run === this.run) this.$.card.classList.remove('on'); });
      this.onLeave(() => { if (this.$) this.$.card.classList.remove('on'); });
    },
    // the objective panel: lines are strings (the last one is the current one) or { t, done, cur }
    obj(title, lines) { const tt = k => t(Input.touchMode && I18N.he[k + 'T'] ? k + 'T' : k); try { HHud.setObjective(title ? t(title) : '', (lines || []).map((l, i, a) => typeof l === 'string' ? { t: tt(l), done: i < a.length - 1, cur: i === a.length - 1 } : { t: tt(l.t), done: !!l.done, cur: !!l.cur })); } catch (e) {} this.tipFit(); },
    help(text) { try { HHud.help(text || ''); } catch (e) {} },
    toast(key, color) { try { HHud.toast(t(key), color); } catch (e) {} },
    tipLine(text) { const $ = this.$; if (!$) return; $.tip.textContent = text || ''; $.tip.classList.toggle('on', !!text); if (!text) this.tipBox = null; this.tipFit(); },
    // phones, a gunfight: the chips live in the left column, under whatever sits above them there (the objective box in English; the pause button and the
    // weapon read-out in Hebrew), whatever its size at the moment
    chipsFit() { const $ = this.$; if (!$) return; const c = $.chips, on = this._gunCls && Input.touchMode && c.children.length > 0; let top = '';
      if (on) { const st = Heist.stage.getBoundingClientRect(), sc = st.width / 1280 || 1, cr = c.getBoundingClientRect(), H = HHud.el; let y = 131;
        for (const el of [H && H.querySelector('.hh-obj'), H && H.querySelector('.hh-pause'), document.querySelector('#gn-ui .gn-wp')]) { if (!el) continue; const b = el.getBoundingClientRect(); if (b.width > 0 && b.height > 0 && b.left < cr.right + 8 * sc && cr.left < b.right + 8 * sc) y = Math.max(y, (b.bottom - st.top) / sc + 10); }
        top = Math.round(y) + 'px'; }
      if (c.style.top !== top) c.style.top = top; },
    // the hint strip never sits on the objective box: when the two would meet, the strip drops just below the box
    tipFit() { const $ = this.$; if (!$ || !$.tip.classList.contains('on')) return; const tp = $.tip, a = tp.getBoundingClientRect(), sc = a.height / (tp.offsetHeight || 1) || 1, base = parseFloat(getComputedStyle(tp).getPropertyValue('--tip0')) || 132, cur = parseFloat(tp.style.top) || base, top0 = a.top - (cur - base) * sc, obs = [...$.root.querySelectorAll('.chips .chip')], ob = HHud.el && HHud.el.querySelector('.hh-obj'); if (ob) obs.push(ob); if (window.HGun && HGun.active) for (const m of document.querySelectorAll('#gn-ui .gn-m')) obs.push(m); let need = top0;
      for (let pass = 0; pass < 2; pass++) for (const el of obs) { const b = el.getBoundingClientRect(); if (b.width > 0 && b.height > 0 && a.left < b.right - 2 && b.left < a.right - 2 && need < b.bottom + 6 * sc && need + a.height > b.top - 6 * sc) need = b.bottom + 8 * sc; }
      const top = Math.round(base + (need - top0) / sc), r0 = $.root.getBoundingClientRect(); if (Math.abs(cur - top) > 1) tp.style.top = top === base ? '' : top + 'px';
      this.tipBox = { x0: (a.left - r0.left) / sc, x1: (a.right - r0.left) / sc, y0: top, y1: top + a.height / sc }; },   // where the hint is (stage px): a marker over a head keeps clear of it

    /* ---- action buttons: [{ id, label (a key of the text table), keys [...], fn, alt }]; null clears. Keyboard and touch alike. */
    btns(list, row) {
      if (this.hudSync) this.hudSync();   // a ride or a gunfight that opened this very frame already has its layout
      const $ = this.$; this.btnList = [];
      if (!$) return; $.acts.textContent = ''; $.acts.classList.toggle('row', !!row); $.acts.classList.toggle('wrap', !!row && (list || []).some(b => b.above));
      for (const b of list || []) {
        const el = document.createElement('button'); el.type = 'button'; el.dataset.a = b.id; if (b.alt) el.className = 'alt'; if (b.above) el.classList.add('up1');
        el.textContent = b.text || t(b.label); if (b.keys && b.keys.length && !b.noKbd) { const k = document.createElement('kbd'); k.textContent = b.keys[0].replace('Key', '').replace('Digit', '').replace('Space', '␣').replace('Arrow', ''); el.appendChild(k); }
        const o = { id: b.id, keys: b.keys || [], fn: b.fn, el, off: !!b.off, hold: !!b.hold, down: false }; if (o.off) el.classList.add('off');
        el.addEventListener('pointerdown', e => { stop(e); o.down = true; this.fire(o); });
        const up = () => { o.down = false; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
        el.addEventListener('click', e => { stop(e); });
        $.acts.appendChild(el); this.btnList.push(o);
      }
    },
    btn(id) { return this.btnList.find(b => b.id === id) || null; },
    btnOff(id, off) { const b = this.btn(id); if (b) { b.off = !!off; b.el.classList.toggle('off', !!off); } },
    // is a hold-button held (its key or the finger on it)?
    held(id) { const b = this.btn(id); if (!b || b.off) return false; if (b.down) return true; for (const k of b.keys) if (Input.keys.has(k)) return true; return false; },
    fire(b) { if (!b || b.off || this.failing || !this.active || (this.H && this.H.paused)) return; if (!b.hold) this.sfx('click'); if (b.fn) { try { b.fn(); } catch (e) { console.error(e); } } },

    /* ---- a choice: big buttons, 1 / 2 / 3 or a tap; arrows move a focus that starts on NOTHING, Enter takes the focused one.
       No timer here, ever: the panel waits. */
    choice(o, cb) {
      const $ = this.$; if (!$) { return; }
      $.chK.textContent = o.kicker ? t(o.kicker) : t('c7_pick'); $.chQ.textContent = o.title ? t(o.title) : ''; $.chO.textContent = '';
      const st = { opts: [], byId: {}, focus: -1, cb };
      o.opts.forEach((op, i) => {
        const el = document.createElement('button'); el.type = 'button'; el.dataset.c = op.id;
        const n = document.createElement('i'); n.textContent = String(i + 1); el.appendChild(n); el.appendChild(document.createTextNode(t(op.label)));
        if (op.sub) { const em = document.createElement('em'); em.textContent = t(op.sub); el.appendChild(em); }
        const it = { id: op.id, el, i }; st.opts.push(it); st.byId[op.id] = it;
        const pk = e => { stop(e); this.choicePick(it); }; el.addEventListener('pointerdown', pk); el.addEventListener('click', pk);
        $.chO.appendChild(el);
      });
      this.chO = st; $.choice.classList.toggle('low', !!o.low); $.choice.classList.add('on');
    },
    choiceKeys(P) {
      const st = this.chO; if (!st) return;
      for (let i = 0; i < st.opts.length; i++) if (P.has('Digit' + (i + 1)) || P.has('Numpad' + (i + 1))) { P.delete('Digit' + (i + 1)); P.delete('Numpad' + (i + 1)); this.choicePick(st.opts[i]); return; }
      let mv = 0; for (const k of ['ArrowLeft', 'ArrowUp']) if (P.has(k)) { P.delete(k); mv = -1; } for (const k of ['ArrowRight', 'ArrowDown']) if (P.has(k)) { P.delete(k); mv = 1; }
      if (mv) { const n = st.opts.length; st.focus = st.focus < 0 ? (mv > 0 ? 0 : n - 1) : (st.focus + (document.dir === 'rtl' ? -mv : mv) + n) % n; st.opts.forEach((o, i) => o.el.classList.toggle('f', i === st.focus)); }
      if (P.has('Enter') || P.has('Space')) { P.delete('Enter'); P.delete('Space'); if (st.focus >= 0) this.choicePick(st.opts[st.focus]); }
    },
    choicePick(it) { const st = this.chO; if (!st || !it || this.failing) return; this.chO = null; if (this.$) this.$.choice.classList.remove('on'); this.sfx('ui'); try { st.cb(it.id); } catch (e) { console.error(e); } },
    choiceOff() { this.chO = null; if (this.$) this.$.choice.classList.remove('on'); },

    /* ---- chips: a label over a value and / or a meter */
    chip(id, label, text, color, k, warn) {
      const $ = this.$; if (!$) return; let c = this.chipEls[id];
      if (!c) { const el = document.createElement('div'); el.className = 'chip'; el.innerHTML = '<small></small><b></b><div class="m"><i></i></div>'; $.chips.appendChild(el); this._hudDirty = true; c = this.chipEls[id] = { el, s: el.querySelector('small'), b: el.querySelector('b'), m: el.querySelector('.m'), i: el.querySelector('.m i') }; }
      if (c.label !== label) { c.label = label; c.s.textContent = label; }
      const tx = text === null || text === undefined ? '' : String(text); if (c.text !== tx) { c.text = tx; c.b.textContent = tx; c.b.style.display = tx ? '' : 'none'; }
      if (k === undefined || k === null) c.m.style.display = 'none'; else { c.m.style.display = ''; c.i.style.transform = 'scaleX(' + clamp(k, 0, 1).toFixed(3) + ')'; }
      c.el.style.color = color || '#fff'; c.el.classList.toggle('warn', !!warn);
    },
    chipDel(id) { const c = this.chipEls && this.chipEls[id]; if (c) { c.el.remove(); delete this.chipEls[id]; this._hudDirty = true; } },
    chipClear() { if (this.chipEls) for (const id of Object.keys(this.chipEls)) this.chipDel(id); },

    /* ---- the timing bar: a marker sweeps; the green zone is where to press */
    barShow(z0, z1) { const $ = this.$; if (!$) return; $.tz.style.left = (z0 * 100) + '%'; $.tz.style.width = ((z1 - z0) * 100) + '%'; $.tbar.classList.add('on'); },
    barSet(k) { const $ = this.$; if ($) $.tk.style.left = (clamp(k, 0, 1) * 100) + '%'; },
    barHide() { const $ = this.$; if ($) $.tbar.classList.remove('on'); },

    /* ---- the phone (a drawn picture + a caption), the tap marker, the reticle, a floating label, black-and-white, the end card */
    phone(draw, caption) { const $ = this.$; if (!$) return; if (!draw) { $.phone.classList.remove('on'); return; } const c = $.phoneC.getContext('2d'); try { draw(c, 300, 188); } catch (e) { console.error(e); } $.phoneS.textContent = caption || ''; $.phone.classList.add('on'); },
    // stage pixels of a world point, or null when it is behind the camera
    toScreen(x, y, z) { const H = this.H, v = this._v || (this._v = new H.T.Vector3()); v.set(x, y, z).project(H.camera); if (v.z > 1 || v.z < -1) return null; return [(v.x * 0.5 + 0.5) * 1280, (-v.y * 0.5 + 0.5) * 720]; },
    ping(p) { const $ = this.$; if (!$) return; const el = $.ping; if (!p) { el.classList.remove('go'); return; } el.style.left = clamp(p[0], 40, 1240) + 'px'; el.style.top = clamp(p[1], 40, 680) + 'px'; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); },
    reticle(on, hot) { const $ = this.$; if (!$) return; $.ret.classList.toggle('on', !!on); $.ret.classList.toggle('hot', !!hot); },
    // floating labels over world points: label(i, [sx, sy] | null, text, color)
    label(i, p, text, color) { const $ = this.$; if (!$) return; const L = this.markEls || (this.markEls = [$.mark]); let el = L[i]; if (!el) { if (!p || !text) return; el = L[i] = $.mark.cloneNode(false); $.root.appendChild(el); } if (!p || !text) { el.style.display = 'none'; return; } el.style.display = 'block'; const lx = clamp(p[0], 60, 1220), tb = this.tipBox; let ly = clamp(p[1], 60, 690); if (tb) { const hw = 14 + text.length * 5; if (lx + hw > tb.x0 && lx - hw < tb.x1 && ly - 9 > tb.y0 - 4 && ly - 38 < tb.y1 + 4) ly = tb.y1 + 44; }   // the marker is drawn above its point: while the hint is up it goes under the hint, not over it
      el.style.left = lx + 'px'; el.style.top = ly + 'px'; el.style.color = color || '#fff'; if (el.textContent !== text) el.textContent = text; },
    labelsOff() { for (const el of this.markEls || []) if (el) el.style.display = 'none'; },
    bw(on) { try { const cv = this.H && (this.H.canvas || (this.H.renderer && this.H.renderer.domElement)); if (cv) cv.style.filter = on ? 'grayscale(1) contrast(1.18) brightness(1.05)' : ''; } catch (e) {} },
    fin(on) { if (this.$) this.$.fin.classList.toggle('on', !!on); },
    // black in, then black out (a cut between two set-ups)
    fadeIn(sec) { try { HHud.fade(1, 0); requestAnimationFrame(() => { try { HHud.fade(0, this.k(sec === undefined ? 0.8 : sec)); } catch (e) {} }); } catch (e) {} },
    cut(fn, sec) { const run = this.run; HHud.fade(1, this.k(sec || 0.4)); this.at(this.k((sec || 0.4) + 0.08), () => { if (run !== this.run) return; try { fn(); } catch (e) { console.error(e); } }); },
  });
})();
