# health_care_frontend/ — Web App (React + Vite)

Part of the [healthcare2](../CLAUDE.md) monorepo (own git repo; see the root file for cross-repo context). The web portal for patients, doctors and admins. Package name in `package.json` is `whisper-ai`.

## Stack

- React 19, TypeScript ~6.0 (`strict`, `verbatimModuleSyntax`, `noUnusedLocals`), Vite 7 (plain `@vitejs/plugin-react`, no proxy or path alias)
- UI: Material UI v7 (`@mui/material`, `@mui/x-date-pickers`) + Emotion; icons from `@mui/icons-material`
- Routing: React Router v7 (`BrowserRouter`). HTTP: axios, one wrapped instance. Toasts: `react-toastify`
- Firebase Cloud Messaging for push (`src/config/firebase.ts`, `public/firebase-messaging-sw.js`)
- Forms: plain `useState` (Formik/Yup are installed but unused; see the `add-form` skill). No test runner, no test files
- Lint/format: ESLint 9 flat config + typescript-eslint, Prettier (`.prettierrc`: tabs, width 120, no semicolons, single quotes)

## Commands

```bash
npm run dev        # vite --host 0.0.0.0
npm run build      # tsc -b && vite build  (see the warning below)
npm run lint       # eslint .
npm run preview
```

- **`npm run build` fails at its type-check step today:** `tsc` reports ~363 errors in older files (type-only imports, unused locals). Do not add to them. Check YOUR files: `npx tsc -p tsconfig.app.json --noEmit`, then filter the output to the paths you touched (the count must not grow). Confirm the bundle with `npx vite build` (add `--outDir <scratch>` to leave `dist/` alone).
- Lint only what you touched: `npx eslint <paths>`.

## Environment (`.env`, gitignored; no `.env.example`)

- `VITE_API_ENDPOINT`: backend base URL, read in `src/services/apiService.ts` (trailing slashes stripped). Pointing it at the hosted dev backend means real data: a local mock or local backend is safer for experiments.
- `VITE_S3_BASE_URL`: used by `buildS3Url` (`src/utils/s3.ts`). When unset it falls back to the API URL, which is NOT where profile photos live, so images only work when the backend returns a full URL (it does: `storage.display_url`). A full `http(s):` value passes through untouched.
- `VITE_FIREBASE_*` (API key, auth domain, project id, storage bucket, messaging sender id, app id, VAPID key): `src/config/firebase.ts`.

## Folder map (`src/`)

- `components/common/`: generic widgets, ONE FOLDER PER WIDGET (`Button/`, `Modal/`, `Table/`, `Select/`, `Skeleton/`, `Drawer/`...). `components/layout/`: `MainLayout`, `NavbarLayout` (fixed 64px navbar + content; the navbar is role based), `SidebarLayout`, `AdminLayout`, `AppFooter`. Also `admin/`, `staff/`, `ChatBot/` (self-contained widget).
- Desktop-design kit: `styles/deskTokens.ts` (colours `DESK`, status tones `DESK_TONES`, tile colours, icon paths `DESK_ICONS`) and the components built on it in `components/common/`: `StatusPill`, `Tabs/` (`UnderlineTabs`, `SegmentTabs`), `PillToggle` (the teal two-option pill: doctor slot picker's visit type, lab cart's Home visit / Visit a lab; `size="lg"` is the bigger one), `PersonFilter` (the "For Everyone" card), `Rail/RailItem`, `Avatar/AvatarTile`, `SectionLabel`, `FactList`, `SearchField`, `Calendar/MonthCalendar`, `Button/DeskButton`, `Menu/DeskMenu`, `Modal/` (`DeskDialog`, `ReasonDialog`), `Icon/DeskIcon`, `AccountMenu/AccountMenu`. Use them for new desktop pages instead of one-off styling.
- `features/`: page-level code by domain (`auth`, `dashboard`, `doctor`, `patient`, `appointments`, `bookings`, `schedule`, `account`, `consultation`, `profile`, `portal`, `referrals`, `admin` (~24 pages)).
- `hooks/` (`useAuth`, `useFamilyMembers`, `useAvatarChange`, ...), `services/` (`apiService.ts` + one `*Service.ts` per domain; some features keep a local service), `constants/` (`apiUrls.ts`, `routes.ts`, `constants.ts`), `types/`, `utils/`, `config/` (`theme.ts`, `firebase.ts`), `routes/` (`AppRoutes.tsx`, `ProtectedRoute.tsx`, `AdminProtectedRoute.tsx`).
- `design/` at the repo root: HTML design mockups, GITIGNORED, local reference only (read them, never import them).

