const reader = document.querySelector('.reader');
const sheets = document.querySelectorAll('.sheets img');
const inspect = document.querySelector('.inspect');
const turn = document.querySelector('.turn');
const sound = document.querySelector('.sound');
const audio = document.querySelector('audio');
const statusLine = document.querySelector('[role="status"]');

let current = 0;
let closeUp = false;
let startTouch;
let drag;
let dragged = false;

function showSpread(index) {
  if (index === current || !sheets[index] || closeUp) return;
  current = index;
  sheets.forEach((sheet, i) => { sheet.hidden = i !== current; });
  turn.classList.toggle('previous', current === 1);
  turn.setAttribute('aria-label', current ? 'Back to For Mariah' : 'Turn to First flight');
  document.querySelector('#forward').toggleAttribute('hidden', current === 1);
  document.querySelector('#back').toggleAttribute('hidden', current === 0);
  statusLine.textContent = sheets[current].alt;
}

// Center the chosen detail in the enlarged view. Native scrolling handles panning.
function setCloseUp(enlarged, point) {
  const bounds = inspect.getBoundingClientRect();
  const x = point ? (point.clientX - bounds.left) / bounds.width : 0.5;
  const y = point ? (point.clientY - bounds.top) / bounds.height : 0.5;
  closeUp = enlarged;
  reader.classList.toggle('closer', enlarged);
  inspect.setAttribute('aria-pressed', String(enlarged));
  inspect.setAttribute('aria-label', enlarged ? 'Show the whole book' : 'Look closer at the drawing');
  turn.hidden = enlarged;
  if (enlarged) {
    reader.scrollTo(reader.scrollWidth * x - reader.clientWidth / 2,
                    reader.scrollHeight * y - reader.clientHeight / 2);
  } else {
    reader.scrollTo(0, 0);
  }
}

turn.addEventListener('click', () => showSpread(1 - current));
inspect.addEventListener('click', event => {
  if (!dragged || event.detail === 0) setCloseUp(!closeUp, event.detail ? event : null);
});

// On a desktop a mouse drag pans the close-up. Touchscreens use native scrolling.
inspect.addEventListener('pointerdown', event => {
  dragged = false;
  if (!closeUp || event.pointerType !== 'mouse' || event.button !== 0) return;
  drag = { x: event.clientX, y: event.clientY, left: reader.scrollLeft, top: reader.scrollTop };
  inspect.setPointerCapture(event.pointerId);
});
inspect.addEventListener('pointermove', event => {
  if (!drag) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!dragged && Math.hypot(dx, dy) < 5) return;
  dragged = true;
  inspect.classList.add('dragging');
  reader.scrollTo(drag.left - dx, drag.top - dy);
});
inspect.addEventListener('lostpointercapture', () => {
  inspect.classList.remove('dragging');
  drag = null;
});
inspect.addEventListener('touchstart', event => {
  startTouch = !closeUp && event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
inspect.addEventListener('touchend', event => {
  if (!startTouch) return;
  const dx = event.changedTouches[0].clientX - startTouch.clientX;
  const dy = event.changedTouches[0].clientY - startTouch.clientY;
  startTouch = null;
  if (Math.abs(dx) > Math.max(36, 1.4 * Math.abs(dy))) {
    if (event.cancelable) event.preventDefault();
    showSpread(dx < 0 ? 1 : 0);
  }
});
document.addEventListener('keydown', event => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (closeUp) {
    if (event.key === 'Escape') setCloseUp(false);
    return;
  }
  if (event.key === 'ArrowLeft') showSpread(0);
  if (event.key === 'ArrowRight') showSpread(1);
});

sound.addEventListener('click', async () => {
  if (!audio.paused) {
    audio.pause();
    return;
  }
  try {
    await audio.play();
  } catch (error) {
    if (error.name !== 'AbortError') {
      statusLine.textContent = 'Could not play the music. Tap the notes to try again.';
    }
  }
});
function showAudioState() {
  sound.setAttribute('aria-pressed', String(!audio.paused));
  sound.setAttribute('aria-label', audio.paused ? 'Play music' : 'Pause music');
}
audio.addEventListener('playing', showAudioState);
audio.addEventListener('pause', showAudioState);
for (const button of [turn, sound, inspect]) button.hidden = false;
