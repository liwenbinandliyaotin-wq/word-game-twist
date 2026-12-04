// Staged scenes for screenshots: ?shot=start|play|end (with &seed=N) paints one fixed scene
// instead of running the game loop, so the same picture comes out every time.
// start: the title screen with the rules. play: a game in progress, three rungs climbed.
// end: the game-over screen after a finished ladder.
import { createGame, startGame, submitWord } from './game.js';
import { wordsOfLengthFromRack } from './words.js';

/** Play the first word the rack allows for each rung, to stage a mid-game scene. */
function climbRungs(game, count) {
  for (let step = 0; step < count; step += 1) {
    const candidates = wordsOfLengthFromRack(game.nextLength, game.rack)
      .filter((word) => !game.words.some((entry) => entry.word === word));
    if (candidates.length === 0) break;
    submitWord(game, candidates[0]);
    if (game.screen !== 'play') break;
  }
}

export function stageShot(name, game) {
  if (name === 'start') {
    game.screen = 'title';
    game.best = 120;
    return game;
  }
  startGame(game);
  if (name === 'play') {
    climbRungs(game, 3);
    game.timeLeft = 64;
    return game;
  }
  if (name === 'end') {
    // Climb the whole ladder (3 → 7), then strike out three times on the fresh rack.
    climbRungs(game, 4);
    const seven = wordsOfLengthFromRack(7, game.rack)
      .find((word) => !game.words.some((entry) => entry.word === word));
    if (seven) submitWord(game, seven);
    submitWord(game, 'zzz');
    submitWord(game, 'qqq');
    submitWord(game, 'xxx');
    game.timeLeft = 0;
    return game;
  }
  return game;
}

export function createShotGame(random) {
  return createGame(random);
}