## Pages added with the desktop redesign

- **My bookings** (`features/bookings/`, route `ROUTES.BOOKINGS` = `/bookings`, patients): `GET /api/patients/me/bookings` (the same list as the mobile Bookings tab). The server decides each booking's tone and actions. Doctor visits can be rescheduled (`useRescheduleFlow`), cancelled (`ReasonDialog`) or opened; a pharmacy order says "coming soon" until medicine ordering is built; a lab booking opens its order page (`/lab-tests/orders/:id`); home care shows details only. Deep links: `?category=lab|ancillary|doctor|pharmacy`, `?when=upcoming|past`, `?appointment_id=`. The "For Everyone" card next to the search box (`PersonFilter`, people from `useFamilyMembers`) sends `patient_id` (the account holder's or a family member's public id) to the same endpoint, so counts and paging are for that person; nothing new is stored, the server uses the patient each booking was saved for.
- **Schedule** (`features/schedule/`, route `ROUTES.SCHEDULE` = `/schedule`, doctors): month calendar, clinic switcher (`GET /api/doctors/clinics`), the day's list from `GET /api/appointments`, Booking requests with the auto-confirm switch (`/api/appointments/me/auto-confirm`). Starting a consultation is `features/doctor/useStartConsultation.tsx` (start-consultation call, then the OTP dialog). Status rules reuse `features/doctor/appointmentRules.ts`.
- **Account menu** (`features/account/`): the panel under the navbar avatar. Rows come from `GET /api/lookup/navigation` by role (the mobile drawer's list) and are mapped by KEY to web pages in `accountMenuItems.ts` (`targetOf`); a key with no web page is hidden, or mapped to a bookings filter (lab, home care, treatment history). The patient card (name, `KH-` id, completion) is `GET /api/patients/me/summary`; the family row is `useFamilyMembers`.
- The old appointments list page is gone: `ROUTES.APPOINTMENTS` (`/portal/appointments`) only redirects to `/schedule` (doctor) or `/bookings` (patient), keeping the query, so old links still work. `/portal/appointments/:appointmentId` is still the appointment detail page.

- **Lab tests** (`features/lab/`, routes `ROUTES.LAB.*` under `/lab-tests`, patients; design: the 10 desktop frames of `design/lab bookings desktop.html`). Browse (`LabBrowsePage`: search, Show / health-concern filters, package and test cards with Add, the sticky cart) -> cart and slot (`LabCartPage`: who the test is for, Home visit or Visit a lab, saved address, lab and day/time) -> review (`LabReviewPage`) -> booked (`LabBookedPage`) -> order (`LabOrderPage`: server timeline, reschedule, cancel, add to calendar) -> report (`LabReportPage`). It uses the backend's `/api/laboratory/*` (catalogue, availability, quote, slots, orders) through `labService.ts`, ported from the mobile app (`health_care_mobile/src/features/laboratory/`); the booking in progress lives in `labBookingStore.ts` (module store, kept in `sessionStorage`, cleared on logout). **Payment is on collection only** (the backend has no online payment): the review step has a single "Pay at collection" option and the button is "Place order". **Reports have no data API yet**: `LabReportPage` shows a "being prepared" state with Download PDF / Share disabled, never sample numbers. Addresses are saved ones or "Type an address" (no GPS / map picker); the catalogue has no images, so cards use tinted icon panels. Fasting is only known once an item's detail was loaded (`fastingKnown`), so screens must not claim "no fasting" when it is unknown.

- **Medical records** (`features/medical-records/`, route `ROUTES.MEDICAL_RECORDS` = `/medical-records`, patients; doctors are redirected to the schedule; design: the 6 desktop frames of `medical records.html`). The same API as the mobile app: `GET /api/patients/records` (paged; `patient_public_id` only for a family member), `GET` / `DELETE /api/patients/records/{id}` (signed file link, about 5 minutes), multipart `POST` (`kind` prescription | lab_report, `record_date`, `patient_public_id`, `file`), and a visit's prescription image from `GET /api/treatments/appointment/{id}/prescription`. All calls are in `medicalRecordsService.ts` with `suppressErrorToast`; the page shows the reason itself. The "Records of" card is `PersonFilter` with `everyone={false}` (one person at a time). Tabs: Prescriptions / Lab reports hold every record of that kind, uploads included; My uploads holds what the patient uploaded. The detail panel shows only the real file (photo or PDF) with Download / Open full size, and Delete for an upload (a doctor's, lab's or visit's record cannot be deleted); it has no medicines or lab values because the API has none. The upload form has no Title or Doctor / lab box (the server keeps neither), and its limit is 20 MB (the design said 10). The account menu row comes from the server when it has `medical_records`; until then `withClientRows` in `accountMenuItems.ts` adds it after Treatment history (remove it once the backend lists it).
- **ICU care** (`features/icu/`, `services/icuService.ts`, the same API as the mobile app; backend `app/icu`). Role `icu_care_partner`: its own frame (`partner/IcuPartnerLayout`, not the patient / doctor navbar) with `/icu` (free beds), `/icu/availability` and `/icu/profile?section=` (hospital details with photo and "Use my current location", documents, settings, sessions). Patients: `/icu-beds` and `/icu-beds/:hospitalId`, refreshed every 30 seconds; only verified hospitals are listed. Bed type and admission filters, counts and sorting are worked out on the page; distance is the server's `radius_km`. The list's map is a sketch of directions and distances, not a street map. Not built: bed booking, reminders to update beds.
- **Medicines** are ordered through LabStack (backend `docs/pharmacy-orders-labstack.md`). The old in-house pharmacy pages, the `pharmacy` role and their API paths are gone; the Pharmacy tile on the dashboard and a pharmacy booking's actions only say "coming soon" until LabStack serves a pincode and the ordering pages are built. `features/consultation/components/ShareWith.tsx` (share a prescription with an ancillary center) is not mounted on any page: it has a placeholder list, and the share endpoint it posts to no longer exists.
- **Ads:** a patient page shows a place with `<PlacedAds placement="home|doctors|labs|reads|reads_side" />` (`reads_side` is the right column of the Health reads pages: `stacked`, `SIDE_AD_HEIGHT`; the app has no such place) (`components/common/AdBanner/`); it renders nothing when there is none. `AdBanner` is also the admin's live preview (`features/admin/ads/`), and the mobile app's `AppAdBanner` draws the same look: change the colours (`adTones.ts`) in both.
- **Communities** are links: `features/portal/CommunityForumPage.tsx` (the list) and the home sections show a title, a short description and `components/common/JoinLink`, which opens the community's link in a new tab. There are no forums; old `/communities/...` links go to the list.
- **Radiology** does not exist as a feature (no role, pages or API). Only the dashboard's Radiology tile and its scan-type pop-up (`features/dashboard/selectors/ScanTypeSelectorModal.tsx`, on the landing page, `/home-v2` and the patient portal) are kept on purpose: display only, a card says "coming soon".

