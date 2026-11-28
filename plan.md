# FAST RideMatch – Deliverable 4 Plan

## Project Cycle Structure

- **Cycle 1:** S01, S02, S03
- **Cycle 2:** S04, S05, S06
- **Cycle 3:** Upcoming

Cycle 1 and earlier work is recorded only to the extent supported by available repository history. The current implementation and verification details below document Cycle 2.

---

## Cycle 1 – S01, S02 and S03

### Available Evidence

- S02 – Passenger Ride Discovery is supported by the following repository history:
  - `c6a7c56 Aleeza Cycle 1 Slice S02: Passenger Ride Discovery`
  - `d6ca67b` and merge commit `da9b078`
- The repository contains earlier foundations for SQLite ride listings, passenger discovery filters and driver reliability.

### Historical Record Limitations

The available documentation and Git evidence do not provide a complete account of the original prompts, implementation decisions, human reviews or test outcomes for every Cycle 1 story. These details are therefore not reconstructed or presented as verified facts.

---

## Cycle 2 – S04, S05 and S06

### S04 – Driver Request Management

**Contribution record**

- Eman implemented the S04 backend, merged through pull request history ending at commit `156cbc6`.
- The existing S04 implementation provides the driver request routes, service layer and `RequestGateway` contract.
- Eman's driver request frontend work remains a separate teammate-owned item where applicable.

**Existing integration contract**

- `DriverRequestResponse`
- `RequestStatus`
- `RequestGateway` methods:
  - `get_driver_requests`
  - `get_request`
  - `process_decision`

S05 and S06 were developed to integrate with these existing contracts rather than replace them.

---

### S05 – Passenger Request Workflow

**Contribution**

Implemented by the user, including frontend and backend work.

#### Completed Work

- Added persistent SQLite `ride_requests` storage.
- Added passenger request submission and passenger request history/detail APIs.
- Reused the existing S04 `DriverRequestResponse` fields and `RequestStatus` values.
- Added validation for:
  - Missing rides.
  - Inactive, cancelled or completed rides.
  - Unavailable rides.
  - Requests for the passenger's own ride.
  - Duplicate pending requests.
- Added a database partial unique index to prevent more than one pending request by the same passenger for the same ride.
- Added a visible **Request Ride** action to Explore ride cards.
- Added loading, success and error feedback to the frontend.
- Added backend tests for successful workflow and rejection cases.
- Added the CSS module declaration required by the frontend TypeScript setup.

#### Authentication Boundary

The repository does not contain a complete trusted backend authentication provider.

- `require_verified_student` and `require_driver_identity` remain integration points that return `503` when the required provider is not configured.
- An explicitly unverified student is rejected with `403`.
- Missing authentication or passenger identity providers result in a fail-closed response.
- Client-supplied `authToken` or `driverId` values are not treated as trusted backend authentication.
- A successful real verified-passenger authentication flow remains dependent on integration of the team's trusted identity provider.

#### S05 Verification

- Initial backend suite: `81 passed, 1 warning`.
- Authentication follow-up backend suite: `84 passed, 1 warning`.
- Frontend TypeScript check: `npx tsc --noEmit` passed.

---

### S06 – Request Validation and Seat Allocation

**Contribution**

Implemented by the user, including backend implementation and integration work. No S06 driver-request frontend screen was added because the current checkout did not contain an existing driver request UI to integrate, and teammate-owned frontend work was not to be overwritten.

#### Completed Work

- Connected the existing S04 `RequestGateway` methods to the S05 SQLite passenger request database.
- Preserved the existing gateway protocol and `DriverRequestResponse` contract.
- Enabled drivers to list their incoming requests and accept or reject requests belonging to their driver identity.
- Restricted decisions to requests with `pending` status.
- Revalidated request ownership, listing ownership, listing status and available seats during decision processing.
- Implemented acceptance and rejection within a SQLite `BEGIN IMMEDIATE` transaction.
- Acceptance decrements available seats exactly once and updates the request status in the same transaction.
- Rejection updates the request status without reducing available seats.
- Added safeguards against repeat decisions, insufficient seats and concurrent overbooking.
- Updated SQLite ride-listing storage to permit zero available seats after the final seat is allocated.
- Added a migration for existing databases with the previous positive-seats-only constraint, preserving existing listing and request data.
- Updated the response schema to allow zero available seats while keeping create/update input validation positive.
- Added integration tests for driver request listing, acceptance, rejection, unauthorized driver decisions, duplicate decisions, insufficient seats, inactive rides and concurrent acceptance.

#### Frontend Scope

No driver request frontend files were changed. Repository inspection found no existing driver request screen in the current checkout. The existing teammate-owned frontend work was left untouched.

#### Authentication Dependency

Authentication remains an outstanding integration dependency.

- S04's `require_verified_student` and `require_driver_identity` remain fail-closed integration points.
- S06 does not fabricate authentication, accept client-supplied driver IDs as trusted identity, or claim that real driver authentication is operational.
- The team's trusted verified-student and driver-identity provider must be integrated before the endpoints can be used in a real authenticated flow.

#### S06 Verification

- Targeted transaction, gateway, migration and compatibility tests: `28 passed, 1 warning`.
- Complete backend test suite: `93 passed, 1 warning`.
- Frontend TypeScript check: `npx tsc --noEmit` passed.
- `git diff --check` passed.
- The remaining warning is the existing Starlette deprecation notice concerning use of `httpx` with `starlette.testclient` and the recommendation to install `httpx2`.

---

## Cycle 2 – Overall Status

**S04, S05 and S06 implementation work is completed for the current scope.**

The final reported verification results are:

| Verification | Result |
|---|---|
| Backend test suite | 93 passed, 1 warning |
| Frontend TypeScript | Passed |
| Git whitespace/diff check | Passed |

The authentication provider remains an external integration dependency. The S06 driver-request frontend remains outside the implemented scope because the relevant teammate-owned UI was not present in the checkout.

---

## Cycle 3 – Upcoming

Cycle 3 is the next project cycle. Its stories and implementation tasks are to be taken up by the team in the next cycle.

No Cycle 3 implementation or test results are claimed in this plan.