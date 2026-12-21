// What a page is handed: the first value when there are several, yes, and
// the reminder kind a page is handed, or Daily when it is not one.

import { asParam, isYesParam, kindParamOf, YES_PARAM } from '../../modules/page-params.ts';
import { assertSame, test } from './runner.ts';

export function runPageParamTests(): void {
    test('A param is its value, and the first one when there are several', () => {
        assertSame(asParam('pills'), 'pills', 'one value');
        assertSame(asParam(['pills', 'walk']), 'pills', 'the first of several');
        assertSame(asParam(undefined), undefined, 'none handed');
    });

    test('A page handed yes reads it as yes, and nothing else as yes', () => {
        assertSame(isYesParam(YES_PARAM), true, 'yes');
        assertSame(isYesParam([YES_PARAM, 'other']), true, 'yes first of several');
        assertSame(isYesParam(undefined), false, 'none handed');
        assertSame(isYesParam(''), false, 'empty');
        assertSame(isYesParam('pills'), false, 'another word');
    });

    test('The kind a page is handed, or Daily when it is not one', () => {
        assertSame(kindParamOf('weekly'), 'weekly', 'a kind');
        assertSame(kindParamOf(['monthly', 'weekly']), 'monthly', 'the first of several');
        assertSame(kindParamOf('someday'), 'daily', 'not a kind');
        assertSame(kindParamOf(undefined), 'daily', 'none handed');
    });
}