- **Admin console** (`features/admin/`, routes `ROUTES.ADMIN.*`; being redesigned in phases, plan in `super-admin-plan.md` at the monorepo root). `AdminLayout` is the frame; its sidebar and the role that may open each part are in `constants/adminNav.ts`, which mirrors the server's `app/core/admin_roles.py` (change both together). New list pages use `components/common/Table/DataTable`, `FilterBar/` (`FilterBar`, `FilterSelect`), `StatTile/`, and `features/admin/shared/` (`useAdminList`: page, search and filters kept in the address bar; `exportCsv`). Role names and the invitable roles are `ADMIN_ROLE_NAMES` / `INVITABLE_ADMIN_ROLES` in `constants/constants.ts`. There are no payments: no billing or refund screens. People pages: `features/admin/doctors/`, `providers/`, `patients/` (a list page and a record page each, the record's tab kept in `?view=`), sharing `features/admin/shared/people/` (`PeopleList`, `RecordShell`, `AccountActions` for suspend / reactivate, `SupportNotes`, `BookingsTable`). A list's date filter is `FilterBar/DateRangeFilter` with the ranges in `FilterBar/dateRange.ts` (`?period=`, `from`, `to`, `by` in the address bar; `forward` for lists with future dates), passed to `PeopleList` as `date`. Moderation pages: `features/admin/moderation/` (reviews, blog comments, health questions, communities). Blogs and articles: `features/admin/posts/` (one list and one editor with a preview, and a doctor as author picked with `components/common/SearchSelect`, a searched dropdown with photos for long lists; `components/common/ArticleBody` draws a post's body for both the preview and the public page; `/admin/articles` redirects there). Order pages: `features/admin/orders/` (`OrdersPage` and `OrderPage`, each taking `kind="lab" | "pharmacy"`), **counts only**: never test or medicine names, reports or prescription files. A patient reads a lab, medicine or home-care order's id through `utils/orderCode.ts` (the id itself; an older UUID shortened to `KH-`). Booking pages: `features/admin/appointments/` and `ancillary-visits/` (a list built on `PeopleList` with a `TodayBar` and a side panel, `shared/DetailDrawer`; no separate record page, `/admin/ancillary/:id` redirects to the filtered list).

