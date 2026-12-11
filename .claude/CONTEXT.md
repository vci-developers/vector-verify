# VectorVerify

VectorVerify is the web-based review, annotation, and monitoring platform for
the VectorCam mosquito surveillance ecosystem. It transforms raw field data
collected by VHTs into validated, certified surveillance intelligence ready for
national health systems.

## Language

### Roles

**VHT (Village Health Team)**: A field data collector who captures mosquito
specimens and household survey data using the VectorCam mobile app. VHTs do not
access VectorVerify directly. _Avoid_: field worker, field team

**VCO (Vector Control Officer)**: An authorized expert (Access Level 3) who
performs both the Annotation and Review workflows in VectorVerify. _Avoid_:
Expert reviewer, annotator, program editor, supervisor

### Access & Authorization

**Whitelisted**: An account state (`user.isWhitelisted`) meaning a program
administrator has approved the user for VectorVerify access. A logged-in user
who is not yet whitelisted is _awaiting approval_ and can reach no feature page.
_Avoid_: Approved, enabled, active (distinct from `isActive`)

**Access Denial**: The single `/forbidden` page covers two distinct situations,
distinguished by a cosmetic `?reason=` param (UX only — real access control is
enforced server-side in each route's layout, never by this param):

- **Pending approval** (`reason=not-whitelisted`): logged-in but not yet
  whitelisted; no feature is reachable, so the only action is Logout.
- **No access** (default — no `reason` param): a whitelisted user who lacks the
  privilege for a specific feature (Annotation / Operations / Review); offered a
  link home (`/`) plus Logout as a fallback. Any unrecognized `reason` also
  falls through to this state.

_Avoid_: Forbidden (alone, ambiguous between the two reasons)

**View State**: The parameters that define what a dashboard page (Review,
Operations) is currently showing — active tab, date range, selected location,
species filter, geographical view. Carried in the URL as search params, so a
view is shareable, bookmarkable, and survives reload; a fresh navigation starts
from defaults. A param at its default value is omitted, so a bare `/review` or
`/operations` URL always means "the current defaults" — a bookmark taken without
touching a filter never freezes the month range that happened to be default the
day it was saved. Never stored in browser storage — view state carries no user
identity, and keeping it in `localStorage` is what let one user's view leak into
the next login on a shared device. Distinct from **ephemeral interaction state**
(expanded tree rows, a selected map marker), which lives in memory and resets on
refresh or filter change. _Avoid_: persisted UI state (obsolete — view state is
no longer persisted client-side), saved filters, preferences

### Landing Page

**Dashboard**: The `/` route, personalized per-user: renders one entry card per
feature the user's `UserPermissions` unlock (Review, Operations, Annotate — the
same three gates the sidebar nav uses), linking into that feature. A whitelisted
user with none of the three permissions sees an explicit empty state, not an
empty grid. v1 carries **no live stats** — cards are entry points only (icon,
title, one-line description); a per-feature stat (e.g. sites needing review,
pending annotation count) was considered and deliberately deferred because the
cheap-vs-derived cost differs per feature (Annotation's `annotationCounts` is
near-free but isn't user-scoped since the endpoint has no `annotatorId` filter;
Review's per-site state is a non-trivial client-side derivation via
`getSiteOverallReviewState`/`buildReviewSegments`; Operations has no single
unscoped number at all) — each is a candidate for its own follow-up ticket
rather than being bundled into the v1 launcher. Supersedes the "operational
command center" framing in `.claude/docs/web-app.md` §8 (older, aspirational PRD
language — summary metrics, trend views, flagged-record visibility — none of
which is in v1 scope). _Avoid_: command center, home page (say Dashboard)

### Workflows

**Annotation**: A task-based workflow in which a VCO labels mosquito specimens
(species, sex, abdomen status) to evaluate and improve ML model performance.
Distinct from Review. _Avoid_: Expert review, labeling

**Review**: A site-and-collection-cycle-scoped workflow in which a VCO validates
surveillance data quality and certifies it for submission to national health
systems. Distinct from Annotation. _Avoid_: Data review (ambiguous), QA

