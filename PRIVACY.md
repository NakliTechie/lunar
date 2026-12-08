# Privacy

Lunar (website) and Lunar Pad (iPhone, iPad and Android apps). Last updated 8 December 2026.
The same policy is published as [privacy.html](privacy.html).

**Lunar Pad collects nothing about you.** There is no account, no sign-in, no server, no analytics,
no advertising and no tracking. Nothing you log is sent to me or to anyone else.

## What the app stores, and where

The days you log and your settings stay on your device, in the app's private storage, encrypted
with AES-256-GCM under a key derived from your passphrase (PBKDF2-SHA256, 600,000 rounds) by your
device's own cryptography. The passphrase is never stored. Without a passphrase the data is still
scrambled on disk, but anyone who can open the app on your unlocked phone can read it. Deleting the
app, or "Delete all data" in Settings, removes everything. A forgotten passphrase cannot be
recovered by anyone.

## Backups

The app never backs data up by itself. The Android app opts out of Google cloud backup and
device-to-device transfer. On iPhone and iPad, your own device backup (iCloud or a computer), if
turned on, may include the app's encrypted storage. Saved backups and plaintext exports go to the
share sheet, and you choose where they go.

## Imports, printing, network

Imports from Apple Health, Flo and Clue are parsed on the device. The clinician summary is built on
the device and sent to the system print sheet. The mobile apps make no network requests; the
Android app does not request internet permission.

## Not a medical device

Predictions are estimates from your own past cycles, not contraception and not medical advice.

## Purchases

Apple or Google handle payment. Their sales reports do not identify you.

## Contact

support@naklitechie.com
