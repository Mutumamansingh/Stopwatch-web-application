// script.js - Stopwatch logic with accurate timing

(() => {
  // DOM elements
  const display = document.getElementById('time-display');
  const startPauseBtn = document.getElementById('start-pause');
  const lapBtn = document.getElementById('lap');
  const resetBtn = document.getElementById('reset');
  const lapsList = document.getElementById('laps-list');

  // State
  let running = false;
  let startTime = 0;            // timestamp when started (ms, from performance.now())
  let elapsedBeforeStart = 0;   // ms accumulated before the current run
  let rafId = null;
  let laps = [];

  // Format milliseconds to mm:ss.mmm (shows minutes:seconds.milliseconds)
  function formatTime(ms) {
    if (ms < 0) ms = 0;
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = Math.floor(ms % 1000);

    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    const mmm = String(milliseconds).padStart(3, '0');
    return `${mm}:${ss}.${mmm}`;
  }

  // Get current elapsed ms (accounts for running or paused)
  function getElapsed() {
    if (running) {
      return (performance.now() - startTime) + elapsedBeforeStart;
    } else {
      return elapsedBeforeStart;
    }
  }

  // Update display on each animation frame
  function update() {
    const elapsed = getElapsed();
    display.textContent = formatTime(elapsed);
    rafId = requestAnimationFrame(update);
  }

  // Start the stopwatch
  function start() {
    if (running) return;
    startTime = performance.now();
    running = true;
    startPauseBtn.textContent = 'Pause';
    startPauseBtn.setAttribute('aria-pressed', 'true');
    lapBtn.disabled = false;
    resetBtn.disabled = false;
    // start the animation loop
    if (!rafId) rafId = requestAnimationFrame(update);
  }

  // Pause the stopwatch
  function pause() {
    if (!running) return;
    elapsedBeforeStart = getElapsed();
    running = false;
    startPauseBtn.textContent = 'Start';
    startPauseBtn.setAttribute('aria-pressed', 'false');
    // cancel RAF loop
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Reset stopwatch and clear laps
  function reset() {
    pause();
    elapsedBeforeStart = 0;
    display.textContent = '00:00.000';
    laps = [];
    renderLaps();
    lapBtn.disabled = true;
    resetBtn.disabled = true;
  }

  // Record a lap
  function lap() {
    const elapsed = getElapsed();
    // Calculate lap-specific duration: difference from previous lap cumulative time
    const prevCumulative = laps.length ? laps[laps.length - 1].cumulative : 0;
    const lapDuration = elapsed - prevCumulative;

    const lapObj = {
      index: laps.length + 1,
      cumulative: elapsed,
      lapTime: lapDuration
    };
    laps.push(lapObj);
    renderLaps();
  }

  // Render laps list and highlight best/worst lap times
  function renderLaps() {
    lapsList.innerHTML = '';
    if (!laps.length) return;

    // compute best (smallest lapTime) and worst (largest lapTime)
    let best = Math.min(...laps.map(l => l.lapTime));
    let worst = Math.max(...laps.map(l => l.lapTime));

    // Render in reverse order (most recent at top)
    [...laps].reverse().forEach(l => {
      const li = document.createElement('li');
      li.className = 'lap';
      if (l.lapTime === best && laps.length > 1) li.classList.add('best');
      if (l.lapTime === worst && laps.length > 1) li.classList.add('worst');

      const idx = document.createElement('span');
      idx.textContent = `Lap ${l.index}`;
      const times = document.createElement('span');
      times.textContent = `${formatTime(l.lapTime)}  (Total ${formatTime(l.cumulative)})`;

      li.appendChild(idx);
      li.appendChild(times);
      lapsList.appendChild(li);
    });
  }

  // Button event handlers
  startPauseBtn.addEventListener('click', () => {
    if (running) pause(); else start();
  });

  lapBtn.addEventListener('click', () => {
    if (!running) return;
    lap();
  });

  resetBtn.addEventListener('click', () => {
    reset();
  });

  // Keyboard shortcuts: Space -> start/pause, L -> lap, R -> reset
  document.addEventListener('keydown', (e) => {
    // do not trigger while typing in inputs (none in this app, but safe)
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (running) pause(); else start();
    } else if (e.key.toLowerCase() === 'l') {
      if (running) lap();
    } else if (e.key.toLowerCase() === 'r') {
      reset();
    }
  });

  // When tab becomes inactive/active, we keep time accurate because we rely on performance.now()
  // Clean up RAF when hidden to save battery — but still keep accurate elapsedBeforeStart
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // If running, capture current accumulated value and stop RAF to save CPU
      if (running) {
        elapsedBeforeStart = getElapsed();
        startTime = performance.now(); // reset reference so elapsed continues from now
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      }
    } else {
      // if running re-start RAF loop
      if (running && !rafId) {
        rafId = requestAnimationFrame(update);
      }
    }
  });

  // Initialize UI
  reset();
})();