**Review Unit**: The atomic scope a VCO certifies or resolves conflicts within —
exactly one **Sentinel Site** paired with exactly one **Collection Cycle**. For
programs with no Collection Schedule (no cycles), the unit falls back to one
**Sentinel Site** paired with one **calendar month**. The Review date filter
(`startDate`/`endDate`) only selects which Cycles or months are _listed_; it
never widens a unit to span multiple Cycles or months. A VCO can never certify
or resolve a conflict across more than one Review Unit at a time. Mirrors the
**Sync Task** key (`collectionCycleId, siteId`). _Avoid_: site-month, period,
batch, the selected range (as a unit)

**View-Only Access**: A user-level state in which every part of Review is
visible but no Review write is possible — no certifying, conflict resolution,
prediction edits, cycle reassignment, or DHIS2 sync. Distinct from a **Fully
Reviewed** site, which is read-only because the data is finished, not because of
who is looking. Annotation is unaffected. Currently granted to every user of the
Kenya program; intended to move to a permission later. _Avoid_: locked, disabled
review, temporary read-only

### Core Entities

**Program**: The top-level organizational unit. All sites, users, sessions, and
forms belong to a program.

**Program Country**: The `country` field on a **Program** (`GET /programs`),
resolved by matching `programId`. Consumed **only** by the Geographical Summary
tab's map subtree — no other Operations tab, and no Review feature, reads it. It
does two independent jobs there: (1) for **legacy** Sites (`isLegacySite`, flat
district/village schema — see **Site**), it is appended as literal text into the
Nominatim geocoding query string (`buildLegacyLocationQuery`); hierarchical
Sites' query text never includes it. (2) For **every** Site regardless of
legacy/hierarchical, it is converted to an ISO alpha-2 country code and passed
to Nominatim as a `countrycodes` restriction (`MapNavigator`, `useSiteGeocode`),
narrowing every geocode search. Must never be hardcoded (the bug that motivated
this entry: the geocoding query text was hardcoded to `'Uganda'`, silently wrong
for every other program). Threaded via a scoped `CountryContext`
(`geographical-summary/context/country-context.tsx`) rather than props, since it
passes through map wrapper components (`SiteMap`, `DeviceMap`,
`GeocodedClusterMap`) that don't otherwise use it — see ADR-0007. _Avoid_:
country (bare, ambiguous with the unrelated `country: 'Uganda'` filter param
used elsewhere to detect legacy/Uganda programs, e.g.
`review-sites-list-page-client.tsx`'s `isUgandaProgram` check)

**Site**: A node in the program's location hierarchy (e.g. district → parish →
village). Sites form a tree via a self-referencing parent. _Avoid_: Location,
household

**Sentinel Site**: A site at the leaf of the location hierarchy where mosquito
collection actually occurs (`has_data = true`). The term is used in the web app
UI; the API calls these "leaf sites". _Avoid_: Leaf site (in UI-facing language)

**Collection Schedule**: The program-level pattern that governs how Collection
Cycles are generated. One active schedule per program at any time. Two modes:
`RECURRING` (auto-generates cycles at a fixed interval, e.g. every 2 months) and
`MANUAL` (cycles are created explicitly by an authorized user). Changing a
schedule ends the current one and starts a new one. _Avoid_: Cadence, frequency
setting

**Collection Cycle**: A concrete time window (startDate → endDate) generated
from a Collection Schedule, used to group Sessions for Review and reporting.
Replaces the default calendar-month grouping. Cycles are program-scoped — all
sites in a program share the same schedule. A session whose collection date
falls outside any cycle window can be manually re-assigned to an adjacent cycle
by a VCO during Review (the exception case). Note: adoption is not yet universal
— programs without a Collection Schedule, or sessions created before one was
established, produce sessions with no cycle assignment. _Avoid_: Reporting
period, month (when a custom cycle is in use)

