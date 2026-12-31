import test from 'node:test';
import assert from 'node:assert/strict';
import network from '../src/data/demo/network.json' with { type: 'json' };
import type { DemoDataset } from '../src/lib/models.ts';
import { findJourneys, journeyStages, mapSegments, playbackReducer, pointAt } from '../src/lib/planner.ts';

const data = network as unknown as DemoDataset;
test('search matches locations and direction, with consistent fares and geometry', () => {
  const outward = findJourneys('north', 'dha', data);
  const inward = findJourneys('dha', 'north', data);
  assert.ok(outward.length > 1 && inward.length > 0);
  assert.ok(outward.some(j => j.legs.length === 1));
  assert.ok(outward.some(j => j.legs.length === 2));
  for (const j of [...outward, ...inward]) {
    assert.equal(j.dataStatus, 'demo');
    assert.equal(j.legs[0].stopIds[0], j.walkIn.stopId);
    assert.equal(j.legs.at(-1)!.stopIds.at(-1), j.walkOut.stopId);
    assert.equal(j.fare, j.legs.reduce((sum, l) => sum + l.fare, 0));
    const segments = mapSegments(j);
    for (let i = 1; i < segments.length; i++) assert.deepEqual(segments[i - 1].points.at(-1), segments[i].points[0]);
  }
  assert.notEqual(outward[0].from, inward[0].from);
});
test('invalid searches are empty and options are ordered', () => {
  for (const [a, b] of [['', 'dha'], ['missing', 'dha'], ['dha', 'dha']]) assert.deepEqual(findJourneys(a, b, data), []);
  const options = findJourneys('clifton', 'malir', data);
  assert.ok(options.length);
  assert.ok(options.every((j, i) => !i || options[i - 1].minutes <= j.minutes));
});
test('direct and transfer stages progress along the same path', () => {
  const options = findJourneys('north', 'dha', data);
  for (const length of [1, 2]) {
    const j = options.find(option => option.legs.length === length)!;
    assert.ok(j);
    const stages = journeyStages(j, data);
    assert.equal(stages.length, length === 1 ? 7 : 9);
    assert.equal(stages[0].progress, 0);
    assert.equal(stages.at(-1)!.progress, 1);
    assert.equal(stages.at(-1)!.title, 'You Have Arrived!');
    assert.ok(stages.every((s, i) => !i || s.progress > stages[i - 1].progress));
    const points = mapSegments(j).flatMap((s, i) => i ? s.points.slice(1) : s.points);
    assert.deepEqual(pointAt(points, 0), points[0]);
    assert.deepEqual(pointAt(points, 1), points.at(-1));
  }
});
test('playback supports pause, stepping, restart and completion boundaries', () => {
  const playing = { index: 0, status: 'playing' } as const;
  const paused = playbackReducer(playing, 'pause', 7);
  assert.deepEqual(playbackReducer(paused, 'tick', 7), paused);
  const next = playbackReducer(paused, 'next', 7);
  assert.deepEqual(next, { index: 1, status: 'paused' });
  assert.deepEqual(playbackReducer(next, 'previous', 7), paused);
  assert.deepEqual(playbackReducer(next, 'resume', 7), { index: 1, status: 'playing' });
  const end = playbackReducer({ index: 5, status: 'playing' }, 'tick', 7);
  assert.deepEqual(end, { index: 6, status: 'complete' });
  assert.deepEqual(playbackReducer(end, 'next', 7), end);
  assert.deepEqual(playbackReducer(end, 'restart', 7), playing);
});
test('all demo location pairs offer alternatives with continuous, increasing stages', () => {
  for (const from of data.locations) for (const to of data.locations) {
    if (from.id === to.id) continue;
    const options = findJourneys(from.id, to.id, data);
    assert.ok(options.length >= 2, from.id + ' to ' + to.id);
    for (const j of options) {
      const stages = journeyStages(j, data);
      assert.ok(stages.every((stage, i) => !i || stage.progress > stages[i - 1].progress));
      const segments = mapSegments(j);
      for (let i = 1; i < segments.length; i++) assert.deepEqual(segments[i - 1].points.at(-1), segments[i].points[0]);
    }
  }
});
