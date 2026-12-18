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

## Open questions for discussion
- Is the plan per branch, per designation, or both?
- Does an import that adds more people than the plan get rejected, or sent for approval?
- Should the first plan be created from the import file itself (count by designation), with confirmation?
