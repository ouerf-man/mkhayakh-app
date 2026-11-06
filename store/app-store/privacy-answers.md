# App Privacy answers

App Store Connect → app → App Privacy → Data Collection: **No, we do not collect data from this app** → **Data Not Collected**. Draft for the verified release configuration; recheck the shipping dependencies and behavior before submission.

Apple treats processing confined to the device as outside “collection.” Screen Time thresholds, opaque app-selection tokens, history, HP, language/settings and game/break progress are local (MMKV and the App Group). No app backend, account, analytics, ad SDK, remote crash reporting or tracking SDK is configured. Development Metro traffic is not part of the shipping release.

| Apple category | Why no app collection |
|---|---|
| Contact Info | No name, email, phone number, address or other contact fields in the app. |
| Health & Fitness | No HealthKit or fitness sensors; HP is calculated locally, not uploaded health data. |
| Financial Info | No payment, credit or financial information requested. |
| Location | No location permission or location transmission. |
| Sensitive Info | No sensitive profile questions or biometric data. |
| Contacts | No address book access. |
| User Content | No mail, photo, audio or content uploads; gameplay stays local; support uses an external, user-chosen channel. |
| Browsing History | No embedded browser history or browsing telemetry. |
| Search History | No search service or uploaded searches. |
| Identifiers | No accounts, advertising IDs, device identifiers or tracking IDs sent off-device. |
| Purchases | No purchase system or purchase history. |
| Usage Data | App use, threshold counts, taps and game activity stay on-device. |
| Diagnostics | No crash, performance or other diagnostics sent by the app to us or an SDK. |
| Surroundings | No camera/environment scanning. |
| Body | No head/hand capture or body tracking. |
| Other Data | No other app data transmitted. |

Tracking: **No**. No App Tracking Transparency request. Data linked to identity: none collected. Cross-app app-selection/usage remains entirely local, not advertising tracking.

User-initiated email/Instagram support is separate from app telemetry: the user chooses what to send, and we receive that message. Do not describe voluntary correspondence as something we never receive. No app usage is attached automatically. GitHub Pages hosting may log visitor IPs for security; the public privacy pages explain this. Apple’s own platform processing is governed by Apple. Reassess the label if any data-upload feature or collecting SDK is added.

Reference: [Apple App Privacy Details](https://developer.apple.com/app-store/app-privacy-details/), especially the on-device processing and optional support-disclosure guidance. Complete the actual App Store Connect answers against the final binary before publishing the label.
