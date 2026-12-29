# Connect submit — Daily Reminders

Written at #82-new, from the first store trip, then filled in with
the tester road from the same sitting. Apple’s missing-items list
names what is empty. It often does not open the box. This file is
the map. Use it instead of Apple’s directions.

There are two destinations. They look alike in Connect and they are
not the same.

**TestFlight** puts a copy on a teammate’s phone. That is how someone
tests. It does not go live on the store.

**App Store review** is Apple looking at the app for the listing.
After they approve, Patrick releases it himself. That is **manual
distribution**. The download is **free**. The $9.99 is a one-time
buy inside the app, after the app has counted one month. A version can sit in Waiting
for Review and still never appear on the store.

**The App Store waits for the whole run** (Patrick, 173-new). Builds go
to Patrick's phone and his testers through TestFlight. The App Store gets
a new version only once the app is stable and the Expo moves are done up
to 58, carrying all the fixes and all the Expo steps together.

The left-side heading **Waiting for Review** is the App Store queue.
It does not mean testers have the build, and straightening TestFlight
does not change that heading.

Ignore the missing-items list as a map. Read the heading on the page
you are actually on, then use the matching section below.

## Put 1.1 (128) on

Written 2026-12-04. The iPhone has 1.1.0, build 128. Build 126 was a
fix that was not put on the phone. Build 127 was a mistake. Under
iOS App, 1.0 says Ready for Distribution. That is the version on the
store. Leave it there. 1.1 says Prepare for Submission. That is the
page for this trip. The sections below this one are the first trip,
when the version stayed 1.0.

**Remove App is the wrong control.** It sits at the bottom of App
Information, under Additional Information, with View on App Store,
Transfer App, and Edit User Access. Choosing it gives the name Daily
Reminders to anyone else. Do not use it. Leave that page.

### The sidebar

On the Mac, open App Store Connect. Open Apps. Open Daily Reminders.

In the sidebar, find iOS App. A plus sign is beside it. The revision
is listed underneath. Do not open that row. Press the plus. A new
revision box comes up.

The revision in that box is **1.1.** Do not type 128 there. The
build number does not go in the revision box.

Enter the new revision number in that box. Connect then opens that
revision page. The page has steps that have to be finished before
review.

One step is to describe the changes. Patrick saved this text:

Reminders from your other pages show on Daily without buttons. Tap one to open its own page, and wait it or mark it done there. Waiting it leaves the old day and shows it on the day you chose, this time only. Its usual day does not change. When it is done, it leaves Daily.

The Daily picture is on the 1.1 page. The PNG was the right size,
1320 × 2868, and it had a transparent layer. Apple does not accept
that layer. In Preview, File, then Export, format JPEG. That JPEG
went on. The marks on the row “10:00 AM 1st Text” are there on
purpose.

### What is on the store page now

Moved here from the handoff at #164-new.

- Six light-theme page pictures that say Daily Reminders are on the
  version page, in the iPhone with Dynamic Island large-display slot,
  1320 × 2868.
- Promotional Text: It is a free one month trial period. Then it is
  $9.99 once.
- The in-app purchase id stays `com.molliedog.ElderlyAssistant.full`.
  Its display name and reference name are Daily Reminders. The picture
  under its Review Information is the saved screen of the notice with
  Daily Reminders. People who download the app never see that picture.
- Before 1.1 the store showed 1.0, build 100, and Apple would not take
  the in-app purchase on that revision.
- App Privacy on the store page reads "Data Not Collected. The developer
  does not collect any data from this app." Read from the public page on
  2026-12-29.
- The privacy link on the store page goes to
  `https://elyfont.com/privacy-policy.html`. That page is the Mystery Clues
  Track Sheet policy, and its first line says it covers that app only.
  Daily Reminders has no privacy page of its own, and the elyfont.com home
  page has no Daily Reminders links. Read on 2026-12-29.
- `https://elyfont.com/support.html`, also written for Mystery Clues Track
  Sheet, is on the store page as well. Which link carries it was not
  confirmed.
- The Paid Applications Schedule was accepted on 2026-10-17.
- Build numbers: 125 is what the project had reached before the 1.1
  load. 126 was a fix Patrick did not put on the phone. 127 was a
  mistake. 128 is 1.1.0 on the store. 129 is 1.2.0, on the iPhone from
  TestFlight, and stays off the store.

