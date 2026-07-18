## Goal
Force every user who submits copyright-carrying content to affirm they own it or have permission, and store that affirmation as per-record evidence. This gives you a per-upload warranty on top of the Terms — the strongest practical defense against a copyright suit in Pakistan.

## Surfaces that get the checkbox
Three creation flows currently accept copyrightable content:
1. **Study material upload** (`materials.tsx`) — PDFs, notes, images
2. **Lecture creation** (`teach.lectures.tsx`) — recording/meeting URLs
3. **Course builder** (`teach.courses.new.*`) — course cover + lesson video URLs / lesson content

## Schema changes (one migration)
Add three columns to each of `materials`, `lectures`, `courses`:
- `ownership_confirmed boolean NOT NULL DEFAULT false`
- `ownership_confirmed_at timestamptz`
- `ownership_confirmation_text text` — snapshot of the exact wording the user agreed to (so wording changes later don't retroactively affect stored evidence)

Add matching RLS check on INSERT so a row cannot be created with `ownership_confirmed = false` — the DB, not just the UI, enforces it.

## UI changes
In each of the three forms, add a required checkbox above the submit button:

> **I confirm I own this content or have written permission from the rights-holder to share it here. I understand that uploading infringing material makes me solely liable under Sections 3A, 8, and 8A of the Terms.**

- Checkbox must be ticked before the submit button enables.
- On submit, the client sends `ownership_confirmed: true`, `ownership_confirmed_at: now()`, and the exact `ownership_confirmation_text` string as a snapshot.
- Small "Read Terms §8 (Copyright)" link next to the checkbox opens the same terms dialog from `/auth`, jumped to the copyright section.

## Non-goals for this task
- No public `/copyright` takedown page (deferred).
- No repeat-infringer strike counter (deferred).
- No changes to existing rows — they stay `ownership_confirmed = false` (historical), which is fine since the Terms already govern them retrospectively.

## Files touched
- New migration: add columns + tighten INSERT policies on `materials`, `lectures`, `courses`.
- `src/routes/_authenticated/materials.tsx` — add checkbox, send fields.
- `src/routes/_authenticated/teach.lectures.tsx` — add checkbox to the New Lecture dialog.
- `src/routes/_authenticated/teach.courses.new.*` — add checkbox on the Review/Publish step (covers the whole course including all lessons).
- New tiny helper `src/lib/ownership-confirmation.ts` exporting the current confirmation text constant so all three forms use the exact same wording that gets stored.

## Result
Every future infringing upload leaves a database record proving the uploader personally warranted ownership at a specific timestamp — direct evidence for Section 8A indemnity and for showing courts you acted as a diligent neutral intermediary.