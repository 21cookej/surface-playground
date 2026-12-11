// Edit the value, minimum and maximum of every numeric control on the page.
const button = document.getElementById('settings');
const dialog = document.createElement('dialog');
dialog.className = 'limits';
document.body.append(dialog);
button.onclick = () => {
  const inputs = [...document.querySelectorAll('input[id]')].filter(i => (i.type === 'number' || i.type === 'range') && !dialog.contains(i));
  dialog.innerHTML = '<h2>Settings</h2><div class="row"><b>Setting</b><b>Value</b><b>Min</b><b>Max</b></div>';
  const rows = inputs.map(input => {
    const row = document.createElement('div');
    row.className = 'row';
    const name = input.closest('label')?.firstChild?.textContent.trim() || input.id;
    row.append(Object.assign(document.createElement('span'), { textContent: name }));
    const fields = [input.value, input.min, input.max].map((value, i) => {
      const f = Object.assign(document.createElement('input'), { type: 'number', step: 'any', value });
      f.setAttribute('aria-label', `${name} ${['value', 'minimum', 'maximum'][i]}`);
      row.append(f);
      return f;
    });
    dialog.append(row);
    return [input, fields];
  });
  const apply = Object.assign(document.createElement('button'), { textContent: 'Apply' });
  const close = Object.assign(document.createElement('button'), { textContent: 'Close' });
  close.onclick = () => dialog.close();
  apply.onclick = () => {
    for (const [input, [value, min, max]] of rows) {
      if (min.value !== '' && max.value !== '' && +min.value > +max.value) continue;
      const changed = value.value !== input.value;
      input.min = min.value;
      input.max = max.value;
      let v = value.value === '' ? +input.value : +value.value;
      if (min.value !== '') v = Math.max(+min.value, v);
      if (max.value !== '') v = Math.min(+max.value, v);
      if (changed || v !== +input.value) {
        input.value = v;
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new Event('change'));
      }
    }
    dialog.close();
  };
  dialog.append(apply, close);
  dialog.showModal();
};