**Timezone**: The IANA timezone name (e.g. `Africa/Kampala`) used to display
Session collection dates and Collection Cycle windows in the region where
collection happened — never the reviewer's browser timezone. Owned by the
**Collection Schedule** and denormalized onto every **Collection Cycle** it
generates. Because a Schedule is program-scoped with only one active per program
(and all a program's sites share it), **a Site is governed by exactly one
timezone at a time** — a single Site whose Sessions span two timezones is a data
error, not a valid state. The value is unvalidated free text on the backend and
may be `null` (cycles predating the column, or schedules with no timezone); the
web app falls back to UTC for display when it is `null`. Timezone is
**display-only**: which Cycle a Session belongs to is decided by the backend as
a raw instant comparison (`cycle.startDate <= collectionDate < cycle.endDate`)
and is timezone-independent — the frontend timezone can never move a Session
between Cycles, only change the calendar day a `collectionDate` is _rendered_
as. (The backend exposes no get-single-cycle endpoint and Sessions carry no
timezone of their own — it lives only on the Cycle.) _Avoid_: browser timezone,
local time, offset

**Session**: A single field data collection event at a site, conducted by a VHT
using the VectorCam mobile app. Only sessions of type `SURVEILLANCE` enter the
Review workflow. `collectionCycleId` is nullable — sessions from programs
without a Collection Schedule, or created before a schedule was established,
have no cycle. _Avoid_: Submission, collection event

**Session State**: The lifecycle stage of a Session. In order: `NEEDS_REVIEW` →
`IN_REVIEW` → `CERTIFIED` → `SUBMITTED`. `NOT_APPLICABLE` is set on
non-surveillance sessions (type `CALIBRATION`, `PRACTICE`, `DATA_COLLECTION`)
that never enter the Review workflow. _Avoid_: `IN_PROGRESS` (used loosely in
tickets to mean `IN_REVIEW` — there is no `IN_PROGRESS` state).

**Site Review State**: The single state badge shown on a Sentinel Site row in
the Review sites list, derived per Review Segment by `getSiteOverallReviewState`
as the **most severe unresolved** state across that site's sessions in the
segment — the first non-zero count walking
`NEEDS_REVIEW → IN_REVIEW → CERTIFIED → SUBMITTED`. So one un-reviewed session
drags a mostly-certified site back to **Needs Review**; **Certified** means
"nothing left to review here, not yet fully in DHIS2"; **Submitted** means fully
shipped. A site with no sessions in the segment has no Site Review State (shows
"No Sessions"). This derived value — not the individual session counts — is what
the **State filter** matches against. _Avoid_: site status, badge state.

**State Filter**: A Review sites-list filter (multi-select, empty = show all,
mirroring the Collection Cycle picker) over the four **Site Review State**
values. It **defaults to `NEEDS_REVIEW` selected** — the filter is active on
first paint and re-seeds to `NEEDS_REVIEW` on every
location/start-month/end-month change (`resetFilters`), because surfacing what
needs a VCO's attention is the resting state of Review, not a one-time greeting.
Empty (show all) stays reachable by deselecting, but it is an escape hatch that
never survives a location/month change. A Sentinel Site row is shown when its
Site Review State is in the selected set; no-session rows are hidden whenever
any state is selected. Because the default is non-empty, a clean location
(nothing needs review) lands directly on "No sites match filter" / "Showing 0 of
N" rather than the full list — that is the intended signal, not a regression.
Filtering hides non-matching leaf rows and prunes location groups that end up
with zero matching leaves; it never hides a **Collection Cycle** segment (an
emptied cycle still renders, so its count badge can report a zero). Group
coverage stats (visited/ total and the %/tint) stay **filter-blind** — they
measure collection coverage of the location, a fixed property, not the filtered
subset. To keep coverage filter-blind, the site hierarchy always receives the
**full** `sites` array (coverage denominators walk the full tree) and a separate
`visibleSiteIds` set threaded to the leaf rows decides which rows render — the
hierarchy must never be handed a pre-filtered `sites` array, because its group
coverage counts are derived from whatever array it is given. _Avoid_: status
filter; pre-filtering `sites` before the hierarchy (collapses coverage
denominators to the visible subset, e.g. 2-of-2-100% instead of 2-of-20-25%).

**Filtered-Sites Count Badge**: The "Showing X of \<total\> sites" badge on a
segment header in the Review sites list. Renders on **any** segment header —
Collection Cycle **or** calendar month — because both segment kinds share one
header component. Shown **only while the State Filter is active** — which, since
the filter **defaults to `NEEDS_REVIEW`**, means it is present on first paint; a
badge on landing is expected, not the "no filter active" case the _Avoid_ note
below warns against. `X` = Sentinel Site rows currently visible in that segment
under the filter (filter-aware numerator); `total` = every Sentinel Site (leaf
site) in the selected location, counted **structurally** — the same leaf
definition the group coverage badge uses, so the header `total` and the group
`total`s reconcile. Legacy/Uganda: the `sites` array is already leaf-level (each
row is a full house), so `total` = `sites.length`. Hierarchical/non-Uganda:
`sites` flattens every tree level together, so the leaves are the rows nobody
points to as a `parentId` — `sites.filter(s => !parentIds.has(s.siteId))`. This
is a **wider, location-spanning** denominator than the group "of Y" (which
counts leaves under one group), independent of the segment, never shrinks with
the filter. Per-segment display, never aggregated across segments. Follows the
Gmail/GOV.UK "X of Y" convention: numerator moves, denominator holds still.
_Avoid_: showing it at 25-of-25 when no filter is active; a filter-relative
denominator; using `hasData` for `total` (that counts only ever-visited leaves,
so it undercounts the never-visited "No sessions" rows the list still renders,
and disagrees with the structural group totals).

**Session Unit**: A repeated collection sub-unit within a single Session (e.g. a
trap or room visited within one household visit), fetched via
`GET /sessions/{id}/units`. Carries only
`{ id, sessionId, frontendId, unitOrder }` — it has **no intrinsic semantic
identity fields**. The mobile app guarantees distinct units within one Session.
Session Units exist only under **Dynamic Form** programs (legacy/surveillance
programs have none). _Avoid_: sub-session, repeat, group

**Household**: In Kenya, the household one Session visits — one Session is one
Household. Labelled in Review by the session's `assign_this_household_a_number`
answer, falling back to the session ID. Kenya Review lists Households in session
order (creation order, as the backend returns them). _Avoid_: house (Uganda
legacy site level), session (in UI copy)

**Collection Location**: In Kenya, the Session Unit's place of collection
(Indoors, Outdoors, Animal Shelter), read from the unit's
`isUnitIdentityComponent` answer. Specimens without a `sessionUnitId` have no
Collection Location and are labelled by Household only. _Avoid_: trap, room

**Form Mode**: Which form system a Program uses — **exclusive per program**.
**Surveillance Form** (legacy, e.g. Uganda): a fixed-schema form
(`GET /sessions/{id}/surveillance-form`) with a hardcoded field set. **Dynamic
Form**: a versioned, admin-defined question set
(`GET /programs/{id}/forms/current`); answers via
`GET /sessions/{id}/forms/answers`. Mode is detected by the current-form
endpoint — `not_found` ⇒ Surveillance/legacy — **never by hardcoding country**.
A program is in exactly one mode at a time. _Avoid_: custom form, legacy vs new
(when precision matters)

**Multi-select Answer**: A Dynamic Form answer holding a list of chosen options
(e.g. `['Indoors', 'Outdoors']`), stored as a list, never as joined text.
Prerequisites test membership with `contains`. _Avoid_: comma-separated value

**Form Answer Scope**: A Dynamic Form question's `answerScope`, either `SESSION`
(one answer per Session) or `SESSION_UNIT` (one answer per Session Unit).
Determines which target ids a **Metadata Conflict** resolves against —
`sessionIds` for `SESSION`, `sessionUnitIds` for `SESSION_UNIT`.

**Unit Identity**: The set of a Session Unit's `SESSION_UNIT`-scoped answers
whose question is flagged `isUnitIdentityComponent: true`. Their combined values
**identify** the unit and are used to match the "same" unit across Sessions in a
Review Unit (group by the identity-value tuple). Identity components are shown
as the unit's **header/title**, never as resolvable conflict rows. Non-identity
`SESSION_UNIT` answers are the resolvable rows. _Avoid_: unit key, unit name

**Metadata Conflict**: A field/question that holds differing values across the
Sessions (or matched Session Units) of one **Review Unit**, which a VCO must
resolve to a single agreed value before Certification, via
`POST /sessions/conflicts/resolve`. `SESSION`-scoped conflicts (core session
fields, surveillance-form fields, session-scoped dynamic answers) resolve with
`sessionIds`; `SESSION_UNIT`-scoped conflicts resolve with `sessionUnitIds`, one
call per **Unit Identity** group. _Avoid_: discrepancy, mismatch

**Missing Surveillance Form**: A Surveillance-mode Session in a **Review Unit**
that has no surveillance form while at least one sibling Session does. Such
Sessions are **excluded from resolution** — values saved during Metadata Review
do not apply to them — but they do **not block** the Review flow. The remedy is
**out-of-band**: the VCO follows up with the VHT/field team to get the form
submitted before certifying. UI treats this as a warning (amber), never an
error, and the notice states that follow-up action. _Avoid_: error, blocked
session

**Metadata Review Field Options**: The fixed value list a **Metadata Conflict**
row's resolution control is constrained to, for the four Session/Surveillance
Form fields whose real-world values form a small, closed set even though their
API/DB type is unconstrained free text (`z.string()`/`varchar`): **Collector
Title** and **Collection Method** (`SESSION_FIELDS`, every program — these live
on the `Session` object itself, not inside either form system, so they are not
Form-Mode-dependent) and **LLIN Type** and **LLIN Brand**
(`SURVEILLANCE_FORM_FIELDS`, Surveillance Form programs only — Uganda today, but
gated implicitly by Form Mode rather than an explicit country check, since these
fields only exist inside the Surveillance Form at all). Each list is a hardcoded
`z.enum([...])` living beside its field's own schema (`session-schema.ts`,
`surveillance-form-schema.ts`) — mirroring `irsInsecticideSchema`/`genusSchema`
— **not** wired into `sessionSchema`/`surveillanceFormSchema` themselves, since
those must keep accepting whatever free-text a session actually stored (legacy
or malformed values like a bare `"fgh"` are real, observed data). LLIN Type's 5
values and LLIN Brand's 21 values match the mobile app's own option lists
spelling-for-spelling (e.g. `Pyrethroid Only`, `OLYSET Plus`), since those are
the exact strings stored on prod. They mirror Uganda's official DHIS2 "MAL 001"
malaria surveillance form (`MAL 001-ER17`/`ER28`); the backend's
`dhis2-mapping.service.ts` matches them case-insensitively and silently fails to
map any stored value outside this list, so constraining the dropdown to it is a
correctness fix, not just a UI change. Collector Title's 3 values and Collection
Method's 4 values have no such backend mapping to anchor them; they match the
mobile app's `CollectorTitleOption`/`CollectionMethodOption` lists. Collection
Method's `Other` is typeable, as in the app: choosing it reveals a text box, the
value is stored as `Other <text>` (e.g. `Other VC`), and a blank `Other` blocks
saving. LLIN Type/Brand's `Other` is a plain value (matching the MAL 001 form),
and Collector Title has no `Other`: a row whose current value isn't one of its 3
options is a resolvable conflict a VCO must correct to a valid value, not a case
to be preserved. When a row's current/conflicting value doesn't match any
option, the resolution control (a `Select`) simply shows its placeholder rather
than the stale value — the per-session table cells above it still show the
actual stored value, so nothing is hidden, only unselectable. _Avoid_: making
these fields free text again to "preserve" out-of-list legacy values (defeats
the point); adding a backend-configurable options list for these four fields.