### Leave 1.0 where it is

1.0 says Ready for Distribution. Do not remove it from review. Do
not release it again. Do not use Remove App. It stays on the store
until 1.1 is approved and you release 1.1 yourself.

### The build card

Patrick saved this. Build **128** is on the 1.1 card. He submitted
1.1. It is fine. The status is Waiting for Review. Release stays
manual. When Apple approves it, he releases 1.1 himself. 1.0 stays
on the store until then.

Apple wrote on 2026-12-04. Delivery of 1.1.0, build 128, succeeded.
The letter says the app was built with the iOS 26 tools. Starting
April 2027, a new upload has to be built with the iOS 27 tools,
Xcode 27 or later. This build does not have to be replaced for that.

## Two Connect pages, and TestFlight

**App Information** holds the app’s identity: name, subtitle,
category, age rating, privacy URL, and this app’s DSA line.

**Prepare for Submission** is the 1.0 version page. It holds the
description, keywords, screenshots, support URL, marketing URL,
copyright, the **build card**, App Review contact, sign-in, and
review notes.

**TestFlight** is a third area. It is where testers are invited, and
where you confirm a binary exists and read its numbers. You do not
attach the store build from TestFlight. You do not invite testers
from Prepare for Submission.

## The journey, beginning to end

### 1. Build on the Mac and put it on your phone

In VS Code: Commit, then build, then submit.

The next upload, before April 2027, has to be built with the iOS 27
tools. This project is on Expo’s 54 set, and that set is built with
the iOS 26 tools. The 58 set is the one already built with the iOS 27
tools. Move to that set, then make the build. Do not switch only the
JSON. Build 128 stays in review.

    eas build --platform ios --profile production

Yes, yes.

    eas submit --platform ios --profile production

Yes, yes, check the build name, yes.

Wait until TestFlight on your iPhone has the new load, and prove it
there.

**The test clock build**, Reminders Test, is a second app with its own
id. It has its own profile, and it is installed from the build page's
link on the phone; there is no submit and no TestFlight for it:

    eas build --platform ios --profile testclock

The first build for the new id makes the id's credentials, which needs
the tool to be let in at Apple; the production build reuses credentials
already made and never signs in. The tool is let in with a team key from
App Store Connect, not with the Apple ID: the Apple ID sign-in has failed
since 2026-12-23, when Apple changed it (expo/eas-cli issue 5193), with
"Authentication with Apple Developer Portal failed! The first argument
must be of type string or an instance of Buffer, ArrayBuffer, or Array
or an Array-like Object. Received undefined", and the fix comes as a new
release of the tool. The key door was proposed from the tool's code and
taken on 2026-12-26. It carries every step of the build: registering the
new id, reusing the distribution certificate, and making the ad hoc
profile. Only TestFlight, a store upload and a push key still need the
Apple ID, and the push key question is off in `eas.json`.

The key is a Team Key named EAS build, with Admin access, made on
2026-12-26 on the App Store Connect API page under Users and Access,
Integrations, after Request Access on that page was granted. Its file is
`/Users/patsmactop/Downloads/AuthKey_GZYZTNVXBC.p8`; Apple allows that
download once, so the file is kept, and it never goes in the project,
which ignores `*.p8`. The other key on that page, named [Expo] EAS
Submit, is Expo's, made for the store upload; its file is on Expo's
servers and cannot be downloaded again. The Issuer ID belongs to the
team, not to a key. The iPhone is registered with Expo as a test device,
so the build does not ask to register it.

The build, from the project folder, one line at a time; the export lines
last for that Terminal window only:

    cd /Users/patsmactop/Projects/elderlyassistant
    export EXPO_ASC_API_KEY_PATH=/Users/patsmactop/Downloads/AuthKey_GZYZTNVXBC.p8
    export EXPO_ASC_KEY_ID=GZYZTNVXBC
    export EXPO_ASC_ISSUER_ID=de4ef7c2-d8e0-4562-98ac-74cf01e8d1cf
    export EXPO_APPLE_TEAM_ID=5GFDAV8L38
    export EXPO_APPLE_TEAM_TYPE=INDIVIDUAL
    npx eas-cli@latest build --platform ios --profile testclock

