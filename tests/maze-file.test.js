import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMaze, decodeMaze, encodeMaze } from '../maze.js';
import { encodeMazeFile } from '../files/maze-file.js';

test('ordinary maps download as original MAZ text with Windows line endings', () => {
    for (const source of ['2w.\n.xb\n...', 'B', 'X', '0', '2', '4', '6']) {
        const { field, start } = parseMaze(source);
        field.paint(start.x, start.y);
        const file = encodeMazeFile(field, start);
        assert.equal(file.filename, 'maze.maz');
        assert.equal(file.content, source.replaceAll('\n', '\r\n') + '\r\n');
        const restored = decodeMaze(file.content);
        assert.deepEqual(restored.start, start);
        assert.equal(encodeMaze(restored.field, restored.start), encodeMaze(field, start));
        assert.equal(restored.field.painted.size, 0);
    }
});

test('maps that cannot be represented in MAZ download as lossless JSON', () => {
    for (const edit of [
        (field) => field.setBase(0, 0),
        (field) => field.setTarget(0, 0, true),
        (field) => field.setTarget(2, 1, true),
        (field) => field.setTarget(1, 0, true),
        (field) => field.setBase(1, 0),
    ]) {
        const { field, start } = parseMaze('2w.\n..b\n...');
        edit(field);
        const file = encodeMazeFile(field, start);
        assert.equal(file.filename, 'maze.json');
        const restored = decodeMaze('\uFEFF' + file.content);
        assert.equal(encodeMaze(restored.field, restored.start), encodeMaze(field, start));
    }
});

test('saving rejects a maze with the robot inside a wall', () => {
    const { field, start } = parseMaze('2');
    field.setWall(0, 0, true);
    assert.throws(() => encodeMazeFile(field, start), /Некорректная начальная позиция/);
});
