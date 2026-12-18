// Each finger owns its direction. Releasing one must not cancel another.
export function bindPad(pad, move) {
  const held = new Map();
  const buttons = [...pad.querySelectorAll('[data-move]')];
  function update() {
    const active = new Set(held.values());
    for (const button of buttons) button.classList.toggle('held', active.has(button));
    const down = direction => Number(buttons.some(b => b.dataset.move === direction && active.has(b)));
    move({forward: down('forward') - down('back'), strafe: down('right') - down('left')});
  }
  function reset() {
    held.clear();
    update();
  }
  function release(event) {
    if (held.delete(event.pointerId)) update();
  }
  pad.addEventListener('pointerdown', event => {
    const button = event.target.closest('[data-move]');
    if (!button || event.button !== 0) return;
    event.preventDefault();
    if (button.isConnected && button.hasPointerCapture(event.pointerId) === false) {
      try { button.setPointerCapture(event.pointerId); }
      catch { /* Window listeners still handle releases without capture. */ }
    }
    held.set(event.pointerId, button);
    update();
  });
  window.addEventListener('pointermove', event => {
    if (!held.has(event.pointerId)) return;
    if (!event.buttons) return release(event);
    const button = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-move]');
    const next = buttons.includes(button) ? button : null;
    if (held.get(event.pointerId) !== next) {
      held.set(event.pointerId, next);
      update();
    }
  }, true);
  for (const name of ['pointerup','pointercancel','lostpointercapture'])
    window.addEventListener(name, release, true);
  for (const name of ['blur','pagehide']) window.addEventListener(name, reset);
  document.addEventListener('visibilitychange', reset);
  for (const name of ['touchend','touchcancel'])
    window.addEventListener(name, e => { if (!e.touches.length) reset(); }, true);
  for (const name of ['contextmenu','selectstart','dragstart'])
    pad.addEventListener(name, e => e.preventDefault());
  return reset;
}

export const touchGuide = {
  en:['Arrows · Walk','Drag · Look around','Tap “{reading}” to explore the selected date.'],
  es:['Flechas · Caminar','Arrastrá para mirar','Tocá «{reading}» para consultar la fecha seleccionada.'],
  pt:['Setas · Andar','Arraste para olhar','Toque em “{reading}” para consultar a data selecionada.'],
  fr:['Flèches · Marcher','Glissez pour regarder','Touchez « {reading} » pour consulter la date choisie.'],
  hi:['तीर से चलें','देखने के लिए खींचें','चुनी हुई तारीख के लिए “{reading}” पर टैप करें।'],
  zh:['方向键移动','拖动环顾四周','轻触“{reading}”查看所选日期。']
};
