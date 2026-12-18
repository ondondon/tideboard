'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../app/src/main/assets/chart.js');

// Simulate only the Canvas/DOM methods used by the renderer, without a browser.
function fixture(width = 300) {
  const win = Object.assign(new EventTarget(), { devicePixelRatio: 3 });
  const canvas = new EventTarget();
  const attrs = {};
  let labels = [];
  const operations = ['beginPath', 'closePath', 'stroke', 'fill', 'setLineDash'];
  const ctx = {
    ...Object.fromEntries(operations.map(name => [name, () => {}])),
    clearRect() { labels = []; },
    fillText(text, x, y) { labels.push({ text, x, y }); },
    measureText: text => ({ width: text.length * 7 }),
    createLinearGradient: () => ({ addColorStop() {} })
  };
  for (const name of ['arc', 'moveTo', 'lineTo', 'fillRect', 'setTransform']) {
    ctx[name] = (...coords) => assert.ok(coords.every(Number.isFinite), name);
  }
  const container = {
    clientWidth: width,
    clientHeight: 200,
    ownerDocument: { defaultView: win, createElement: () => canvas },
    appendChild(element) { this.child = element; }
  };
  Object.assign(canvas, {
    style: {},
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 12 }),
    setAttribute(key, val) { attrs[key] = val; },
    setPointerCapture(id) { this.captured = id; },
    remove() { delete container.child; }
  });
  function emit(type, data = {}) {
    canvas.dispatchEvent(Object.assign(new Event(type), data));
  }
  return { win, canvas, attrs, container, emit, labels: () => labels };
}

const history = [{ t: 1700000000, p: 0 }, { t: 1700000900, p: 0.0345 }, { t: 1700001000, p: 1 }];

test('high-DPI canvas adapts to narrow containers and cleans up', () => {
  const { win, container, canvas, attrs, labels } = fixture();
  const destroy = TideChart.mount(container, history, { locale: 'zh-HK' });
  assert.equal(canvas.width, 900);
  assert.equal(canvas.height, 600);
  assert.equal(attrs.role, 'slider');
  assert.match(attrs['aria-label'], /價格/);
  assert.ok(labels().some(item => item.text === '100¢'));
  assert.ok(labels().some(item => item.text === '0¢'));
  container.clientWidth = 180;
  win.dispatchEvent(new Event('resize'));
  assert.equal(canvas.width, 540);
  const timeLabels = labels().filter(item => item.y === 190);
  assert.ok(timeLabels.length >= 2);
  for (const item of timeLabels) {
    assert.ok(item.x >= item.text.length * 3.5);
    assert.ok(item.x + item.text.length * 3.5 <= 180);
  }
  destroy();
  assert.equal(container.child, undefined);
  container.clientWidth = 440;
  win.dispatchEvent(new Event('resize'));
  assert.equal(canvas.width, 540);
});

test('pointer uses nearest timestamp, clamps to endpoints and ignores other fingers', () => {
  const { container, canvas, emit, attrs, labels } = fixture();
  const destroy = TideChart.mount(container, history, { color: '#FF908D' });
  const pointer = (type, clientX, pointerId = 3) => emit(type, { pointerId, clientX, button: 0 });
  pointer('pointerdown', 100); // The second sample is 90% of the way across.
  assert.equal(canvas.captured, 3);
  assert.equal(attrs['aria-valuenow'], '0');
  pointer('pointermove', 245);
  assert.equal(attrs['aria-valuenow'], '1');
  assert.match(attrs['aria-valuetext'], /3\.45¢/);
  assert.ok(labels().some(item => item.text.endsWith('3.45¢')));
  pointer('pointermove', 300, 4);
  assert.equal(attrs['aria-valuenow'], '1');
  pointer('pointermove', 400);
  assert.equal(attrs['aria-valuenow'], '2');
  pointer('pointermove', -20);
  assert.equal(attrs['aria-valuenow'], '0');
  pointer('pointercancel', -20);
  assert.equal(attrs['aria-valuenow'], '2');
  destroy();
});

test('keyboard explores chronological samples, excludes invalid data and reports exact value', () => {
  const { container, attrs, emit } = fixture();
  const destroy = TideChart.mount(container, [null, ...history.slice().reverse(), { t: 10, p: null }, { t: 2, p: 1.1 }]);
  assert.equal(attrs['aria-valuemax'], '2');
  for (const [key, expected] of [['ArrowLeft', 1], ['Home', 0], ['ArrowRight', 1], ['End', 2], ['ArrowDown', 1], ['Escape', 2]]) {
    emit('keydown', { key });
    assert.equal(attrs['aria-valuenow'], String(expected));
  }
  assert.match(attrs['aria-valuetext'], /100¢/);
  destroy();
});

test('single point, flat series, and no valid samples', () => {
  const { container, attrs, labels } = fixture();
  for (const data of [[history[0]], [history[1], history[1]], [history[2]]]) {
    const destroy = TideChart.mount(container, data);
    assert.ok(labels().length >= 3);
    assert.equal(attrs['aria-valuemax'], String(data.length - 1));
    destroy();
  }
  TideChart.mount(container, [])();
  assert.equal(container.child, undefined);
});
