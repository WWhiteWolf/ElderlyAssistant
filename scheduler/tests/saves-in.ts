// Finds every save in a file of the app's code, and whether it is said when it
// fails. It reads the code the way TypeScript does, so a comment or a name that
// only looks like a save is not one. Used by `notsaved.test.ts`.

import ts from 'typescript';

export interface SaveFound {
    /** The function the save is in. */
    inside: string;
    /** It is inside `savedOrSaid`, or in a function of this file used only there. */
    said: boolean;
}

/** The storage's own saves. */
const STORAGE_SAVES = ['.setItem', '.removeItem'];

/** The function a piece of code belongs to: a named one, or the name a nameless one was given. */
function functionAround(node: ts.Node): ts.FunctionDeclaration | ts.MethodDeclaration | ts.VariableDeclaration | undefined {
    return ts.findAncestor(node, (one): one is ts.FunctionDeclaration | ts.MethodDeclaration =>
        ts.isFunctionDeclaration(one) || ts.isMethodDeclaration(one))
        ?? ts.findAncestor(node, ts.isVariableDeclaration);
}

/** A name where it is used, and not where it is brought in or given. */
function isUse(name: ts.Identifier): boolean {
    const { parent } = name;
    if (ts.findAncestor(name, (one) => ts.isImportDeclaration(one) || ts.isTypeNode(one))) return false;
    const isItsOwnName = (ts.isFunctionDeclaration(parent) || ts.isMethodDeclaration(parent)
        || ts.isMethodSignature(parent) || ts.isVariableDeclaration(parent) || ts.isParameter(parent)
        || ts.isPropertyAssignment(parent) || ts.isPropertySignature(parent)) && parent.name === name;
    return !isItsOwnName;
}

/** The name as it is used: with a dot in front when it belongs to something, such as a store. */
function usedAs(name: ts.Identifier): string {
    const { parent } = name;
    const belongs = (ts.isPropertyAccessExpression(parent) && parent.name === name) || ts.isBindingElement(parent);
    return belongs ? `.${name.text}` : name.text;
}

/**
 * Every save in a file. `handedOn` names the functions that leave it to the one
 * who asked to say so, as they are used: using one of those is a save too.
 */
export function savesIn(text: string, handedOn: string[]): SaveFound[] {
    const file = ts.createSourceFile('file.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const uses: ts.Identifier[] = [];
    const visit = (node: ts.Node): void => {
        if (ts.isIdentifier(node) && isUse(node)) uses.push(node);
        ts.forEachChild(node, visit);
    };
    visit(file);

    const isSaid = (node: ts.Node, asked: ts.Node[] = []): boolean => {
        const insideSaying = ts.findAncestor(node, (one) =>
            ts.isCallExpression(one.parent ?? file)
            && (one.parent as ts.CallExpression).arguments[0] === one
            && (one.parent as ts.CallExpression).expression.getText() === 'savedOrSaid');
        if (insideSaying) return true;

        // Not there itself, so every use of its function has to be.
        const around = functionAround(node);
        if (!around || !ts.isFunctionDeclaration(around) || !around.name || asked.includes(around)) return false;
        if (around.modifiers?.some((one) => one.kind === ts.SyntaxKind.ExportKeyword)) return false;
        const usesOfIt = uses.filter((one) => one.text === around.name?.text);
        return usesOfIt.length > 0 && usesOfIt.every((one) => isSaid(one, [...asked, around]));
    };

    return uses
        .filter((one) => [...STORAGE_SAVES, ...handedOn].includes(usedAs(one)))
        .map((one) => ({ inside: functionAround(one)?.name?.getText() ?? '', said: isSaid(one) }));
}