Its questions, in order: install the newest tool, y; reuse this
distribution certificate, yes; select devices for the ad hoc build, the
iPhone already marked, return. The install link comes at the end. The
installed tool is 18.6.0 and belongs to the Mac's administrator, so
`npm install -g eas-cli` needs `sudo` in front of it; the npx line needs
neither.

This first trip used the #82-new load. **72** was the build on the
phone and the one sent to App Store review. **73** was truncated.
**74** is the next binary. For teammates, **72** or **74** is the
same app. The only difference is that **74** turns iPad off. iPad
off matters for Connect’s screenshot slots, not for their test.

A truncated build still consumes a number. The next finished binary
is not the number you cancelled.

Control-C on the Mac only stops the terminal. If Expo’s site already
shows a build running, cancel it there too, or it can still use a
credit.

### 2. Read the two numbers

The marketing version is **1.1** (the binary is **1.1.0** in the
project). The build is a second number, usually in parentheses, like
**1.0 (72)** or **1.0 (74)**.

The surest copy is the iPhone. Open TestFlight, tap this app, and
read the number in parentheses under the version.

On Connect’s TestFlight page, click the **1.0.0** (or **1.0**) row
to see the build rows underneath. If you only see the version and
nothing in parentheses, you are still on the version, not a build.

If that TestFlight row is yellow for Missing Compliance, open it and
answer encryption there: only Apple’s HTTPS, no document to upload.
The app already declares that in `app.json`.

### 3. Put teammates on TestFlight

This is the tester destination. Do it here, not on Prepare for
Submission, and not by pressing Add for Review.

Internal Testing is not an invite box. It only lists people who
already exist under **Users and Access**. If you add yourself, you
are the only name, and it will not let you type someone new.

To put a person on the Apple developer team, leave TestFlight. Open
**Users and Access** at the top of Connect, invite their Apple ID
email, wait until they accept, then they appear in Internal Testing.

If they only need the app on their phone, and should not be inside
the developer account, that is **TestFlight → External Testing**.
That group is where you type an email.

Adding testers does not attach a build. The group can have people
and still say **No Builds Available**.

First open **TestFlight**, then **Test Information** (same TestFlight
area, not the group). Fill the feedback email and a short beta
description, then Save. The store description at the bottom of this
file is the paste for that box. External groups will not see builds
until that page is filled.

Then open **TestFlight → iOS**, open the **72** or **74** row, and
add this external group from that build. The group page is a poor
place to attach a binary. Its picker often says No Builds Available
even when a build exists.

Until Apple clears that build for **external** TestFlight, the
teammates’ phones will also show nothing. That wait is Beta App
Review. It is not the App Store heading on the left. Internal testers
on the Apple team do not wait on that beta review.

### 4. App Information

This section begins the store road. Open **Distribution**, then
**App Information**. Save at the top after you change anything on
this page. Add for Review will not trust an unsaved choice.

Fill:

- Name: **Daily Reminders**
- Subtitle: **Memory Assist reminders**
- Primary category: **Productivity**. The word “Primary” on the
  closed menu is a placeholder, not a choice already made. Open it
  and pick Productivity. Lifestyle is the wrong neighborhood.
- Leave a second category blank.
- Content rights: this app does not contain, show, or access other
  people’s content.
- License: Apple’s standard agreement.
- Age rating: leave the extra capability boxes unmarked. Content
  frequencies none. Not medical treatment. Not Made for Kids.
  Social media: No. Expect **4+**.
- Privacy Policy URL: its own field on this page. It is not the
  Marketing URL. Apple needs a working public page. The text for
  this app has not been written yet, so this box cannot be finished
  until that page exists.
- Digital Services Act: already **Active** under **Business** at
  the top of Connect, and this account is **not a trader**. Do not
  fill the name-and-address form. That form publishes personal
  details and is the trader path. If App Information → App Store
  Regulations and Permits → Digital Services Act → Edit is that
  name form, leave it. The in-app “Complete compliance
  requirements” link can dump you on the same form. Do not use it.

Skip:

- App Encryption Documentation: no file to upload. If Connect asks
  the encryption question, the answer is only Apple’s HTTPS.