**Certification**: The act of a VCO marking a reviewed session as complete and
ready for DHIS2 submission. Sets state to `CERTIFIED`. _Avoid_: Approval,
sign-off

**Submission**: The act of a user manually triggering the DHIS2 sync for a
site's certified sessions. Distinct from Certification — Certification is a
review decision; Submission is the export action. Submission is **asynchronous**
and **per-site**: the user starts it, the backend runs a **Sync Task** to
completion on AWS, and `SUBMITTED` state is reached only when that task reports
`completed` (not at task creation). _Avoid_: Export, sync, upload

**Sync Task**: The asynchronous backend job that carries out one **Submission**.
A Sync Task is keyed by exactly one `(collectionCycleId, siteId)` pair — data is
always submitted one site at a time, never batched. It is started with
`POST /dhis2/sync`, which returns a `taskId` immediately; the frontend then
polls `GET /dhis2/sync?collectionCycleId&siteId` for status. The backend owns
the task end-to-end and persists it, so any VCO can observe tasks started by
others. A Sync Task moves through `pending` → `running` → `completed` | `failed`
| `timed_out` (work is capped at 300s before `timed_out`). _Avoid_: Job (the
original investigation used `sync-jobs`; the shipped API uses task/`taskId`)

Re-submission of a `completed` site is intentionally allowed: the backend sync
is **idempotent** — on re-submit it updates the previously-issued DHIS2 event id
rather than creating a new event, so pushing sessions certified after the first
run is safe. The only states that lock a site against a new Submission are
`pending` and `running` (an in-flight task); `failed`/`timed_out` are retried by
starting a fresh task. Because of this idempotency the frontend dedup guard is a
UX/efficiency measure, not a correctness boundary.

