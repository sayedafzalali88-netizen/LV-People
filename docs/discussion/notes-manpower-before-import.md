# Note: Manpower plan before employee import (for later development)

Status: noted, not built yet. To discuss before development.

## Setup order
1. Organization structure (branches, divisions, departments, designations, levels).
2. Manpower plan, from the client's current headcount: how many people per designation (and branch) they have today.
3. Bulk employee import. Blocked until step 2 is done.

## Rules
- No employee import without a manpower plan. The import must match against the plan, so the plan counts are the reference.
- Shortage: when the people in a designation/branch fall below the plan, show the shortage on the plan page.
- Requisition: a shortage generates a requisition (RF/requisition) automatically, which goes to recruitment.
- Plan changes need approval, as with other master data.

## Decisions (18 Dec 2026)
- The plan is branch-wise (per branch, per designation).
- An import that adds more people than the plan is rejected.
- The first plan can be built from the import file itself (count by branch and designation), with confirmation before it is saved.

## Still to design (mockup first)
- Where the plan step sits in Setup, and how the import screen is blocked until a plan exists.
- How the "build the plan from the import file" step looks and what is confirmed.
- How a shortage shows per branch and designation, and how the requisition is generated from it.
