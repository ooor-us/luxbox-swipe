export function mount(api) {
  const root = document.documentElement;
  const add = (cls) => { if (api && api.uiRoot && !api.uiRoot.querySelector('.' + cls)) { const d = document.createElement('div'); d.className = cls; api.uiRoot.prepend(d); } };
  add('sn-topscrim'); add('sn-namepool'); add('sn-values'); add('sn-scrim');   // panels paint under everything (first children of the UI root)
}
