// The Save messages: what a Save says when it cannot save, each written once
// and read by every page whose Save has the same reason to stop. The words
// are Patrick's approved ones. The Edit page and a day of one's own on the
// Holidays page each read the typed-date one and the one for a missing name;
// Save date on the Holidays pages reads the typed-date one; and Settings
// reads the one for the person's own name.

import { Alert, Keyboard } from 'react-native';

/**
 * The typed date is not a real one, the same wherever a date is typed. It
 * closes the keyboard itself, so the red outline it speaks of is always
 * showing.
 */
export function warnTypedDateNotReal(): void {
    Keyboard.dismiss();
    Alert.alert('Check Date', 'The typed date is not a real one. Fix the box outlined in red, then save.');
}

/** The thing being saved has no name. */
export function warnNameMissing(): void {
    Alert.alert('Missing Name', 'Please enter a name.');
}

/** The person's own name, on Settings, is empty. */
export function warnYourNameMissing(): void {
    Alert.alert('Missing Name', 'Please enter your name.');
}
