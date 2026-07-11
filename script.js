// ============================================================
// CONFIG
// ============================================================
const TARGET_COUNT = 5; // targetIndex 0..4

// ============================================================
// ELEMENTS
// ============================================================
const sceneEl         = document.querySelector('a-scene');
const startOverlay    = document.getElementById('start-overlay');
const scanningOverlay = document.getElementById('scanning-overlay');
const errorOverlay    = document.getElementById('error-overlay');
const errorMsg        = document.getElementById('error-msg');
const startBtn        = document.getElementById('start-btn');
const retryBtn        = document.getElementById('retry-btn');
const muteBtn         = document.getElementById('mute-btn');

const audioEls = [];
for (let i = 0; i < TARGET_COUNT; i++) {
  audioEls.push(document.getElementById('audio' + i));
}

// ============================================================
// STATE
// ============================================================
const activeTargets = new Set(); // targetIndexes currently visible
let muted = false;
let arStarted = false;

// ============================================================
// OVERLAY HELPERS
// ============================================================
const show = el => el.classList.remove('hidden');
const hide = el => el.classList.add('hidden');

function showScanning() { if (arStarted && activeTargets.size === 0) show(scanningOverlay); }
function hideScanning() { hide(scanningOverlay); }

function showError(msg) {
  hide(startOverlay);
  hide(scanningOverlay);
  if (msg) errorMsg.textContent = msg;
  show(errorOverlay);
}

// ============================================================
// AUDIO UNLOCK (iOS)
// Must run INSIDE a user gesture (the Start tap). Silently play then
// pause every clip so later autoplay-on-detect is permitted.
// ============================================================
function unlockAudio() {
  audioEls.forEach(a => {
    const p = a.play();
    if (p && p.then) {
      p.then(() => { a.pause(); a.currentTime = 0; })
       .catch(() => { /* some may reject; unlock still generally succeeds */ });
    }
  });
}

// ============================================================
// START FLOW
// The Start tap does two gesture-gated things: unlock audio, then
// start MindAR (which triggers the camera-permission prompt).
// ============================================================
startBtn.addEventListener('click', async () => {
  unlockAudio();
  hide(startOverlay);

  const mindarSystem = sceneEl.systems['mindar-image-system'];
  if (!mindarSystem) { showError('AR failed to initialise. Reload the page.'); return; }

  try {
    await mindarSystem.start();          // may prompt for camera permission
    arStarted = true;
    show(muteBtn);
    showScanning();
  } catch (err) {
    // Camera denial usually surfaces via the 'arError' event below,
    // but catch here too in case start() rejects.
    showError('Could not start the camera. ' + (err && err.message ? err.message : ''));
  }
});

retryBtn.addEventListener('click', () => location.reload());

// Enable Start only once the scene (and MindAR system) is ready.
function enableStart() { startBtn.disabled = false; startBtn.textContent = 'Start AR'; }
if (sceneEl.hasLoaded) enableStart();
else sceneEl.addEventListener('loaded', enableStart);

// ============================================================
// AR SYSTEM EVENTS
// ============================================================
sceneEl.addEventListener('arReady', () => {
  arStarted = true;
  show(muteBtn);
  showScanning();
});

// Fired by MindAR when the camera can't start (e.g. permission denied).
sceneEl.addEventListener('arError', () => {
  showError(); // uses the default camera-permission message
});

// ============================================================
// PER-TARGET FOUND / LOST  ->  audio play / pause
// PAUSE (not stop) on lost so re-detecting resumes where it left off.
// ============================================================
for (let i = 0; i < TARGET_COUNT; i++) {
  const targetEl = document.getElementById('target-' + i);
  if (!targetEl) continue;

  targetEl.addEventListener('targetFound', () => {
    activeTargets.add(i);
    hideScanning();
    audioEls[i].play().catch(() => {}); // resumes or starts narration
  });

  targetEl.addEventListener('targetLost', () => {
    activeTargets.delete(i);
    audioEls[i].pause();                 // keep currentTime for resume
    showScanning();
  });
}

// ============================================================
// MUTE TOGGLE (mutes all clips; playback keeps running silently)
// ============================================================
muteBtn.addEventListener('click', () => {
  muted = !muted;
  audioEls.forEach(a => { a.muted = muted; });
  muteBtn.textContent = muted ? '🔇' : '🔊';
});
