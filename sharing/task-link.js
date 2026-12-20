import { encodeMaze, decodeMaze } from '../maze.js';

export { encodeMaze, decodeMaze } from '../maze.js';

const taskParameters = ['maze', 'program'];

export function createTaskLink(href, { field, start, program }) {
    const url = new URL(href);
    const parameters = new URLSearchParams({ maze: encodeMaze(field, start), program });
    for (const key of taskParameters) url.searchParams.delete(key);
    // The fragment stays in the browser, avoiding a large request URL on static hosting.
    url.hash = parameters.toString();
    return url.href;
}

/** Parse everything before applying it, so an invalid maze cannot partly replace a task. */
export function readTaskLink(href) {
    const url = new URL(href);
    const parameters = new URLSearchParams(url.search);
    const fragment = new URLSearchParams(url.hash.slice(1));
    for (const source of [parameters, fragment]) {
        for (const key of taskParameters) {
            if (source.getAll(key).length > 1) {
                throw new Error(`Параметр «${key}» указан несколько раз`);
            }
        }
    }
    for (const key of taskParameters) {
        if (fragment.has(key)) parameters.set(key, fragment.get(key));
    }
    if (!taskParameters.some((key) => parameters.has(key))) return null;
    return {
        maze: parameters.has('maze') ? decodeMaze(parameters.get('maze')) : null,
        program: parameters.has('program') ? parameters.get('program') : null,
    };
}
