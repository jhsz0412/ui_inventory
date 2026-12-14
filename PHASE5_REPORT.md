# Phase 5 (Planning / PPMP frontend integration) — final report

Scope: frontend-only work in `C:\Development\InventoryManagement\ui_inventory`.
Backend (`C:\Development\InventoryManagement`) was used strictly as the read-only
authoritative contract source. No backend file, schema, migration, or Database
Setup was modified. No branches were switched, commits were made, or pushed.

## 1. Constraint compliance

- Both repositories were left on `dev`. No destructive git commands were run.
- Backend files, DB schemas, and migrations were not touched. The backend's
  pre-existing uncommitted changes (`IdentitySeeder.cs`, test `.csproj`,
  `IdentitySeederTests.cs`, `MenuItemsControllerAuthorizationTests.cs`) were
  treated as user work and left alone.

## 2. Audit outcome: the Planning frontend was mostly aligned; several contract mismatches and gaps were found and corrected

## 3. Corrected contract mismatches

### 3.1 Requisition create request

- `CreateRequisitionRequest` (frontend type) wrongly sent `requestedByEmployeeId`.
  The backend (`CreateRequisitionRequest`) accepts only `DepartmentId`,
  `FiscalYearId`, `Purpose`, and an optional `ReceivedByEmployeeId`; the
  requester is taken from the JWT `employeeId` claim.
- `CreateRequisitionForm` no longer requires an `employeeId` from
  `useAuth()`; it now sends only the backend-accepted fields. A user whose
  account is not linked to an employee record is no longer blocked locally;
  the backend will reject such a request.

### 3.2 Requisition response types

- Added the backend fields that were missing from `src/features/requisitions/types/requisition.ts`:
  `RequisitionItem`: `stockNumber`, `itemName`, `unitOfMeasure`,
  `unitOfMeasureCode`, `remainingQuantity`.
  `Requisition`: `receivedByEmployeeId`, `requestedBy`, `receivedBy`,
  `department`, `fiscalYear`, `responsibilityCenterCode`, `approval`, `issuedBy`.
  Types now mirror `Requisitions.Application.DTOs.RequisitionResponse` and
  `RequisitionItemResponse`. (`IssuedBy` is always `null` in the current
  backend, per its own code comment.)

### 3.3 Requisition list/details now use backend-provided data

- `RequisitionsPage` and `RequisitionDetailsPage` no longer require the
  `inventory.items.read`, `planning.fiscal-years.read`, and
  `departments.read` permissions just to render department/fiscal year/item
  names. The backend already embeds `department`, `fiscalYear`, and
  `stockNumber`/`itemName`/`unitOfMeasure` per requisition item. The item
  table columns now show the stock number, item name, UOM, PPMP item,
  quantities/costs, and notes from the backend response.

## 4. Route guards (RBAC)

`src/app/router/AppRouter.tsx` now wraps the planning/requisition routes in
`PermissionRoute`, following the existing pattern:

- `/planning/fiscal-years` → `planning.fiscal-years.read`
- `/planning/ppmps` and `/planning/ppmps/:ppmpId` → `planning.ppmp.read`
- `/planning/ppmps/:ppmpId/utilization` → `planning.ppmp.utilization.read`
- `/requisitions` and `/requisitions/:requisitionId` → `requisitions.read`

Missing permissions render the `ForbiddenState` (Forbidden), not a redirect
to login.

Existing page-level action hiding (no role-name checks, only permission-code
checks) was preserved: e.g. FiscalYearsPage hides create/update/delete by
`planning.fiscal-years.*`; PpmpsPage/PpmpDetailsPage hide edit/add-item/submit
by `planning.ppmp.update/submit`; PPMP details shows submit/approve/return/
reject only with the matching permissions and only for the backend-allowed
status transitions; the utilization page requires
`planning.ppmp.utilization.read`.

## 5. Other corrections

- `AddRequisitionItemDialog` now also invalidates the PPMP query keys
  (`ppmpsQueryKey`), because adding a requisition item changes PPMP
  utilization (reserved quantity/budget). Previously only the requisitions
  list was invalidated, leaving stale utilization caches.

## 6. Verified-correct areas (no changes needed)

- Fiscal Year API surface matches the backend: list, get, create
  (`{code?, name, startDate, endDate}`), update, open/close (POST), delete.
  The schema enforces endDate > startDate and required code/name.
- PPMP API surface matches: list with `fiscalYearId`/`departmentId`/`status`
  filters, get/create/update, item add/update/remove, submit/approve/
  return-for-revision/reject with `{ comments }` body, PPMP utilization and
  item utilization endpoints.
- PPMP types match `PpmpResponse`, `PpmpItemResponse`, `PpmpApprovalHistoryResponse`
  and the utilization DTOs (approved/reserved/fulfilled/remaining budgets
  and quantities; there is no `requestedQuantity` in utilization).
- Requisition item flow: `AddRequisitionItemRequest` requires
  `PPMPItemId`, `InventoryItemId`, `QuantityRequested`, `Notes`; the dialog
  selects only approved PPMP items from utilization data with remaining
  quantity and remaining budget, and the backend enforces the allocation.
- PPMP editability rules are mirrored client-side (Draft/ReturnedForRevision
  allow edit; submit requires ≥1 item; approve only Submitted; return for
  revision only Submitted/Approved; reject only Submitted).

## 7. New tests (mocked, fetch/React Query mocked)

New test files (all pass):

- `src/app/router/PlanningRoutes.test.tsx` — planning/requisition route
  guards (Forbidden without the matching permission; correct page rendered
  with the matching permission; utilization route requires the utilization
  permission, not PPMP read).
