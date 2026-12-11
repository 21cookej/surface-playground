// Pairs a slider with each exact-number field. Typing still works beyond the slider.
const spans = { x: 12, y: 12, z: 12, w: 12, angleXY: 180, angleXZ: 180, angle: 180, angleYZ: 180, angleYW: 180, angleZW: 180 };
const ids = [...Object.keys(spans), 'radius', 'major', 'blend', 'stretch', 'space-radius', 'space-separation', 'space-blend', 'space-tube', 'space-ring'];
const pairs = ids.map(id => {
  const number = document.getElementById(id);
  const slider = Object.assign(document.createElement('input'), { type: 'range', step: 'any' });
  slider.style.width = '100%';
  slider.setAttribute('aria-label', `${number.parentElement.textContent.trim()} slider`);
  number.after(slider);
  slider.oninput = () => {
    number.value = (+slider.value).toFixed(2);
    number.dispatchEvent(new Event('change'));
  };
  return [id, number, slider];
});
function sync() {
  for (const [id, number, slider] of pairs) {
    const value = +number.value;
    const span = Math.max(spans[id] ?? 0, Math.abs(value));
    slider.min = spans[id] ? Math.max(-span, +(number.min || -span)) : number.min;
    slider.max = spans[id] ? Math.min(span, +(number.max || span)) : number.max;
    slider.disabled = number.disabled;
    if (document.activeElement !== slider) slider.value = value;
  }
}
sync();
setInterval(sync, 200);
