// Everything the player sees: the DOM is built once in index.html, and this module paints
// the game state onto it after every change.
import { ladderRungs } from './game.js';

const $ = (id) => document.getElementById(id);

function show(id, visible) {
  $(id).classList.toggle('hidden', !visible);
}

function formatTime(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function createRenderer() {
  const rackEl = $('rack');
  const inputEl = $('word-input');
  const feedbackEl = $('feedback');
  const wordsEl = $('played-words');
  const ladderEl = $('ladder');
  const scoreEl = $('score');
  const bestEl = $('best');
  const timeEl = $('time');
  const timeBarEl = $('time-bar');
  const strikesEl = $('strikes');
  const laddersEl = $('ladders');
  const endScoreEl = $('end-score');
  const endBestEl = $('end-best');
  const endWordsEl = $('end-words');
  const endTitleEl = $('end-title');
  const endReasonEl = $('end-reason');
  const statusEl = $('status');

  function paintRack(rack, used) {
    rackEl.innerHTML = '';
    for (const letter of rack) {
      const tile = document.createElement('span');
      tile.className = 'tile';
      tile.textContent = letter.toUpperCase();
      rackEl.appendChild(tile);
    }
    void used;
  }

  function paintLadder(game) {
    ladderEl.innerHTML = '';
    for (const rung of ladderRungs(game)) {
      const step = document.createElement('span');
      step.className = `rung rung-${rung.state}`;
      step.textContent = `${rung.length}`;
      step.title = `${rung.length}-letter word`;
      ladderEl.appendChild(step);
    }
  }

  function paintWords(game) {
    wordsEl.innerHTML = '';
    for (const entry of game.words) {
      const chip = document.createElement('span');
      chip.className = 'word-chip';
      chip.textContent = `${entry.word.toUpperCase()} +${entry.points}`;
      wordsEl.appendChild(chip);
    }
    if (game.words.length === 0) {
      const hint = document.createElement('span');
      hint.className = 'word-hint';
      hint.textContent = 'Your words will appear here.';
      wordsEl.appendChild(hint);
    }
  }

  function paintStrikes(game) {
    strikesEl.textContent = '✕'.repeat(game.strikes) + '·'.repeat(3 - game.strikes);
    strikesEl.classList.toggle('strikes-bad', game.strikes > 0);
  }

  return {
    draw(game) {
      show('screen-title', game.screen === 'title');
      show('screen-play', game.screen === 'play');
      show('screen-over', game.screen === 'over');
      // The HUD always shows the live state, whatever screen is up.
      scoreEl.textContent = String(game.score);
      bestEl.textContent = String(game.best);
      laddersEl.textContent = String(game.ladders);
      timeEl.textContent = formatTime(game.timeLeft);
      timeEl.classList.toggle('time-low', game.timeLeft <= 15);
      timeBarEl.style.width = `${Math.max(0, (game.timeLeft / 90) * 100)}%`;
      timeBarEl.classList.toggle('time-bar-low', game.timeLeft <= 15);
      if (game.screen === 'title') {
        statusEl.textContent = 'Ladder Words. Press Space or click Start to play.';
        return;
      }
      if (game.screen === 'over') {
        endScoreEl.textContent = String(game.score);
        endBestEl.textContent = String(game.best);
        endWordsEl.textContent = game.words.length === 0
          ? 'No words played.'
          : game.words.map((entry) => entry.word.toUpperCase()).join(' · ');
        endTitleEl.textContent = game.ladders > 0
          ? `You finished ${game.ladders} ladder${game.ladders > 1 ? 's' : ''}!`
          : 'Game over';
        endReasonEl.textContent = game.lastMessage;
        statusEl.textContent = `Game over. Score ${game.score}. Best ${game.best}.`;
        return;
      }
      scoreEl.textContent = String(game.score);
      bestEl.textContent = String(game.best);
      laddersEl.textContent = String(game.ladders);
      paintRack(game.rack);
      paintLadder(game);
      paintWords(game);
      paintStrikes(game);
      inputEl.placeholder = `Type a ${game.nextLength}-letter word…`;
      feedbackEl.textContent = game.lastMessage;
      feedbackEl.className = game.lastWord && !game.lastWord.ok ? 'feedback feedback-bad' : 'feedback';
      statusEl.textContent = game.lastMessage;
    },
    focusInput() {
      inputEl.focus();
    },
    clearInput() {
      inputEl.value = '';
    },
  };
}
