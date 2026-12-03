export const CamcorderShader = {
  uniforms: {
    tDiffuse: {
      value: null,
    },
    uTime: {
      value: 0,
    },
    uResolution: {
      value: null,
    },
    uGrain: {
      value: 0.55,
    },
    uVignette: {
      value: 0.85,
    },
    uCA: {
      value: 0.0016,
    },
    uNV: {
      value: 0,
    },
    uNegative: {
      value: 0,
    },
    uWarp: {
      value: 0,
    },
    uFear: {
      value: 0,
    },
    uRed: {
      value: 0,
    },
    uFade: {
      value: 0,
    },
    uWhite: {
      value: 0,
    },
    uPast: {
      value: 0,
    },
    uLetterbox: {
      value: 0,
    },
    uGlitch: {
      value: 0,
    },
    uDawn: {
      value: 0,
    },
    uSaturation: {
      value: 0.86,
    },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime, uGrain, uVignette, uCA, uNV, uNegative, uWarp, uFear, uRed, uFade, uWhite, uPast, uLetterbox, uGlitch, uDawn, uSaturation;
    uniform vec2 uResolution;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    void main() {
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      float r = length(c * vec2(uResolution.x / uResolution.y, 1.0)) / 0.9;
      // time-shift warp: ripples + pinch
      if (uWarp > 0.001) {
        float w = sin(length(c) * 46.0 - uTime * 20.0) * 0.010 * uWarp;
        uv += normalize(c + 1e-5) * w;
        uv = 0.5 + (uv - 0.5) * (1.0 - 0.10 * uWarp * (1.0 - length(c)));
      }
      // tape glitch
      if (uGlitch > 0.001) {
        float line = floor(uv.y * 72.0);
        float g = step(1.0 - uGlitch * 0.35, hash(vec2(line, floor(uTime * 24.0))));
        uv.x += (hash(vec2(line, floor(uTime * 30.0))) - 0.5) * 0.09 * g * uGlitch;
      }
      float ca = (uCA + uFear * 0.0035 + uWarp * 0.012 + uGlitch * 0.006) * (0.35 + r);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + c * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - c * ca).b;

      // grade: slightly desaturated, teal shadows, warm highlights (trailer look)
      float l = luma(col);
      col = mix(vec3(l), col, uSaturation - uFear * 0.25);
      col += vec3(-0.012, 0.004, 0.018) * (1.0 - smoothstep(0.0, 0.45, l));
      col += vec3(0.015, 0.006, -0.01) * smoothstep(0.5, 1.0, l);
      col = mix(col, col * vec3(1.06, 0.97, 0.94) + vec3(0.02, 0.0, 0.01), uDawn * 0.6);

      // the past: frozen moment — warm sepia, lifted blacks, shimmer
      if (uPast > 0.001) {
        float pl = luma(col);
        vec3 sep = vec3(pl) * vec3(1.12, 0.98, 0.80) + vec3(0.025, 0.018, 0.01);
        float shimmer = 0.012 * sin(uv.y * 340.0 + uTime * 3.0);
        // fire keeps its colour in the frozen second: saturated warm pixels resist the sepia
        float chroma = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
        float warm = smoothstep(0.12, 0.5, chroma) * step(col.b, col.r) * step(col.g * 0.8, col.r);
        col = mix(col, mix(col, sep, 0.62 * (1.0 - 0.8 * warm)) + shimmer, uPast);
      }

      // night vision
      if (uNV > 0.001) {
        float nl = luma(col);
        nl = pow(nl, 0.8) * 1.5;
        vec3 nv = vec3(0.16, 1.0, 0.26) * nl;
        nv += (hash(vUv * uResolution + fract(uTime * 7.0) * 113.0) - 0.5) * 0.22;
        nv *= 0.92 + 0.08 * sin(vUv.y * uResolution.y * 1.2);
        col = mix(col, nv, uNV);
      }

      col = mix(col, vec3(luma(col)) * vec3(1.5, 0.16, 0.12), uRed);
      col = mix(col, 1.0 - col, uNegative);

      float gr = hash(vUv * uResolution + fract(uTime) * 917.0) - 0.5;
      col += gr * (uGrain * 0.085 + uFear * 0.05);

      float vig = smoothstep(1.05, 0.25, r * (1.0 + uFear * 0.35));
      col *= mix(1.0, vig, uVignette);

      col = mix(col, vec3(1.0, 0.98, 0.95), uWhite);
      col = mix(col, vec3(0.0), uFade);
      float lb = uLetterbox * 0.115;
      if (vUv.y < lb || vUv.y > 1.0 - lb) col = vec3(0.0);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`,
};