**Specimen**: A single captured mosquito associated with a session. _Avoid_:
Sample, mosquito

**Specimen ID**: The field-assigned string identifying a specimen (e.g.
`URJ206`), distinct from its internal record id. Editable in Review; an edited
Specimen ID stays marked and keeps its original value visible. _Avoid_: Label,
tag

**Annotation Task**: A curated set of specimens assigned to a VCO for
Annotation. _Avoid_: Task (alone, ambiguous)

**Morph Classification**: The label a VCO assigns to a specimen based on
physical morphology (e.g. wing venation, structural features). Recorded per
specimen as morph species, sex, and abdomen status. _Avoid_: Morphological

**Visual Classification**: The label a VCO assigns based on direct visual
inspection of the specimen image. One of two classification types recorded per
annotation. _Avoid_: Image-based

**Molecular Species**: The species a lab confirms for a specimen by molecular
test (e.g. PCR). Recorded per specimen in the Specimens view, editable at any
time, including after Review is complete; editing it never changes review state.
Free text, since lab results name sibling species finer than the prediction
species list. Editable under View-Only Access. _Avoid_: PCR result, lab species

**Original Prediction**: The species, sex, and abdomen status the model assigned
to a specimen image at upload, before any VCO edit. Never changes. Anything that
measures the model (AI Performance, model confidence) uses the Original
Prediction; everything that counts specimens (DHIS2, reports, Operations) uses
the current, possibly edited, value. _Avoid_: App prediction, initial value

