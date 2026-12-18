/* Local-time price history. All drawing coordinates are CSS pixels. */
(() => {
  'use strict';

  const clamp = (x, min, max) => Math.min(max, Math.max(min, x));

  // Work in cents. Leave breathing room around small moves and flat histories.
  function scale(points) {
    let low = 100, high = 0;
    for (const point of points) {
      low = Math.min(low, point.p * 100);
      high = Math.max(high, point.p * 100);
    }
    const pad = Math.max(0.5, (high - low) * 0.08);
    const min = Math.max(0, low - pad);
    const max = Math.min(100, high + pad);
    const step = [0.5, 1, 2, 5, 10, 20, 25].find(n => (max - min) <= n * 4);
    return { min: Math.floor(min / step) * step, max: Math.ceil(max / step) * step, step };
  }

  // Sample the closest actual sample time rather than interpolating prices.
  function nearest(points, time) {
    let left = 0, right = points.length - 1;
    while (left < right) {
      const mid = (left + right) >>> 1;
      if (points[mid].t < time) left = mid + 1;
      else right = mid;
    }
    return left && time - points[left - 1].t < points[left].t - time ? left - 1 : left;
  }

  function mount(container, input, { locale = 'en', color = '#55E1C0' } = {}) {
    const points = input.filter(point => point && Number.isFinite(point.t)
      && point.t > 0 && point.t <= 8.64e12 && Number.isFinite(point.p)
      && point.p >= 0 && point.p <= 1).sort((a, b) => a.t - b.t);
    if (!points.length) return () => {};

    const doc = container.ownerDocument;
    const win = doc.defaultView;
    const canvas = doc.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const last = points.length - 1;
    const start = points[0].t, duration = points[last].t - start;
    const axis = scale(points);
    const price = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
    const clock = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    const stamp = new Intl.DateTimeFormat(locale, {
      year: 'numeric', month: 'short', day: 'numeric', ...clock, second: '2-digit'
    });
    let dateTicks = duration < 180 ? { ...clock, second: '2-digit' } : clock;
    if (duration > 86400) dateTicks = { month: 'short', day: 'numeric' };
    if (duration > 31536000) dateTicks = { month: 'short', year: 'numeric' };
    const tick = new Intl.DateTimeFormat(locale, dateTicks);
    const value = i => price.format(points[i].p * 100) + '¢';
    const date = i => stamp.format(points[i].t * 1000);
    const attribute = (key, val) => canvas.setAttribute('aria-' + key, String(val));

    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y pinch-zoom;user-select:none;cursor:crosshair;outline-offset:2px';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'slider');
    const labels = {
      zh: '歷史價格，左右滑動查看各時段',
      de: 'Kursverlauf. Wische nach links oder rechts, um die Preise zu verschiedenen Zeiten zu prüfen.',
      es: 'Historial de precios. Desliza a la izquierda o a la derecha para consultar cada precio.',
      ja: '価格の推移。左右にスワイプして各時点の価格を確認できます'
    };
    attribute('label', labels[locale] || labels[locale.split('-')[0]] || 'Price history, use left or right to explore');
    attribute('valuemin', 0);
    attribute('valuemax', last);
    container.appendChild(canvas);

    let width, height, right, bottom, active = null, pointer = null;
    const left = 9;
    const top = 14;
    const x = point => duration ? left + (point.t - start) / duration * (right - left) : (left + right) / 2;
    const y = cents => bottom - (cents - axis.min) / (axis.max - axis.min) * (bottom - top);

    function line(x1, y1, x2, y2) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    function marker(index, selected) {
      const cx = x(points[index]), cy = y(points[index].p * 100);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    function draw() {
      const current = active ?? last;
      attribute('valuenow', current);
      attribute('valuetext', date(current) + ' · ' + value(current));
      ctx.clearRect(0, 0, width, height);
      if (right <= left || bottom <= top) return;
      ctx.font = '11px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      ctx.lineWidth = 1;
      ctx.fillStyle = '#A2B5CD';
      ctx.strokeStyle = '#344357';
      ctx.setLineDash([3, 4]);
      for (let cents = axis.min; cents <= axis.max; cents += axis.step) {
        line(left, y(cents), right, y(cents));
        ctx.fillText(cents + '¢', width - 3, y(cents));
      }

      ctx.textAlign = 'center';
      const maxTicks = duration > 86400 ? Math.min(5, 1 + Math.floor(duration / 86400)) : 5;
      const count = duration ? clamp(Math.floor((right - left) / 65), 2, maxTicks) : 1;
      let edge = -1;
      for (let i = 0; i < count; i++) {
        const fraction = count === 1 ? 0.5 : i / (count - 1);
        const label = tick.format((start + duration * fraction) * 1000);
        const half = ctx.measureText(label).width / 2;
        const cx = clamp(left + fraction * (right - left), half + 1, width - half - 1);
        if (cx - half > edge) {
          ctx.fillText(label, cx, height - 10);
          edge = cx + half + 5;
        }
      }

      ctx.setLineDash([]);
      ctx.beginPath();
      for (const point of points) ctx.lineTo(x(point), y(point.p * 100));
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.lineTo(x(points[last]), bottom);
      ctx.lineTo(x(points[0]), bottom);
      ctx.closePath();
      const area = ctx.createLinearGradient(0, top, 0, bottom);
      area.addColorStop(0, color);
      area.addColorStop(1, 'transparent');
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = area;
      ctx.fill();
      ctx.globalAlpha = 1;
      marker(last, false);

      if (active === null) return;
      const cx = x(points[active]), cy = y(points[active].p * 100);
      ctx.strokeStyle = '#9DB6CF';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      line(cx, top, cx, bottom);
      line(left, cy, right, cy);
      ctx.setLineDash([]);
      marker(active, true);

      // Put the readout opposite the selected point, away from the finger.
      const label = date(active) + '   ' + value(active);
      ctx.font = 'bold 12px sans-serif';
      const box = Math.min(width, ctx.measureText(label).width + 20);
      const bx = clamp(cx - box / 2, 0, width - box);
      const by = cy > (top + bottom) / 2 ? 1 : bottom - 28;
      ctx.fillStyle = '#E4EDF9';
      ctx.fillRect(bx, by, box, 28);
      ctx.fillStyle = '#09111F';
      ctx.fillText(label, bx + box / 2, by + 14, Math.max(1, box - 12));
    }

    function resize() {
      const ratio = win.devicePixelRatio || 1;
      width = container.clientWidth;
      height = container.clientHeight || 200;
      right = width - 42;
      bottom = height - 28;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    }

    function select(index) {
      if (active === index) return;
      active = index;
      draw();
    }
    function inspect(event) {
      if (pointer !== event.pointerId || right <= left) return;
      const fraction = (event.clientX - canvas.getBoundingClientRect().left - left) / (right - left);
      select(nearest(points, start + clamp(fraction, 0, 1) * duration));
    }
    function end(event) {
      if (pointer !== event.pointerId) return;
      pointer = null;
      select(null);
    }
    canvas.addEventListener('pointerdown', event => {
      if (pointer !== null || event.button !== 0) return;
      pointer = event.pointerId;
      canvas.setPointerCapture(pointer);
      inspect(event);
    });
    canvas.addEventListener('pointermove', inspect);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, end);
    canvas.addEventListener('keydown', event => {
      const index = active ?? last;
      switch (event.key) {
        case 'ArrowLeft': case 'ArrowDown': select(Math.max(0, index - 1)); break;
        case 'ArrowRight': case 'ArrowUp': select(Math.min(last, index + 1)); break;
        case 'Home': select(0); break;
        case 'End': select(last); break;
        case 'Escape': select(null); break;
        default: return;
      }
      event.preventDefault();
    });
    canvas.addEventListener('blur', () => select(null));

    const observer = win.ResizeObserver && new win.ResizeObserver(resize);
    if (observer) observer.observe(container);
    win.addEventListener('resize', resize);
    resize();
    return () => {
      if (observer) observer.disconnect();
      win.removeEventListener('resize', resize);
      canvas.remove();
    };
  }

  globalThis.TideChart = { mount };
})();
