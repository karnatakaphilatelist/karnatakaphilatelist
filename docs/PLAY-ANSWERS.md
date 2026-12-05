# Google Play Console: draft answers

Written from the code and the privacy policy on the date below. Re-check each answer against Play Console's
current wording before you submit; Google changes the forms. If the app changes, update this file.

Prepared 3 November 2026. App id `app.vinvi.philatrail`, name Philatrail.

## Set up your app

| Form | Answer |
| --- | --- |
| Privacy policy | `<site>/privacy` |
| App access | Not restricted: browsing, the map and stamping work without signing in. Signing in only syncs the passport across devices. |
| Ads | No ads |
| Target audience | Not designed for children. Choose 13+ (or 18+ if you prefer a stricter answer). |
| Content rating | No violence, sexual content, gambling or user-to-user chat. Users can add notes and photos, and can make a visit's note and photo Public, which shows them (with the author's display name and avatar) to other people. Answer **Yes** to "does the app contain user-generated content". It is not chat. Every public note has an in-app Report button; reports hide the note from the reporter and, at three reports, from everyone. Reports are reviewed via the `note_reports` table. Expect a rating of 12+/Teen equivalents because of UGC; answer the questionnaire honestly. |
| Government apps | Not a government app. Independent; says so in the app and in the store text. |
| Financial, health, news | None apply |
| Account deletion | Yes: Account > Delete my account (in-app). Give the same steps as the web URL if Play asks for one. |

## Data safety

**Is data collected or shared?** Collected: yes. Shared with third parties for their own use: no (service
providers only: Supabase for storage, Google for sign-in).

**Encrypted in transit:** yes (HTTPS). **Users can request deletion:** yes (in the app).

| Data type | Collected | Why | Optional | Notes |
| --- | --- | --- | --- | --- |
| Email address | Yes | Account management | Yes (guests need none) | Only after sign-in |
| Name | Yes | Account management | Yes | Only from Google sign-in |
| Profile photo / user ID | Yes | Account management | Yes | Google sign-in photo, account id |
| Photos | Yes | App functionality (stamp photos) | Yes | Private by default; shown to others only if the user marks the visit Public |
| Other user content (notes, visit dates) | Yes | App functionality | Yes | Private by default; shown to others only if the user marks the visit Public |
| Name and profile photo (shown with public notes) | Yes | App functionality | Yes | Shown next to a public note |
| Approximate or precise location | Processed on device only | App functionality ("Near me", optional nearby stamp alerts in the background) | Yes | Not sent to the server or stored, per the privacy policy. Play counts data that leaves the device as "collected"; this does not leave it, so answer "not collected". Confirm this stays true. |
| App activity (pages viewed, actions) | Yes while the Capacitor build is live | Analytics | Yes | Google Analytics, per the privacy policy; no name, email, notes or photos are sent. Not shared for advertising. Drop this row only after the Flutter app (which has no analytics) fully replaces the Capacitor build. |
| Ads ids, diagnostics | No | n/a | n/a | No ad SDKs |

Declared permissions in the Android app: internet, approximate and precise location (Near me), background
location (optional nearby stamp alerts, with a foreground-service notification), notifications, camera (stamp
photo). Each is requested at the moment of use, after an in-app explanation for location.

**Background location:** Play needs the "Permissions declaration" form: say the feature is optional nearby
stamp alerts, location stays on the device, and attach a short screen recording of the in-app location
explanation sheet and the alert. If you would rather skip the review for this release, remove
ACCESS_BACKGROUND_LOCATION from the Flutter manifest and the alerts only work while the app is open.

## Store listing

Use the copy in `docs/STORE.md`. Graphics are in `store/graphics`. Phone screenshots in `store/android` still
show the old design and name; retake them from the emulator (it has real map tiles).

## Closed testing (if your account type requires it)

Recruit about 12 testers from the philately community now. They must opt in and stay opted in for the full
period Console shows. Keep a list of their emails ready.
