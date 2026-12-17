// How the app joins names into words for the person to read.

/** Names joined for a sentence: "A", "A or B", "A, B, or C", by "and" or by "or". */
export function namesInWords(names: readonly string[], joiner: 'and' | 'or'): string {
    if (names.length <= 1) return names[0] ?? '';
    const last = names[names.length - 1];
    if (names.length === 2) return `${names[0]} ${joiner} ${last}`;
    return `${names.slice(0, -1).join(', ')}, ${joiner} ${last}`;
}
