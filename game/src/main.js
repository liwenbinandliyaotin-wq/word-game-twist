// Boot and the one loop: the game moves between three screens (title, play, game over),
// the clock ticks while playing, and the renderer paints the state after every change.
//
// ?seed=N fixes the racks. ?shot=start|play|end (with &seed=N) stages that scene instead
// of running the loop, paints it once and sets window.__shotReady for a screenshot.
import { START_TIME, createGame, startGame, submitWord, tick } from './game.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createShotGame, stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = createRandom(seed);
const renderer = createRenderer();

const BEST_KEY = 'ladder-words-best';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

if (shot) {
  const game = createShotGame(random);
  game.best = readBest();
  stageShot(shot, game);
  renderer.draw(game);
  window.__shotReady = true;
} else {
  runGame();
}

function runGame() {
  const game = createGame(random);
  game.best = readBest();
  let paused = false;
  let last = performance.now();

  const status = document.getElementById('status');
  function announce(message) {
    status.textContent = message;
  }

  function begin() {
    startGame(game);
    paused = false;
    renderer.draw(game);
    renderer.focusInput();
    announce(`Playing. Spell a ${game.nextLength}-letter word. ${START_TIME} seconds, 3 strikes.`);
  }

  function finish() {
    if (game.score > game.best) {
      game.best = game.score;
      saveBest(game.best);
    }
    renderer.draw(game);
  }

  const input = createInput({
    onSubmit(word) {
      if (game.screen !== 'play' || paused) return;
      submitWord(game, word);
      if (game.screen === 'over') finish();
      else renderer.draw(game);
    },
    onConfirm() {
      if (game.screen === 'title' || game.screen === 'over') begin();
      else if (paused) {
        paused = false;
        renderer.draw(game);
        renderer.focusInput();
      }
    },
    onPause() {
      if (game.screen !== 'play') return;
      paused = !paused;
      renderer.draw(game);
      announce(paused ? 'Paused.' : 'Playing.');
      if (!paused) renderer.focusInput();
    },
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (game.screen === 'title' || game.screen === 'over') begin();
      else if (paused) {
        paused = false;
        renderer.draw(game);
        renderer.focusInput();
      }
    }
    if (actions & ACTION_PAUSE && game.screen === 'play') {
      paused = !paused;
      renderer.draw(game);
      announce(paused ? 'Paused.' : 'Playing.');
      if (!paused) renderer.focusInput();
    }
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (game.screen === 'play' && !paused) {
      tick(game, dt);
      if (game.screen === 'over') finish();
      else renderer.draw(game);
    }
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === 'play' && !paused) {
      paused = true;
      renderer.draw(game);
      announce('Paused.');
    }
  });

  renderer.draw(game);
  announce('Ladder Words. Press Space or click Start to play.');
  requestAnimationFrame(frame);
}