- `src/features/planning/api-contract.test.ts` — fiscal year list/detail/
  create/update/open/close/delete; PPMP list with filters, create/update,
  item add/update/remove, all four workflow action paths with comments,
  PPMP and item utilization endpoints.
- `src/features/requisitions/api-contract.test.ts` — requisition list/detail,
  create request body (no `requestedByEmployeeId`; optional
  `receivedByEmployeeId`), add item body.
- `src/features/requisitions/pages/RequisitionDetailsPage.test.tsx` —
  renders backend-provided department, fiscal year, stock number, item name,
  UOM; hides item entry without `requisitions.update`; shows it for a Draft
  with `requisitions.update`.
- `src/features/planning/pages/PpmpDetailsPage.test.tsx` — action visibility
  by status and by permissions (read-only draft; edit/add/submit for editable
  draft; approve/return/reject for Submitted; history rendering).
- `src/features/planning/pages/PpmpUtilizationPage.test.tsx` — separate
  approved/reserved/fulfilled/remaining budget and quantity stats; no
  "requested" label (backend has none); locked state without the
  utilization permission.

Existing tests (inventory API contract, inventory/org/menu/auth/router page
tests) were re-run and remain green.

## 8. Check results (mocked tests)

- `npm run test`: **30 test files passed, 163 tests passed**
  (baseline before changes: 24 files, 126 tests; +6 files, +37 tests).
- `npm run build`: **passed** (`tsc -b && vite build`).
- `npm run lint`: **could not produce a code-level lint result in this
  environment. It fails before linting any file with 501 identical parse
  errors** ("No tsconfigRootDir was set, and multiple candidate TSConfigRootDirs
  are present: .../ui_inventory and .../ui_inventory/.kilo/worktrees/horn-xylophone").
  This is a pre-existing environment/config issue (a stray
  `.kilo/worktrees/horn-xylophone/tsconfig.json` makes the ESLint
  typescript-eslint parser unable to pick a tsconfig root), not caused by the
  Phase 5 changes.

## 9. Live backend verification

**Not performed.** No database, no Database Setup, no running API was used.
All behavior claims above are based on reading the backend source (controllers,
DTOs, services) and are cross-checked by the mocked contract tests. Live
verification would require the backend running at `http://localhost:5067`
with the local database; this was out of scope.

## 10. Backend gaps / cross-permission couplings observed (not invented endpoints)

1. `PATCH /api/planning/fiscal-years/{id}/activate|deactivate` exists in the
   backend but is not exposed in the frontend (the UI uses POST
   `/open` and `/close`). Since Open/Close map to activate/deactivate, the
   visible status/active column stays correct, but the PATCH endpoints are
   unused by the UI.
2. Creating a requisition in the UI requires loading fiscal years and
   departments (list endpoints `GET /api/planning/fiscal-years` and
   `GET /api/organization/departments`), so a user needs
   `planning.fiscal-years.read` + `departments.read` in addition to
   `requisitions.create`. The backend itself only requires `requisitions.create`
   and validates the client-supplied department against the caller's own
   department.
3. Adding a requisition item in the UI lists eligible items through the PPMP
   utilization endpoints, so it needs `planning.ppmp.utilization.read` in
   addition to `requisitions.update` and the approved-PPMP read permission.
   The backend only requires `requisitions.update` plus the PPMP/requisition
   item rules.
4. The frontend does not expose requisition item update/remove, requisition
   cancel/fulfill, received-by changes, or requisition issuances
   (`PUT/DELETE .../items/{itemId}`, `POST .../cancel`, `POST .../fulfill`,
   `PUT .../received-by`, issuance endpoints and their permissions). These
   are outside the Phase 5 scope as stated, but they are backend endpoints
   with no UI wiring.
5. Fiscal year create allows an omitted `code` (backend generates
   `FY-{year}`); the frontend schema requires `code`. The frontend is
   stricter, not wrong.
6. The PPMP create/update forms let the user pick any department; the backend
   rejects a non-own department for department-scoped users (403).

## 11. Files changed

Modified:

- `src/app/router/AppRouter.tsx`
- `src/features/requisitions/api/requisition-api.ts`
- `src/features/requisitions/types/requisition.ts`
- `src/features/requisitions/components/CreateRequisitionForm.tsx`
- `src/features/requisitions/components/AddRequisitionItemDialog.tsx`
- `src/features/requisitions/pages/RequisitionsPage.tsx`
- `src/features/requisitions/pages/RequisitionDetailsPage.tsx`

New:

- `src/app/router/PlanningRoutes.test.tsx`
- `src/features/planning/api-contract.test.ts`
- `src/features/requisitions/api-contract.test.ts`
- `src/features/planning/pages/PpmpDetailsPage.test.tsx`
- `src/features/planning/pages/PpmpUtilizationPage.test.tsx`
- `src/features/requisitions/pages/RequisitionDetailsPage.test.tsx`

## 12. Architecture, API client, auth, permissions, routing, and React Query patterns preserved

- Existing api-client (`apiRequest`), auth context/token permission flow,
  `usePermissions` permission-code checks, design-system UI components,
  react-hook-form + zod schemas, react-query mutation/query patterns, and the
  existing route-guard pattern (`ProtectedRoute` → `AppLayout` →
  `PermissionRoute`) were reused without redesign.
- Query invalidation patterns were kept; the only behavioral change is that
  adding a requisition item now also invalidates PPMP query keys so
  utilization caches refresh.
