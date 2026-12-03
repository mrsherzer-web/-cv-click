export class TouchControls {
  constructor(e) {
    this.game = e;
    let t = e.input.virtual;
    this.el = document.getElementById('touch');
    let n = document.getElementById('stick');
    let r = document.getElementById('stick-knob');
    let i = null;
    let a = 0;
    let o = 0;
    n.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        let s = e.changedTouches[0];
        i = s.identifier;
        let c = n.getBoundingClientRect();
        a = c.left + c.width / 2;
        o = c.top + c.height / 2;
        this.moveStick(s.clientX - a, s.clientY - o, r, t, 60);
      },
      {
        passive: false,
      },
    );
    n.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (let n of e.changedTouches) {
          if (n.identifier === i) {
            this.moveStick(n.clientX - a, n.clientY - o, r, t, 60);
          }
        }
      },
      {
        passive: false,
      },
    );
    let s = (e) => {
      for (let n of e.changedTouches) {
        if (n.identifier === i) {
          i = null;
          t.mx = t.my = 0;
          r.style.transform = '';
        }
      }
    };
    n.addEventListener('touchend', s);
    n.addEventListener('touchcancel', s);
    let c = document.getElementById('look-zone');
    let l = new Map();
    c.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        for (let t of e.changedTouches) {
          l.set(t.identifier, [t.clientX, t.clientY, performance.now()]);
        }
      },
      {
        passive: false,
      },
    );
    c.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        for (let n of e.changedTouches) {
          let e = l.get(n.identifier);
          if (e) {
            t.ldx += (n.clientX - e[0]) * 1.4;
            t.ldy += (n.clientY - e[1]) * 1.4;
            l.set(n.identifier, [n.clientX, n.clientY, e[2]]);
          }
        }
      },
      {
        passive: false,
      },
    );
    let u = (e) => {
      for (let n of e.changedTouches) {
        let e = l.get(n.identifier);
        l.delete(n.identifier);
        if (e && performance.now() - e[2] < 220) {
          t.pressed.add('next');
        }
      }
    };
    c.addEventListener('touchend', u);
    c.addEventListener('touchcancel', u);
    document.querySelectorAll('#touch .tb').forEach((e) => {
      let n = e.dataset.b;
      let r = e.classList.contains('hold');
      e.addEventListener(
        'touchstart',
        (i) => {
          i.preventDefault();
          if (r) {
            t.held.add(n);
            e.classList.add('on');
          } else {
            t.pressed.add(n);
            if (n === 'interact') {
              t.pressed.add('next');
            }
          }
        },
        {
          passive: false,
        },
      );
      e.addEventListener(
        'touchend',
        (i) => {
          i.preventDefault();
          if (r) {
            t.held.delete(n);
            e.classList.remove('on');
          }
        },
        {
          passive: false,
        },
      );
    });
    let d = document.getElementById('rotate');
    let f = () => d.classList.toggle('hidden', !this.visible || !(innerHeight > innerWidth * 1.1));
    window.addEventListener('resize', f);
    d.addEventListener('click', () => d.classList.add('hidden'));
    this.check = f;
  }
  moveStick(e, t, n, r, i) {
    let a = Math.hypot(e, t);
    let o = a > i ? i / a : 1;
    e *= o;
    t *= o;
    n.style.transform = `translate(${e}px, ${t}px)`;
    r.mx = e / i;
    r.my = -t / i;
  }
  show(e) {
    this.visible = e;
    this.el.classList.toggle('hidden', !e);
    this.check();
  }
}
