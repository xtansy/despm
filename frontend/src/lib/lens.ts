export interface LensController {
  destroy: () => void;
  setIndex: (index: number, instant?: boolean) => void;
}

interface LensOptions {
  initial: number;
  onSelect: (index: number) => void;
  press: number;
}

interface Spring {
  last: number;
  raf: number;
  s: number;
  ts: number;
  tw: number;
  tx: number;
  vs: number;
  vw: number;
  vx: number;
  w: number;
  x: number;
}

const LEAD = 58 / 900;
const EDGE = 6;

export const createLens = (
  box: HTMLElement,
  { initial, onSelect, press }: LensOptions,
): LensController => {
  const lens = box.querySelector<HTMLElement>('.lens');
  if (!lens) return { destroy: () => undefined, setIndex: () => undefined };

  const abort = new AbortController();
  const { signal } = abort;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st: Spring = {
    last: 0,
    raf: 0,
    s: 1,
    ts: 1,
    tw: 0,
    tx: 0,
    vs: 0,
    vw: 0,
    vx: 0,
    w: 0,
    x: 0,
  };
  let idx = initial;
  let committed = initial;
  let pressed = false;
  let drag = false;
  let startX = 0;
  let px = 0;
  let pvx = 0;
  let lastX = 0;
  let lastMove = 0;
  let lo = 0;
  let hi = 0;
  let kxv = 300;
  let cxv = 22;

  const items = () => [...box.querySelectorAll<HTMLElement>('[data-item]')];
  const geom = (el: HTMLElement) => ({
    w: el.offsetWidth,
    x: el.offsetLeft - lens.offsetLeft,
  });
  const signature = () =>
    items()
      .map((el) => `${el.offsetLeft}:${el.offsetWidth}`)
      .join('|');
  let seen = '';
  let seenCount = -1;

  const bounds = () => {
    const list = items();
    if (!list.length) return;
    lo = geom(list[0]).x - EDGE;
    hi = geom(list[list.length - 1]).x + EDGE;
  };
  const clampX = (x: number) => Math.min(Math.max(x, lo), hi);
  const tune = (d: number) => {
    kxv = 520 - Math.min(Math.abs(d), 600) * 0.3666;
    cxv = 2 * Math.sqrt(kxv) * 0.63;
  };

  const nearest = (cx: number) => {
    let best = idx;
    let bd = Infinity;
    items().forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const d = Math.abs(r.left + r.width / 2 - cx);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };

  const draw = () => {
    const k =
      0.3 * (1 - Math.exp(-Math.abs(st.vx) / 1200)) +
      0.12 * Math.min(1, Math.abs(st.tx - st.x) / 420);
    const half = box.clientWidth / 2 || 1;
    const drift = (st.x + lens.offsetLeft + st.w / 2 - half) / half;
    const lean = Math.max(-1, Math.min(1, st.vx / 1400));
    lens.style.width = `${st.w}px`;
    lens.style.transform = `perspective(40rem) translate3d(${st.x}px,0,0) rotateY(${(lean * 4).toFixed(2)}deg) scale(${st.s * (1 + k)},${st.s * (1 - k * 0.7)})`;
    lens.style.setProperty('--lx', Math.max(-1, Math.min(1, drift)).toFixed(3));
    box.style.setProperty('--mx', lean.toFixed(3));
  };
  const place = () => {
    Object.assign(st, { vw: 0, vx: 0, w: st.tw, x: st.tx });
    draw();
  };
  const jump = () => {
    place();
    Object.assign(st, { s: st.ts, vs: 0 });
    draw();
  };
  const step = (now: number) => {
    const dt = Math.min((now - st.last) / 1000, 1 / 30) || 1 / 60;
    st.last = now;
    if (drag) {
      pvx *= Math.exp(-dt / 0.06);
      const lead = Math.max(-30, Math.min(30, pvx * LEAD));
      st.tx = clampX(px - st.tw / 2 + lead);
    }
    const kx = drag ? 900 : kxv;
    const cx = drag ? 58 : cxv;
    st.vx += (-kx * (st.x - st.tx) - cx * st.vx) * dt;
    st.x += st.vx * dt;
    st.vw += (-420 * (st.w - st.tw) - 26 * st.vw) * dt;
    st.w += st.vw * dt;
    st.vs += (-520 * (st.s - st.ts) - 30 * st.vs) * dt;
    st.s += st.vs * dt;
    const settled =
      Math.abs(st.x - st.tx) < 0.05 &&
      Math.abs(st.vx) < 0.5 &&
      Math.abs(st.w - st.tw) < 0.05 &&
      Math.abs(st.vw) < 0.5 &&
      Math.abs(st.s - st.ts) < 0.001 &&
      Math.abs(st.vs) < 0.01;
    if (settled) {
      jump();
      st.raf = 0;
    } else {
      draw();
      st.raf = requestAnimationFrame(step);
    }
  };
  const go = () => {
    if (reduce) {
      jump();
      return;
    }
    if (!st.raf) {
      st.last = performance.now();
      st.raf = requestAnimationFrame(step);
    }
  };
  const aim = (i: number, instant?: boolean) => {
    const el = items()[i];
    if (!el || !el.offsetWidth) return;
    const g = geom(el);
    st.tx = g.x;
    st.tw = g.w;
    tune(g.x - st.x);
    bounds();
    if (instant) jump();
    else go();
  };
  const mark = (cx: number) => {
    const i = nearest(cx);
    items().forEach((el, k) => el.classList.toggle('hot', pressed && k === i));
    return i;
  };
  const clear = () => items().forEach((el) => el.classList.remove('hot'));
  const select = (i: number) => {
    if (i < 0 || i === committed) return;
    committed = i;
    idx = i;
    aim(i);
    onSelect(i);
  };

  box.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return;
      try {
        box.setPointerCapture(e.pointerId);
      } catch {
        /* синтетические события без активного указателя */
      }
      pressed = true;
      drag = false;
      startX = e.clientX;
      lastX = e.clientX;
      lastMove = performance.now();
      pvx = 0;
      box.classList.add('pressed');
      idx = mark(e.clientX);
      px =
        e.clientX -
        box.getBoundingClientRect().left -
        box.clientLeft -
        lens.offsetLeft;
      aim(idx);
      st.ts = press;
      go();
    },
    { signal },
  );
  box.addEventListener(
    'pointermove',
    (e) => {
      if (!pressed) return;
      if (!drag && Math.abs(e.clientX - startX) < 4) return;
      drag = true;
      const now = performance.now();
      const dt = Math.max(now - lastMove, 1) / 1000;
      pvx += ((e.clientX - lastX) / dt - pvx) * 0.5;
      lastMove = now;
      lastX = e.clientX;
      px =
        e.clientX -
        box.getBoundingClientRect().left -
        box.clientLeft -
        lens.offsetLeft;
      st.tx = clampX(px - st.tw / 2 + Math.max(-30, Math.min(30, pvx * LEAD)));
      mark(e.clientX);
      go();
    },
    { signal },
  );
  const end = (e: PointerEvent) => {
    if (!pressed) return;
    const i = nearest(e.clientX);
    pressed = false;
    drag = false;
    st.ts = 1;
    box.classList.remove('pressed');
    clear();
    idx = i;
    aim(i);
    go();
    if (i !== committed) {
      committed = i;
      onSelect(i);
    }
  };
  box.addEventListener('pointerup', end, { signal });
  box.addEventListener('pointercancel', end, { signal });
  box.addEventListener(
    'click',
    (e) => {
      if (e.detail !== 0) return;
      select(items().findIndex((el) => el.contains(e.target as Node)));
    },
    { signal },
  );
  box.addEventListener(
    'keydown',
    (e) => {
      const list = items();
      const at = list.indexOf(document.activeElement as HTMLElement);
      if (at < 0) return;
      const last = list.length - 1;
      let next = -1;
      if (e.key === 'ArrowRight') next = Math.min(at + 1, last);
      else if (e.key === 'ArrowLeft') next = Math.max(at - 1, 0);
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = last;
      if (next < 0) return;
      e.preventDefault();
      if (next === at) return;
      list[next].focus();
      select(next);
    },
    { signal },
  );

  const observer = new ResizeObserver(() => {
    const next = signature();
    const count = items().length;
    if (next === seen && count === seenCount) return;
    const structural = count !== seenCount;
    seen = next;
    seenCount = count;
    aim(idx, !structural);
  });
  observer.observe(box);
  window.addEventListener('resize', () => aim(idx, true), { signal });

  seen = signature();
  seenCount = items().length;
  aim(initial, true);

  return {
    destroy: () => {
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(st.raf);
    },
    setIndex: (index, instant) => {
      idx = index;
      committed = index;
      aim(index, instant);
    },
  };
};
