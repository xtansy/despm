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
    const k = 0.3 * (1 - Math.exp(-Math.abs(st.vx) / 1200));
    lens.style.width = `${st.w}px`;
    lens.style.transform = `translate3d(${st.x}px,0,0) scale(${st.s * (1 + k)},${st.s * (1 - k * 0.7)})`;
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
    const kx = drag ? 900 : 300;
    const cx = drag ? 58 : 22;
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
    if (instant) jump();
    else go();
  };
  const mark = (cx: number) => {
    const i = nearest(cx);
    items().forEach((el, k) => el.classList.toggle('hot', pressed && k === i));
    return i;
  };
  const clear = () => items().forEach((el) => el.classList.remove('hot'));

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
      box.classList.add('pressed');
      idx = mark(e.clientX);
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
      const b = box.getBoundingClientRect();
      const list = items();
      const first = geom(list[0]).x;
      const last = geom(list[list.length - 1]).x;
      const x =
        e.clientX - b.left - box.clientLeft - lens.offsetLeft - st.tw / 2;
      st.tx = Math.min(Math.max(x, first - 6), last + 6);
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
      const i = items().findIndex((el) => el.contains(e.target as Node));
      if (i >= 0 && i !== committed) {
        committed = i;
        idx = i;
        aim(i);
        onSelect(i);
      }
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