**Edited Image**: A specimen image whose prediction a VCO has changed at least
once during Review. Sticky — it stays edited even if the value is later set back
to the Original Prediction. Only a specimen's thumbnail image is editable — it
is the image DHIS2 counts. Every edit is recorded in the **Prediction
Changelog**. _Avoid_: Corrected, overridden

**Prediction Changelog**: The ordered record of every edit to an image's
prediction — who, when, which field, before and after. _Avoid_: History, audit
trail

### Exports & Developer Tooling

**Report Export**: The polished, cleaned `.xlsx` a VCO downloads from the
Operations page, scoped to the selected location and date range. Audience:
health officers. _Avoid_: Export (alone, ambiguous — see Flagged ambiguities)

**Device**: A physical Android phone running the VectorCam mobile app, used by a
VHT to capture sessions in the field. Registered per program (`GET /devices/`)
with `deviceId`, `model`, `registeredAt`, `submittedAt`. Every device in the
program is a field device — VCOs never use devices, so there is no "VCO device".
A session carries the producing `deviceId` (FK) plus a free-text
`collectorName`; there is **no device→user link**, so device activity is the
only robust proxy for field-collector activity. UI label is always "Devices",
never "Users". _Avoid_: User, phone, handset (in UI-facing language)

**Device Activity**: A device's status derived entirely from the sessions it
produced — **never** from the device registry (`GET /devices/`), which has no
location. A device "belongs" to a location only through its sessions' `siteId`s,
so activity is computed from `/sessions/` grouped by `deviceId` and scoped to
the selected location's sites, exactly like Unique Sites. Activity is measured
by **Collection Cycles**: the **current cycle** is the cycle whose window
contains today (`startDate <= now < endDate`), falling back to the most recent
cycle that has already started when today lands in a gap or past the last cycle
(comparison is raw-instant/epoch, so timezone-independent). Membership of a
session in a cycle is **never recomputed on the frontend** — it is read from the
backend-assigned `session.collectionCycleId` (id equality), so there is no
boundary-day timezone bug. The session fetch uses a plain `collectionDate`
window (`startDate`/`endDate` on `/sessions/`) spanning the 3-cycle range, then
classifies in memory by `collectionCycleId` id-equality — mirroring
`buildReviewSegments` (the app-wide "fetch wide by collectionDate, bucket
precise by cycle id" pattern), not a bespoke assigned-cycle fetch. Under the
**adjacent-only** reassignment rule this yields the same Active count as an
assigned-cycle fetch would. The **one exception** is the calendar-month fallback
for programs with no Collection Schedule: those sessions have
`collectionCycleId: null`, so membership there is computed from `collectionDate`
in **UTC** — a temporary path that disappears with the fallback. The location's
device **universe** = devices with ≥1 session at a site in the selected location
over the **current cycle + the 2 previous cycles** (a bounded 3-cycle window —
wide enough that inactive devices still have a session in it and are therefore
mappable). Programs with **no Collection Schedule** fall back to the equivalent
**calendar-month** model (current month + 2 previous months), mirroring
`buildReviewSegments` (`collectionCycles.length > 0 ? cycles : months`); this
fallback clause is temporary and to be removed once all programs have cycles.
Two location-scoped tiers, which reconcile to that universe: **Active** (≥1
session in the **current cycle**) and **Inactive** (in the 3-cycle universe but
no session in the current cycle — "used to collect here, went quiet"). **Lapsing
no longer exists.** Shown as headline cards for the selected location; in the
map's Devices view, markers **aggregate leaf Sentinel Sites into one marker per
parent** (keyed by the parent marker name via `getMarkerName`/`getMarkerSite`,
exactly like the Specimens view) — answering "how many devices are active in
this area", not per-household — and encode **size = active device count**,
**color = binary health** (green if the marker has ≥1 active device, else grey).
**All** markers are drawn, active and inactive: an all-inactive area renders as
a small grey dot (active count 0 → minimum radius), so active areas dominate
visually while silent areas remain visible. The map and the info-panel list
**share one marker array** (the map applies no active-only filter), so the panel
is a complete ledger of the universe. **Every device is counted exactly once**
(dedup by `deviceId`): counted at the site of its **latest** session in the
window, with its single status. The map markers are therefore just those unique
devices grouped by site — each tier sums back to its headline card and both
tiers sum to the total (reconciliation holds across both the cards and the
panel) — so a device is **never** counted at two sites, even if its sessions
span several. _Avoid_: per-site classification (double-counts roaming devices —
the original bug). Activity is always evaluated **as-of-today** (the current
cycle), independent of the page's date filter. _Avoid_: Online/offline,
connected, Lapsing (removed), rolling calendar months (replaced by cycles)

**Site Reporting**: Whether each **Sentinel Site** sent data in each
**Collection Cycle** (calendar month for programs with no Collection Schedule),
shown as the Field Team Performance tab: location › site › collector rows. A
site is **reporting** for a cycle when it has at least one surveillance
**Session** the backend assigned to that cycle (month fallback: by
`collectionDate`), in any review state — it tracks VHT collection, not VCO
review. `submittedAt` is not used. Only active sites (`isActive`) are listed. A
cycle is **fully reported** for a location when every one of its sites reported.
A collector is listed only if they have a session in the range. _Avoid_: sent,
submitted, complete (a cycle can end without full data)

**Collector**: The person named on a **Session** (`collectorName` +
`collectorTitle`, free text from the phone) at one **Sentinel Site**. There is
no user ID behind it, so the same name at two sites is two collectors. In Uganda
a collector is a **VHT**. _Avoid_: user, field worker

**Raw Data Export**: A `devMode`-gated download of unprocessed CSVs straight
from the backend (specimens, surveillance forms, annotations), not affected by
the Operations filters — the raw data for the user's own program (Specimens is
surveillance-only, with inference results), for engineers, not a report. Lives
in the global user menu, not the Operations page. Audience: developers.
Delivered as a temporary, expiring **Signed Resource URL** (obtained via
`POST /resources/sign`) that the developer clicks to download directly from the
backend — VectorVerify signs the request but no longer proxies the CSV stream.
_Avoid_: Raw export (capitalise), DB dump, backup

