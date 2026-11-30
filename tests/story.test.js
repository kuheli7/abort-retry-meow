import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { sound } from '../assets/js/lib/sound.js';
import {
  SCENES,
  createStoryState,
  isSceneComplete,
  canAdvance,
  canRetreat,
  advanceScene,
  retreatScene,
  jumpToScene,
  applySceneUse,
  getCaptionForScene,
  getCatchTarget,
  createCatchState,
  checkItemCatch,
  applyCatchOutcome,
} from '../assets/js/pages/story.js';

describe('story progression', () => {
  it('defines six scenes with required titles and captions', () => {
    assert.equal(SCENES.length, 6);
    assert.equal(SCENES[0].title, 'the desk, 3am');
    assert.equal(SCENES[2].maxUses, 3);
    assert.equal(SCENES[5].title, 'the way home');
  });

  it('blocks advancing until the current scene action is done', () => {
    const state = createStoryState();
    assert.equal(canRetreat(state), false);
    assert.equal(canAdvance(state), false);
    assert.deepEqual(advanceScene(state), { moved: false, scene: 0 });
    assert.equal(getCaptionForScene(state), "it's late. glitch is poking the computer again.");

    const use1 = applySceneUse(state);
    assert.equal(use1.completed, true);
    assert.equal(canAdvance(state), true);
    assert.equal(getCaptionForScene(state), 'oh no. glitch fell in.');

    assert.deepEqual(advanceScene(state), { moved: true, scene: 1 });
    assert.equal(canRetreat(state), true);
  });

  it('requires 3 uses in the folder forest before unlocking the 404 gap', () => {
    const state = createStoryState();
    applySceneUse(state);
    advanceScene(state);
    applySceneUse(state);
    advanceScene(state);
    assert.equal(state.scene, 2);

    assert.equal(applySceneUse(state).completed, false);
    assert.equal(canAdvance(state), false);
    assert.equal(applySceneUse(state).completed, false);
    assert.equal(canAdvance(state), false);
    assert.equal(applySceneUse(state).completed, true);
    assert.equal(canAdvance(state), true);
    assert.equal(getCaptionForScene(state), 'three pieces of your address!');
  });

  it('allows jumping only to unlocked scenes', () => {
    const state = createStoryState();
    assert.deepEqual(jumpToScene(state, 2), { moved: false, scene: 0 });
    applySceneUse(state);
    advanceScene(state);
    assert.deepEqual(jumpToScene(state, 0), { moved: true, scene: 0 });
    assert.deepEqual(jumpToScene(state, 1), { moved: true, scene: 1 });
  });

  it('requires winning the mini-game in scene 5 before entering scene 6', () => {
    const state = createStoryState();
    state.scene = 4;
    state.unlockedMax = 4;
    assert.equal(isSceneComplete(state, 4), false);
    assert.equal(canAdvance(state), false);
    assert.equal(getCaptionForScene(state, 4), 'one game? pleeease?');

    state.gameWon = true;
    state.unlockedMax = 5;
    assert.equal(isSceneComplete(state, 4), true);
    assert.equal(canAdvance(state), true);
    assert.equal(getCaptionForScene(state, 4), "you're fun. ok, let's get you home.");
    assert.deepEqual(advanceScene(state), { moved: true, scene: 5 });
  });
});

describe('catch mini-game logic', () => {
  it('uses target 8 normally and 5 under reduced motion', () => {
    assert.equal(getCatchTarget(false), 8);
    assert.equal(getCatchTarget(true), 5);
  });

  it('tracks score, best, lives, restarts on 3 misses, and wins at target', () => {
    const game = createCatchState(true, 2);
    game.phase = 'playing';

    assert.equal(applyCatchOutcome(game, 'yarn').event, 'catch');
    assert.equal(applyCatchOutcome(game, 'toy-mouse').event, 'catch');
    assert.equal(applyCatchOutcome(game, 'heart-full').event, 'catch');
    assert.equal(game.score, 3);
    assert.equal(game.best, 3);

    assert.equal(applyCatchOutcome(game, 'chip').event, 'hit');
    assert.equal(game.lives, 2);
    assert.equal(applyCatchOutcome(game, 'chip').event, 'hit');
    assert.equal(game.lives, 1);
    assert.equal(applyCatchOutcome(game, 'chip').event, 'restart');
    assert.equal(game.lives, 3);
    assert.equal(game.score, 0);
    assert.equal(game.best, 3);

    for (let i = 0; i < 4; i += 1) {
      assert.equal(applyCatchOutcome(game, 'floppy-pink').event, 'catch');
    }
    assert.equal(applyCatchOutcome(game, 'yarn').event, 'win');
    assert.equal(game.phase, 'won');
    assert.equal(game.best, 5);
  });

  it('detects catcher collisions within bounds', () => {
    assert.equal(checkItemCatch({ x: 50, y: 84 }, 55), true);
    assert.equal(checkItemCatch({ x: 30, y: 84 }, 55), false);
    assert.equal(checkItemCatch({ x: 55, y: 50 }, 55), false);
  });
});

describe('sound fallback outside browser', () => {
  it('silently no-ops when Web Audio is unavailable', () => {
    assert.equal(sound.muted, false);
    assert.equal(sound.play('click'), false);
    assert.equal(sound.play('purr'), false);
  });
});
