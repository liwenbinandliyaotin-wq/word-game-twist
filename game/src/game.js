// The game itself, as pure state: no DOM here, so the rules can be tested in Node.
// Ladder Words: a rack of 7 letters, 90 seconds, 3 strikes. Words must climb the ladder —
// the first word is 3 letters, each next word exactly one letter longer than the last,
// up to 7. Finish the 7-letter rung and the ladder is complete: +50 points, +15 seconds,
// a fresh rack, and the ladder starts again at 3. A word that is not in the dictionary,
// cannot be spelled from the rack, or is the wrong length for the next rung is a strike;
// three strikes, or the clock running out, ends the game.
import { WORD_SET, dealRack, fitsRack, RARE_BONUS } from './words.js';

export const START_TIME = 90;
export const MAX_STRIKES = 3;
export const LADDER_TOP = 7;
export const LADDER_BONUS = 50;
export const LADDER_TIME_BONUS = 15;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** A fresh game: title screen, no rack dealt yet. */
export function createGame(random) {
  return {
    random,
    screen: SCREEN_TITLE,
    rack: '',
    nextLength: 3,
    words: [],
    score: 0,
    streak: 0,
    strikes: 0,
    ladders: 0,
    timeLeft: START_TIME,
    best: 0,
    lastMessage: '',
    lastWord: null,
  };
}

/** Start (or restart) a game: deal a rack, reset the clock, the score and the ladder. */
export function startGame(game) {
  game.screen = SCREEN_PLAY;
  game.rack = dealRack(game.random);
  game.nextLength = 3;
  game.words = [];
  game.score = 0;
  game.streak = 0;
  game.strikes = 0;
  game.ladders = 0;
  game.timeLeft = START_TIME;
  game.lastMessage = 'Spell a 3-letter word from the rack.';
  game.lastWord = null;
}

/** Points for a valid word: length pays, rare letters pay extra, a hot streak adds a little. */
export function scoreWord(word, streak) {
  let points = word.length * 10 + streak * 2;
  for (const letter of word) points += RARE_BONUS[letter] ?? 0;
  return points;
}

/**
 * Play one word. Returns { ok, points, message } and updates the game; a bad word is a strike.
 * `word` is taken as typed; matching is case-insensitive and trims spaces.
 */
export function submitWord(game, rawWord) {
  const word = rawWord.trim().toLowerCase();
  if (game.screen !== SCREEN_PLAY) return { ok: false, points: 0, message: 'Press Space to start a game first.' };
  if (word.length === 0) return { ok: false, points: 0, message: 'Type a word, then press Enter.' };
  const fail = (message) => {
    game.strikes += 1;
    game.streak = 0;
    game.lastWord = { word, ok: false, message };
    game.lastMessage = message;
    if (game.strikes >= MAX_STRIKES) endGame(game, 'Three strikes — game over.');
    return { ok: false, points: 0, message };
  };
  if (word.length !== game.nextLength) {
    return fail(`The ladder needs ${game.nextLength} letters, not ${word.length}.`);
  }
  if (!fitsRack(word, game.rack)) {
    return fail(`"${word.toUpperCase()}" cannot be spelled from these letters.`);
  }
  if (!WORD_SET.has(word)) {
    return fail(`"${word.toUpperCase()}" is not in the word list.`);
  }
  if (game.words.some((entry) => entry.word === word)) {
    return fail(`"${word.toUpperCase()}" was already played this rack.`);
  }
  const points = scoreWord(word, game.streak);
  game.score += points;
  game.streak += 1;
  game.words.push({ word, points });
  game.lastWord = { word, ok: true, points, message: `+${points}` };
  if (word.length === LADDER_TOP) {
    game.ladders += 1;
    game.score += LADDER_BONUS;
    game.timeLeft += LADDER_TIME_BONUS;
    game.rack = dealRack(game.random);
    game.nextLength = 3;
    game.lastMessage = `Ladder complete! +${LADDER_BONUS} points, +${LADDER_TIME_BONUS}s, fresh letters.`;
    return { ok: true, points: points + LADDER_BONUS, message: game.lastMessage, ladder: true };
  }
  game.nextLength = word.length + 1;
  game.lastMessage = `Nice — ${word.toUpperCase()} scores ${points}. Now a ${game.nextLength}-letter word.`;
  return { ok: true, points, message: game.lastMessage };
}

/** Advance the clock by dt seconds; the game ends when it reaches zero. */
export function tick(game, dt) {
  if (game.screen !== SCREEN_PLAY) return;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    endGame(game, 'Time is up!');
  }
}

function endGame(game, message) {
  game.screen = SCREEN_OVER;
  if (game.score > game.best) game.best = game.score;
  game.lastMessage = message;
}

/** The rung labels for the ladder display, marking the rung the player is on. */
export function ladderRungs(game) {
  const rungs = [];
  for (let length = 3; length <= LADDER_TOP; length += 1) {
    rungs.push({ length, state: length < game.nextLength ? 'done' : length === game.nextLength ? 'next' : 'todo' });
  }
  return rungs;
}
