import { Direction } from '../robot.js';
import { encodeMaze, parseMaze } from '../maze.js';

function mazeSymbol(field, start, cell) {
    const base = field.isBase(cell.x, cell.y);
    if (cell.x === start.x && cell.y === start.y) {
        if (start.direction === Direction.UP) {
            if (base) return 'B';
            if (cell.target) return 'X';
        }
        return String(start.direction * 2);
    }
    if (cell.wall) return 'w';
    if (base) return 'b';
    if (cell.target) return 'x';
    return '.';
}

export function encodeMazeFile(field, start) {
    const snapshot = encodeMaze(field, start);
    const maz =
        field.cells
            .map((row) => row.map((cell) => mazeSymbol(field, start, cell)).join(''))
            .join('\r\n') + '\r\n';
    const restored = parseMaze(maz);
    // The original one-character cells cannot represent every combination of features.
    if (encodeMaze(restored.field, restored.start) === snapshot) {
        return { filename: 'maze.maz', content: maz, type: 'text/plain;charset=utf-8' };
    }
    return { filename: 'maze.json', content: snapshot + '\n', type: 'application/json' };
}
