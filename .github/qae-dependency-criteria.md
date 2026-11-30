What every dependency update is held to. A pull request that changes only `package.json` and
`package-lock.json` is walked against this list by the QA workflow
(`.github/workflows/qae-explore.yml`), which reads it from the base branch.

## Acceptance criteria

- At 375 pixels wide, the home page shows its navigation behind a menu button and matches its mobile design reference [ref: home-mobile]
- The header's Portfolio menu lists its sections (Web Apps, Miscellaneous) with each post's title, and each opens the home page's story at that post (`/#banner-eyewear`), which shows its project images
- A visitor can send a message from the contact page: the form refuses a malformed email before sending, and a complete message is sent and confirmed
