# App Store metadata draft

- Bundle ID: `com.raedouerfelli.mkhayakh`
- Version: 1.0.0
- Primary category: Health & Fitness
- Price: Free
- Copyright: 2026 Raed Ouerfelli
- Languages: Arabic (Tunisian darija), French, English. Localized texts: `ar/listing.md`, `fr/listing.md`, `en/listing.md`.
- Public support email: **contact@ouerfelli-raed.com** (D-034). Instagram remains available as an alternative.
- App Store Connect record created 2026-11-19: Apple ID `6836800678`, SKU `mkhayakh-ios`, primary language Arabic. No submission or public Pages deployment yet. URLs below are planned destinations; verify they are live before submitting.

| Language | Support URL | Privacy URL | Marketing URL |
|---|---|---|---|
| Arabic | https://ouerf-man.github.io/mkhayakh/support/ | https://ouerf-man.github.io/mkhayakh/privacy/ | https://ouerf-man.github.io/mkhayakh/ |
| French | https://ouerf-man.github.io/mkhayakh/fr/support/ | https://ouerf-man.github.io/mkhayakh/fr/privacy/ | https://ouerf-man.github.io/mkhayakh/fr/ |
| English | https://ouerf-man.github.io/mkhayakh/en/support/ | https://ouerf-man.github.io/mkhayakh/en/privacy/ | https://ouerf-man.github.io/mkhayakh/en/ |

## Age-rating questionnaire (D-034)

Use truthful answers, then retain **Apple’s calculated rating**. Do not force 4+. Likely global result: **9+ on OS 26+**, because Health or Wellness Topics is present. This is a preparation estimate, not an assigned rating. Apple determines older-OS and regional ratings separately. Recheck the current questionnaire when submitting.

| Descriptor | Prepared answer and rationale |
|---|---|
| Parental Controls | No; individual self-management, not a parent managing a child. |
| Age Assurance | No; no age-verification feature. |
| Unrestricted Web Access | No; no browser in the app. Specific source/support URLs open externally. |
| User-Generated Content | No; no distribution or feed of user content. |
| Social Media | No; measuring chosen apps and linking to a profile do not provide an in-app social feed. |
| Social Media Disabled Under 13 | Not applicable; there is no social media capability. |
| Messaging and Chat | No; no in-app messaging. External contact links open another service. |
| Advertising | No. |
| Health or Wellness Topics | **Yes**; self-care, breaks and lifestyle advice for reducing scrolling. |
| Medical or Treatment Information | None; no diagnosis, treatment instructions or management of a medical condition. Educational associations are cited, with no medical promises. |
| Profanity or Crude Humor | None; gentle optional teasing, no vulgar language, slurs or bodily-function jokes. Review all localized roasts before submission. |
| Horror/Fear Themes | None; playful tired/melting cartoon mascot, no frightening narrative. Confirm the submitted art/copy remains suitable. |
| Alcohol, Tobacco or Drug References | None. |
| Mature/Suggestive Themes; Sexual Content/Nudity; Graphic Sexual Content/Nudity | None for every descriptor. |
| Cartoon/Fantasy Violence; Realistic Violence; Prolonged Graphic/Sadistic Violence; Guns/Weapons | None for every descriptor; games involve symbols, numbers and colors, without combat. |
| Gambling; Simulated Gambling; Contests; Loot Boxes | None for every descriptor; no wagers, multiplayer rankings, competitions or purchases. Local game scores reward only nonredeemable HP. |

Not entered in Kids Category. A calculated age rating does not establish suitability or legal eligibility for individual Family Controls authorization; complete the real-device authorization gates for the intended audience.

## Submission details to complete later

Owner supplies the required App Review contact name and phone; use the approved support email where appropriate. Declare the app is **not a regulated medical device** in the applicable Health & Fitness status questions. Export-compliance answers must match the actual release binary; do not guess them from this draft.

Name/subtitle ≤30 code points, promo ≤170, description ≤4000; keywords ≤100 code points **and ≤100 UTF-8 bytes**. `npm run store:check` checks both keyword limits (Apple’s platform reference specifies bytes).

Primary references: [age descriptors and ratings](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions), [platform metadata and Support URL](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information), [regulated medical device status](https://developer.apple.com/help/app-store-connect/manage-app-information/provide-regulated-medical-device-information/). Verify applicable fields in App Store Connect at launch.