**Signed Resource URL**: A short-lived, pre-signed URL returned by
`POST /resources/sign` (`{ url, expiresAt }`) granting temporary
_unauthenticated_ access to a backend **resource path** — an export, a report,
or a **specimen image** — served directly by the backend, bypassing
VectorVerify's BFF proxy. The sign call itself is authenticated (it flows
through the BFF with the user's bearer token), so a URL can only be _obtained_
by a logged-in user; the signature is a short-lived capability, and the backend
returns **401 Unauthorized** (not `404`) once it expires. TTL depends on the
resource: **5 minutes** for export/report downloads, **1 hour** for specimen
images. Two consumption modes: **download** (an export/report path; the browser
saves the file directly — Raw Data Export) and **inline render** (a **specimen
image** path rendered straight into an `<img>`, so the full image bytes travel
browser ↔ backend and never through the Amplify size-limited BFF proxy — the fix
for large-image `413`s). The endpoint was renamed `/export/sign` →
`/resources/sign` (VCV-287) to reflect this generalization beyond exports. A
**Report Export** path can also be signed, but that is not yet adopted. _Avoid_:
Signed Export URL (too narrow — it also signs images), Presigned link, temp
link, download token

**Developer Mode**: An elevated client capability carried as
`permissions.devMode` on the user permissions payload, unlocking developer-only
features (currently just the Raw Data Export). When on, a "Developer Mode" badge
shows in the user menu. _Avoid_: Debug mode, admin mode, dev flag

