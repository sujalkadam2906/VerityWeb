# Publishing Lifecycle & State Machine

VerityWeb projects operate under a deterministic publishing state machine:

```
[Draft / Intake] ──> [Fact Review (/review)] ──> [Generation (/generation)]
                            │                               │
                            v                               v
                 [Live Editor (/editor)] <──────────────────┘
                            │
                            v
               [Pre-Flight Publish (/publish)]
                            │
               ┌────────────┴────────────┐
               v                         v
       [Publish Site]             [Unpublish Site]
       Status: published          Status: draft / ready_to_edit
       is_published: true         is_published: false
       Public URL: HTTP 200       Public URL: HTTP 404
```

---

## Pre-Flight Readiness Criteria (F-08)
Publishing readiness is calculated by `ProjectController::publish`:
1. `truth_verified`: Background schema check.
2. `hours_approved`: Evaluates whether `operating_hours` has been confirmed by the owner (`user_confirmed = true`).
3. `responsive_reviewed`: Design layout sanity check.
4. `zero_conflicts`: Ensures 0 facts remain in `conflicting` status.