- Korea, China, Vietnam extra fields, unless you are deliberately
  selling there.
- Regulated medical device: this is not one.
- Custom license, App Clips, Game Center, ads. The $9.99 buy
  inside the app is not on this skip list.

Pricing, if it is not already set:

- Download price: **free**.
- The $9.99 is once, inside the app, after one month counted by the
  app. The design is **The free month** in
  `docs/designed-implementation.md`.
- Availability: the countries you want.
- Version release: **manual**.

### 5. Prepare for Submission

The first trip kept the version at 1.0. The trip that puts build 128
on the store is the section above, and that version is 1.1.

This is the 1.0 version page, a different activity from TestFlight.
The **1.0 (72)** in the title is the version name. That is not an
attached binary. Scroll to the **Build** section. You want a **build
card** you could remove. If you only have the title and no card,
press **+** there, pick the build, confirm it, then **Save**.

Do not type `1.0 (72)` into the Version box. Version stays **1.0**.
The build number belongs only under Build.

This first submit attached **72**. **74** is the later iPhone-only
binary. Testers may use either. For the store, the build on the
card is the one Apple reviews. The left-side heading follows that
card, not the TestFlight group.

Fill on this same page:

- Description: the six paragraphs at the bottom of this file.
- Keywords, no spaces after the commas, 99 of 100 characters:

      daily,weekly,monthly,quarterly,yearly,appointment,birthday,medication,calendar,checklist,alarm,task

  Name and subtitle already cover remember, memory, assist, and
  reminders, so those words stay out.

- Support URL: a working page people can open. There is none for
  this app yet.
- Marketing URL: leave blank. The privacy policy does not go here.
- Copyright: your name and the year.
- App Review Information, further down, under Contact Information:
  your name, email, and phone as **+1** then the number. This is so
  a reviewer can call if the review gets stuck. It is not shown on
  the store page. It is not the DSA trader form. The missing-items
  list names the phone and does not open this box. Scroll to it.
- Sign-in: none. This app has no account.
- Review notes: it is a personal reminder app, nothing to log in to.
- What’s New: skip on a first version.
- Screenshots: Apple uses the same slots for review and for the
  store page. Add for Review will not go through without them.
  Three iPhone shots were supplied on this trip. Connect also asked
  for iPad shots because **72** declared iPad. That was
  `supportsTablet` in `app.json`, Expo’s default, not a choice made
  in Connect. **74** turns iPad off. Do not spend an extra EAS
  credit only to drop iPad; that change waits for a build you were
  already going to pay for. To send **72** without a new credit,
  fill the iPad slots from the Mac Simulator.

Then **Save**.

### 6. Add for Review

This is the full store review. It is not how a teammate gets the
app. Press **Add for Review** only after App Information and
Prepare for Submission have been saved.

If it says you must choose a build, look at the Build **card**, not
the title. If it says you must choose a primary category, go back to
App Information, open the category menu, pick **Productivity**, and
Save. The placeholder fooled this sitting.

**Submit for Review** only when the version has a build card, the
description, review contact, screenshots, a working support URL, and
a working privacy URL. App Privacy data types also have to be
answered: only what the app actually uses (reminders on the phone,
notifications). Nothing is sold, and there are no ads.

If you want the App Store heading gone, cancel that submission on
the 1.0 version that says Waiting for Review, using **Cancel
Review**. That does not take a TestFlight build away from teammates.
If you leave it, manual release still means it will not go live on
its own.

### 7. After Apple approves

Do not let it go live by itself. Open the approved version and
release it by hand.

## Description to paste

This is a very serious reminder app that was designed by a retired engineer because he could not find one that could help him with aging memory.

This is a self contained personal reminder:

Daily is the ordinary reminder — 10:00, take your medication — and the standing list with no clock: did I take my vitamins? Have I texted my family? You tell it you did it, and when. Tomorrow it is still there. Whatever from the other pages belongs today shows there too.

Weekly, Monthly, Quarterly, and Yearly are how often a thing comes back. Quarterly can be every 30, 60, or 90 days, for things like a prescription. Appointments are one date, with reminders before. Birthdays come round each year.

