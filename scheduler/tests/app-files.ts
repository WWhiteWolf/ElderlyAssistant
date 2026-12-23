// Every file of the app's own code, by its place in the project, for the
// checks that read the code itself. The tests are left out.

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROJECT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Every file of the app's own code, by its place in the project. The tests are left out. */
export function appFiles(): Record<string, string> {
    const files: Record<string, string> = {};
    for (const folder of ['app', 'components', 'constants', 'modules', 'scheduler']) {
        for (const entry of readdirSync(join(PROJECT, folder), { recursive: true, withFileTypes: true })) {
            const place = relative(PROJECT, join(entry.parentPath, entry.name));
            if (!entry.isFile() || !/\.tsx?$/.test(place) || place.startsWith(join('scheduler', 'tests'))) continue;
            files[place] = readFileSync(join(PROJECT, place), 'utf8');
        }
    }
    return files;
}