## Routing and state

- Central table `routes/AppRoutes.tsx`, path constants in `constants/routes.ts` (use `ROUTES.*`, never literals). Groups: public, admin (`AdminProtectedRoute`), protected patient/doctor routes (`ProtectedRoute`, inside `NavbarLayout`). A page for one role redirects the other (`<Navigate>` on `useAuth().role`).
- No Redux or Context store. Auth lives in `localStorage` (`role`, `user`, `access_token`, `refresh_token`, `lookup`), read through `hooks/useAuth.ts`, which re-renders on `storage` and the custom `auth-changed` window event. `apiService.ts` adds the bearer token, clears auth and redirects on 401, and toasts errors (`suppressErrorToast: true` to turn that off for one call).

## Conventions

- Endpoint paths only in `constants/apiUrls.ts` (relative, e.g. `/api/...`); API calls through `ApiService`, never raw axios in components.
- `async`/`await` with try/catch/finally; no `.then()` chains; inside effects write an inner async function. Reuse `components/common` before building something new; a new shared component gets its own folder there.
- Components PascalCase `.tsx`, pages `*Page.tsx`, services `*Service.ts`, hooks `use*`. Type-only imports use `import type` (required by `verbatimModuleSyntax`).
- Messages the user sees come from the server where it sends them (`message`); toast with `react-toastify`.

## Looking at a page without a login

The hosted backend needs a real sign-in, so for layout work run a throwaway mock API (any small script returning `{success, message, data}`) and a second dev server: `VITE_API_ENDPOINT=http://127.0.0.1:<api port> npx vite --port <port>`. Then, in the browser console, set `localStorage` `role`, `user`, `access_token`, `refresh_token`, `lookup` and open the route. Keep the mock out of the repo.

## Working agreements

- Do not commit or push unless asked. When asked: ONE commit per repo, on `dev`, without the `/design` folder.
- For anything bigger than a small fix: say the plan, get the OK, then build.
- Before saying done: tsc filtered to your files, `npx eslint <paths>`, `npx vite build`. There are no automated tests; say what you could not check.

## Skills

`.claude/skills/` has `add-admin-page`, `add-form`, `api-integration`, `feature-page` and `ui-feedback` (they mirror the equivalent skills in `health_care_mobile/`, adapted to MUI and toasts).