**User Analytics**: A `devMode`-gated trend chart of **VectorVerify user (VCO)**
activity over time, opened from a dialog directly under **Raw Data Export** in
the sidebar user menu. Measures _web-app users_ (people logging in and
certifying), **not** field collectors — it is categorically distinct from
**Device Activity**, which tracks VHTs via their devices. v1 sources
`GET /users/active-metrics` only, plotting the daily **Active User** A1/A7/A30
snapshots as three overlaid lines over a preset window (30d / 90d / 1y, default
90d). Scope is **always the viewer's own program** (`profile.programId`) — there
is no program selector, and the cross-program (`programId` free choice) and
combined (`globalOnly=true`) backend views are not exposed in the web app
(decided in PR #163 review, July 2026, superseding the original "program-less
developer" audience). A devMode user whose `programId` is `null` gets an
explanatory "no program" empty state instead of a chart. Certification and
submission series are deferred to a fast-follow, not v1. _Avoid_: Active Users
(collides with `isActive`/Whitelisted), Device Activity (different population),
User Activity (ambiguous with Device Activity)

**Active User (A1 / A7 / A30)**: The backend's rolling active-user counts from
`GET /users/active-metrics`, one snapshot row per day. **A1** = users active in
the trailing 1 day (≈ DAU), **A7** = trailing 7 days (≈ WAU), **A30** = trailing
30 days (≈ MAU). Rows are either program-scoped (`programId` set) or global
(`programId: null`, returned via `globalOnly=true`). "Active" here means
authenticated web-app usage — a login-driven metric, unrelated to the `isActive`
account flag or the Whitelisted state. _Avoid_: DAU/WAU/MAU (fine as an
explanatory gloss, but the field names are a1Count/a7Count/a30Count)

## Relationships

- A **Program** contains many **Sites**
- A **Site** hosts many **Sessions**
- A **Session** contains many **Specimens**
- A **Session** optionally belongs to one **Collection Cycle**; sessions from
  programs without a Collection Schedule, or created before a schedule was
  established, have no cycle
- A **Specimen** belongs to exactly one **Session**
- An **Annotation Task** contains many **Specimens** drawn from across sessions
- A **VCO** performs **Annotation** (via Annotation Tasks) and **Review** (via
  the Review workflow)
- A **VHT** creates **Sessions** and **Specimens** via the VectorCam mobile app

## Flagged ambiguities

- "Sentinel site" (web app doc language) and "leaf site" (API code language)
  refer to the same concept — a site with `has_data = true`. Use "Sentinel Site"
  in UI-facing contexts.
- "Household" is informal field language for a **Sentinel Site** — the physical
  house (leaf node in the location hierarchy) where a VHT collects specimens. A
  Sentinel Site can have multiple Sessions in a cycle. Use "Sentinel Site" in
  code and UI-facing language; avoid "household".

- "Expert Reviewer" was used in user stories to mean **VCO** — resolved: use VCO
- "Annotation" and "Review" are two distinct workflows, not two distinct roles —
  both performed by a **VCO**
- The Review workflow was described as "site-and-month-scoped" — updated to
  "site-and-collection-cycle-scoped" now that Collection Cycles can replace
  calendar months
- "Export" is overloaded three ways: the glossary already steers it away from
  **Submission** (the DHIS2 sync). It is also the visible label on the
  Operations download button ("Export Data") — that is a **Report Export**. The
  new CSV dump is a **Raw Data Export**. Use the qualified two-word terms; never
  "Export" bare.