The app tells you when something is due. When you open it, it tells you what you might have missed. You can snooze, skip this time, or mark it done. A backup file on your own phone keeps your lists. You can email me with problems or suggestions through the Feedback feature on Settings.

You can choose Light or Dark in Settings, whichever is easier on your eyes. You also can turn the phone on its side for viewing.

## Privacy page, a draft

A draft of a privacy page for Daily Reminders, for elyfont.com. Patrick has
not approved it. It is not on the site, and the site's pages are not in
this project; they are served from the `WWhiteWolf/mystery-tracker`
repository.

Each statement was checked against the app's code on the Mac, build 153, on
2026-12-29: the code reaches the internet nowhere and has no tracking, no
advertising and no sign-in; the alerts are set on the phone itself;
Feedback opens a Mail draft holding the five answers and the rating; Export
Backup makes a file and opens the phone's share screen; and the purchase
goes through Apple's own purchase part. The store has build 128, which was
not read, so each sentence is kept to what should hold for both.

Open in the draft, each his to say:

- The contact address at the end. The Mystery Clues page hides its address
  from programs, so the one he uses there was not seen.
- Whether the added paragraph says who else may see a log he is sent. It
  makes no promise that no one else does, because he brings a log to the
  Mac to have a fault found.
- Whether "Data Not Collected" can stand once the button exists. Apple's
  page on privacy answers does not settle it; what was read of that page is
  in `docs/designed-implementation.md` under **The App's log**.
- Whether the added paragraph names two more things the file holds by the
  build sheet: how far the phone's clock stands from world time, so the
  times in the file can be read as the person saw them; and what the phone
  answers about the app's notifications. The paragraph's "its settings" and
  "your app settings" already cover the reminders as they stand.

The page:

Daily Reminders — Privacy Policy

Last updated: December 29, 2026

This privacy policy covers the Daily Reminders app only.

Daily Reminders collects no personal data of any kind. There are no user accounts, no sign-in, no advertising, and no analytics or tracking of any kind built into the app. Everything you enter into the app — your name, your reminders, your notes and your settings — lives only on your own phone, in the app's own storage. Nothing the app stores is ever sent anywhere automatically.

Your reminders' alerts are set on your own phone and come from your own phone. They do not pass through any outside service.

If you choose Export Backup, the app makes a file holding what you have entered in the app and hands it to you to save or send wherever you choose. The app sends that file nowhere by itself.

After the free month, the app is paid for once, through the App Store. Apple handles the payment. The app and its developer never see your name, your card or your Apple account.

The one feature that reaches outside your phone is Feedback. If you choose to use it, the app opens your phone's own Mail app with a draft letter addressed to the app's developer. Nothing is sent unless you choose to send that email yourself. The letter holds only your answers to the form's questions and the rating you chose. As with any email you send, the developer sees the address you sent it from.

Daily Reminders does not share, sell or send any information to anyone.

If you have questions about this privacy policy, you can reach the developer at [address].

The paragraph to add when the button that sends the App's log reaches the
store, and not before:

Feedback also has a button that sends the developer the app's own record of what happened to your reminders and what the app did, so a fault can be found. It is sent only when you tap that button and then send the email yourself. Before it leaves your phone, the names of your reminders and the notes you typed are X-ed out. The record keeps each reminder's kind, its days and times, and its settings. Your phone's model, its system version, the app's version and your app settings are added. The record is used only to find and fix faults in the app.

## At the next store upload

Things to change on the store page when the next version goes up. Each
comes off this list once it is done.

- The Privacy Policy URL in App Information goes to the Mystery Clues
  Track Sheet page. Once Daily Reminders has a privacy page of its own on
  elyfont.com, that box takes the new page's address. The draft is under
  **Privacy page, a draft** above.

- The description on the store still says "The Bucket List is for
  someday, with no deadline." The page is off the app in every build after
  150. Paste the description above, which no longer has that sentence.
- The six page pictures: check whether one shows Home. If it does, it
  shows the Bucket List tile, and wants a new picture.

## Still blocking a store Submit, if you do this again from scratch

- A public privacy-policy page, and its URL in App Information.
- A public support page, and its URL on Prepare for Submission.
- App Privacy data types, when Connect asks them.
- iPhone screenshots. iPad screenshots only if that binary still
  declares iPad.
