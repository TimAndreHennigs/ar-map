// ============================================================
// CONFIG
// ============================================================
const TARGET_COUNT = 5;    // targetIndex 0..4, matches the 5 targets compiled into targets.mind
const AUDIO_ENABLED = false; // narration is off for now; flip to true once
                              // camera + model tracking is confirmed working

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

// Tracks which targets have already had their GLB inserted, so we
// only ever create the model once per target (not on every re-detect).
const modelLoaded = new Set();

// ============================================================
// STATE
// ============================================================
const activeTargets = new Set();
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
// LAZY MODEL LOADING
// Called on the FIRST targetFound for a given index. Creates the
// <a-gltf-model> only now, so nothing downloads until the target is
// actually seen. Subsequent targetFound events for the same index
// just reuse the already-inserted model.
// ============================================================
function ensureModelLoaded(index, targetEl) {
  if (modelLoaded.has(index)) return;
  modelLoaded.add(index);

  const glbPath = targetEl.getAttribute('data-glb');
  const modelEl = document.createElement('a-gltf-model');
  modelEl.setAttribute('src', glbPath);
  modelEl.setAttribute('position', '0 0 0');
  modelEl.setAttribute('rotation', '0 0 0');
  modelEl.setAttribute('scale', '0.3 0.3 0.3');
  modelEl.setAttribute('animation-mixer', '');
  targetEl.appendChild(modelEl);
}

// ============================================================
// AUDIO UNLOCK (iOS) — still needed even with preload="none";
// the unlock is about permission to autoplay later, not preloading.
// ============================================================
function unlockAudio() {
  if (!AUDIO_ENABLED) return;
  audioEls.forEach(a => {
    const p = a.play();
    if (p && p.then) {
      p.then(() => { a.pause(); a.currentTime = 0; })
       .catch(() => {});
    }
  });
}

// ============================================================
// START FLOW
// ============================================================
startBtn.addEventListener('click', async () => {
  unlockAudio();
  hide(startOverlay);

  const mindarSystem = sceneEl.systems['mindar-image-system'];
  if (!mindarSystem) { showError('AR failed to initialise. Reload the page.'); return; }

  try {
    await mindarSystem.start();
    arStarted = true;
    if (AUDIO_ENABLED) show(muteBtn);
    showScanning();
  } catch (err) {
    showError('Could not start the camera. ' + (err && err.message ? err.message : ''));
  }
});

retryBtn.addEventListener('click', () => location.reload());

function enableStart() { startBtn.disabled = false; startBtn.textContent = 'Start AR'; }
if (sceneEl.hasLoaded) enableStart();
else sceneEl.addEventListener('loaded', enableStart);

// ============================================================
// AR SYSTEM EVENTS
// ============================================================
sceneEl.addEventListener('arReady', () => {
  arStarted = true;
  if (AUDIO_ENABLED) show(muteBtn);
  showScanning();
});

sceneEl.addEventListener('arError', () => {
  showError();
});

// ============================================================
// PER-TARGET FOUND / LOST
// ============================================================
for (let i = 0; i < TARGET_COUNT; i++) {
  const targetEl = document.getElementById('target-' + i);
  if (!targetEl) continue;

  targetEl.addEventListener('targetFound', () => {
    activeTargets.add(i);
    hideScanning();
    ensureModelLoaded(i, targetEl);       // load GLB now, first time only
    if (AUDIO_ENABLED) audioEls[i].play().catch(() => {}); // browser fetches mp3 now too (preload="none")
  });

  targetEl.addEventListener('targetLost', () => {
    activeTargets.delete(i);
    if (AUDIO_ENABLED) audioEls[i].pause();
    showScanning();
  });
}

// ============================================================
// MUTE TOGGLE
// ============================================================
muteBtn.addEventListener('click', () => {
  muted = !muted;
  audioEls.forEach(a => { a.muted = muted; });
  muteBtn.textContent = muted ? '🔇' : '🔊';
});