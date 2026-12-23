// The app's settings live in app.json. This file changes only what the test
// clock build needs: its own name, app id and link scheme, so it sits beside
// the real app on the phone with its own data, and the one fact the app reads
// in constants/build-variant.ts. The switch is the build variable
// APP_VARIANT, set by the testclock profile in eas.json and by nothing else.

const testClock = process.env.APP_VARIANT === 'testclock';

module.exports = ({ config }) => (testClock
    ? {
        ...config,
        name: 'Reminders Test',
        scheme: 'elderlyassistant-test',
        ios: { ...config.ios, bundleIdentifier: 'com.molliedog.ElderlyAssistant.test' },
        android: { ...config.android, package: 'com.molliedog.ElderlyAssistant.test' },
        extra: { ...config.extra, testClock: true },
    }
    : config);
