import { Field, Direction } from './robot.js';

/** Decode files separately from DOM/FileReader so imported tasks can be tested in Node. */
export function parseMaze(content) {
    const lines = content
        .replace(/^\uFEFF/, '')
        .split(/\r\n|\n|\r/)
        .filter((line) => line.trim().length);
    if (!lines.length) throw new Error('Файл лабиринта пуст');
    const width = Math.max(...lines.map((line) => line.length)),
        height = lines.length;
    if (width > 200 || height > 200) throw new Error('Поле не должно превышать 200×200 клеток');
    const field = new Field(Math.max(width, height));
    let start = null;
    const directions = {
        0: Direction.UP,
        2: Direction.RIGHT,
        4: Direction.DOWN,
        6: Direction.LEFT,
    };
    for (let y = 0; y < field.size; y++)
        for (let x = 0; x < field.size; x++) {
            const char = lines[y]?.[x];
            if (char === undefined || char === 'w' || char === 'W') field.setWall(x, y, true);
            else if (char === 'x' || char === 'X') field.setTarget(x, y, true);
            else if (char === 'b' || char === 'B') field.setBase(x, y);
            if (Object.hasOwn(directions, char) || char === 'B' || char === 'X') {
                if (start) throw new Error('В лабиринте несколько начальных позиций Робота');
                start = { x, y, direction: directions[char] ?? Direction.UP };
            }
            if (char !== undefined && !'.wWxXbB0246'.includes(char))
                throw new Error(`Неизвестный символ лабиринта «${char}» (${x + 1}, ${y + 1})`);
        }
    if (!start) {
        for (let y = 0; y < height && !start; y++)
            for (let x = 0; x < width; x++)
                if (!field.isWall(x, y)) {
                    start = { x, y, direction: Direction.UP };
                    break;
                }
    }
    if (!start) throw new Error('В лабиринте нет места для Робота');
    return { field, start, width, height };
}

function validPosition(position, size, withDirection = false) {
    return (
        Array.isArray(position) &&
        position.length === (withDirection ? 3 : 2) &&
        position.every(Number.isInteger) &&
        position[0] >= 0 &&
        position[0] < size &&
        position[1] >= 0 &&
        position[1] < size &&
        (!withDirection || (position[2] >= 0 && position[2] <= 3))
    );
}

function validateMaze(data) {
    if (!data || data.v !== 1) throw new Error('Неизвестная версия лабиринта');
    const size = data.rows?.length;
    if (
        !Array.isArray(data.rows) ||
        size < 1 ||
        size > 200 ||
        !data.rows.every(
            (row) => typeof row === 'string' && row.length === size && /^[0-3]+$/.test(row)
        )
    ) {
        throw new Error('Некорректное поле: ожидается квадрат от 1×1 до 200×200');
    }
    if (data.base !== null && !validPosition(data.base, size)) {
        throw new Error('Некорректная позиция базы');
    }
    if (
        !validPosition(data.start, size, true) ||
        (Number(data.rows[data.start[1]][data.start[0]]) & 1) !== 0
    ) {
        throw new Error('Некорректная начальная позиция или направление Робота');
    }
}

/** Store the task, including overlapping base/garden cells, without execution progress. */
export function encodeMaze(field, start) {
    const data = {
        v: 1,
        // Each cell stores a wall bit and a garden bit; planted flowers are runtime state.
        rows: field.cells.map((row) =>
            row.map((cell) => Number(cell.wall) + 2 * Number(cell.target)).join('')
        ),
        base: field.baseX === -1 && field.baseY === -1 ? null : [field.baseX, field.baseY],
        start: [start.x, start.y, start.direction],
    };
    validateMaze(data);
    return JSON.stringify(data);
}

/** Accept both generated snapshots and plain .maz text. */
export function decodeMaze(value) {
    const source = value.trimStart();
    if (!source.startsWith('{')) return parseMaze(value);
    let data;
    try {
        data = JSON.parse(source);
    } catch {
        throw new Error('Повреждённые данные лабиринта');
    }
    validateMaze(data);
    const size = data.rows.length;
    const field = new Field(size);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const cell = Number(data.rows[y][x]);
            field.setWall(x, y, Boolean(cell & 1));
            field.setTarget(x, y, Boolean(cell & 2));
        }
    }
    if (data.base) field.setBase(...data.base);
    const [x, y, direction] = data.start;
    return { field, start: { x, y, direction }, width: size, height: size };
}
