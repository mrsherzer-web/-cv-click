import * as THREE from 'three';
const faceUrls = import.meta.glob('../assets/cast/face_*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
});
const portraitUrls = import.meta.glob('../assets/cast/portrait_*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
});
const polUrls = import.meta.glob('../assets/cast/pol_*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
});
const pick = (e, t) => {
  for (let [n, r] of Object.entries(e)) {
    if (n.endsWith('/' + t)) {
      return r;
    }
  }
  return null;
};
export const CAST = {
  yiftach: {
    id: 'yiftach',
    name: 'יפתח צימט',
    short: 'יפתח',
    role: 'האחד והיחיד',
    bio: 'הכוכב. הבית שלו, המסיבה שלו, הנר שהוא הדליק. על היד: ONE & ONLY GIRL — ואף אחד לא מעז לשאול.',
    skin: '#c99d7a',
    hair: '#120c0c',
    hairStyle: 'straight',
    glasses: false,
    beard: 'light',
    shirt: '#141416',
    shirtPrint: 'pocket',
    pants: '#2b2b30',
    shoes: '#f2f2f2',
    socks: '#ffffff',
    height: 1.79,
    tattoo: true,
  },
  gal: {
    id: 'gal',
    name: 'גל שמש',
    short: 'גל',
    role: 'המספר',
    bio: 'זה שמספר את מה שקרה בבית של יפתח. רב איתו, טרק את הדלת — וחזר. שמש — כי מישהו צריך להביא את האור.',
    skin: '#b78277',
    hair: '#1f2029',
    hairStyle: 'curly',
    glasses: true,
    beard: 'full',
    shirt: '#262a45',
    hood: '#b8923c',
    pants: '#1c1c20',
    shoes: '#e9e9e9',
    socks: '#ffffff',
    height: 1.8,
  },
  omer: {
    id: 'omer',
    name: 'עומר שטרית',
    short: 'עומר',
    role: 'הספר עם הווספה',
    bio: 'מצלם הכול. מספר את כל השכונה בחצר של יפתח, נוסע על וספה חלודה, ונרדם באוטובוסים עם גרבי הלו־קיטי.',
    skin: '#ca8867',
    hair: '#4a1f14',
    hairStyle: 'curly',
    glasses: true,
    beard: 'full',
    shirt: '#121214',
    shirtPrint: 'fume',
    pants: '#3a4a66',
    shorts: true,
    shoes: '#111111',
    socks: 'kitty',
    height: 1.77,
  },
  yoav: {
    id: 'yoav',
    name: 'יואב ברסי',
    short: 'יואב',
    role: 'הברמן',
    bio: 'אחראי על הבר, על הכוסות ועל כולם. באותו לילה גם על לרדוף אחרי דולב בכל קציר.',
    skin: '#b58576',
    hair: '#07070a',
    hairStyle: 'curly',
    glasses: true,
    beard: 'full',
    shirt: '#f1f1ef',
    buttoned: true,
    pants: '#202630',
    shoes: '#2a2a2a',
    socks: '#ffffff',
    height: 1.78,
  },
  dolev: {
    id: 'dolev',
    name: 'דולב דורון',
    short: 'דולב',
    role: 'הבורח',
    bio: 'גופייה שחורה, שרשרת עם מגן דוד ושעון שחור. אחרי הפיצוץ הוא מצא משהו — ומאז הוא לא מפסיק לרוץ.',
    skin: '#a67d6a',
    hair: '#231c1d',
    hairStyle: 'curlyFade',
    glasses: false,
    beard: 'mustache',
    shirt: '#111113',
    tank: true,
    pants: '#141a2e',
    shorts: true,
    shoes: '#f2f2f2',
    socks: '#ffffff',
    height: 1.76,
    chain: true,
  },
};
export const ORDER = ['yiftach', 'gal', 'omer', 'yoav', 'dolev'];
function loadTexture(e) {
  return new Promise((t) => {
    if (!e) {
      return t(null);
    }
    new THREE.TextureLoader().load(
      e,
      (e) => {
        e.colorSpace = THREE.SRGBColorSpace;
        e.anisotropy = 4;
        t(e);
      },
      undefined,
      () => t(null),
    );
  });
}
// Drawn stand-in face for a cast member whose photo is missing.
export function drawFace(e) {
  let t = document.createElement('canvas');
  t.width = t.height = 256;
  let n = t.getContext('2d');
  n.fillStyle = e.skin;
  n.fillRect(0, 0, 256, 256);
  n.fillStyle = 'rgba(0,0,0,0.12)';
  n.beginPath();
  n.ellipse(128, 150, 92, 110, 0, 0, Math.PI * 2);
  n.fill();
  n.fillStyle = e.skin;
  n.beginPath();
  n.ellipse(128, 140, 86, 104, 0, 0, Math.PI * 2);
  n.fill();
  n.fillStyle = e.hair;
  n.beginPath();
  n.ellipse(128, 34, 100, 46, 0, 0, Math.PI * 2);
  n.fill();
  n.fillStyle = '#2a1a14';
  n.fillRect(70, 96, 40, 8);
  n.fillRect(146, 96, 40, 8);
  n.fillStyle = '#fff';
  n.beginPath();
  n.ellipse(90, 122, 14, 8, 0, 0, Math.PI * 2);
  n.ellipse(166, 122, 14, 8, 0, 0, Math.PI * 2);
  n.fill();
  n.fillStyle = '#2b1a10';
  n.beginPath();
  n.arc(92, 122, 6, 0, Math.PI * 2);
  n.arc(164, 122, 6, 0, Math.PI * 2);
  n.fill();
  if (e.glasses) {
    n.strokeStyle = '#c9c9c9';
    n.lineWidth = 3;
    n.beginPath();
    n.ellipse(90, 122, 26, 20, 0, 0, Math.PI * 2);
    n.stroke();
    n.beginPath();
    n.ellipse(166, 122, 26, 20, 0, 0, Math.PI * 2);
    n.stroke();
    n.beginPath();
    n.moveTo(116, 120);
    n.lineTo(140, 120);
    n.stroke();
  }
  n.strokeStyle = 'rgba(80,40,30,0.6)';
  n.lineWidth = 3;
  n.beginPath();
  n.moveTo(128, 128);
  n.lineTo(120, 168);
  n.lineTo(134, 170);
  n.stroke();
  if (e.beard === 'full') {
    n.fillStyle = e.hair;
    n.globalAlpha = 0.85;
    n.beginPath();
    n.ellipse(128, 205, 70, 50, 0, 0, Math.PI);
    n.fill();
    n.fillRect(58, 160, 20, 50);
    n.fillRect(178, 160, 20, 50);
    n.globalAlpha = 1;
  }
  if (e.beard === 'mustache' || e.beard === 'full' || e.beard === 'light') {
    n.fillStyle = e.hair;
    n.fillRect(104, 180, 48, e.beard === 'light' ? 4 : 8);
  }
  n.fillStyle = '#7a3a33';
  n.fillRect(110, 196, 36, 6);
  let r = new THREE.CanvasTexture(t);
  r.colorSpace = THREE.SRGBColorSpace;
  return {
    tex: r,
    url: t.toDataURL('image/jpeg', 0.85),
  };
}
export async function loadCast() {
  let e = {
    hasPhotos: false,
    faces: {},
    portraits: {},
    polaroids: [],
    polaroidUrls: [],
  };
  for (let t of ORDER) {
    let n = CAST[t];
    let r = pick(faceUrls, `face_${t}.jpg`);
    let i = pick(portraitUrls, `portrait_${t}.jpg`);
    let a = await loadTexture(r);
    if (a) {
      e.faces[t] = a;
      e.hasPhotos = true;
    } else {
      e.faces[t] = drawFace(n).tex;
    }
    e.portraits[t] = i || drawFace(n).url;
  }
  for (let t of [
    'pol_gal_subway.jpg',
    'pol_omer_vespa.jpg',
    'pol_yoav_bar.jpg',
    'pol_dolev.jpg',
    'pol_yiftach_crepe.jpg',
    'pol_omer_bus.jpg',
    'pol_yiftach_corridor.jpg',
  ]) {
    let n = pick(polUrls, t);
    if (!n) {
      continue;
    }
    let r = await loadTexture(n);
    if (r) {
      e.polaroids.push(r);
      e.polaroidUrls.push({
        url: n,
        name: t,
      });
    }
  }
  if (!e.polaroids.length) {
    for (let t of ORDER) {
      e.polaroids.push(e.faces[t]);
      e.polaroidUrls.push({
        url: e.portraits[t],
        name: t,
      });
    }
  }
  return e;
}
