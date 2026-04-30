# GramSetu Security Specification

## Data Invariants
1. A **Complaint** must have a valid `userId` (the reporter).
2. A **Complaint** can be joined to a **Thread** only if the location and category match (logic enforced in `dbService`, confirmed by rules via `affectedKeys`).
3. An **IssueThread**'s `confidenceScore` is derived from `memberCount`, `supportCount`, and `evidenceCount`.
4. **Profiles** are pseudonymous; only the owner or an authority can read them.
5. **Actions** can only be recorded by authenticated authorities.
6. **Audit Logs** are immutable and can be read by anyone for transparency, but written only by authenticated users (via service logic).

## The "Dirty Dozen" Payloads (Red Team Tests)
1. **Identity Spoofing**: Attempt to create a complaint with another user's `userId`.
2. **Role Escalation**: Attempt to update own profile `role` to 'authority'.
3. **Ghost Fields**: Attempt to add `isVerified: true` to a complaint during submission.
4. **Orphaned Writes**: Attempt to link a complaint to a non-existent `threadId`.
5. **Terminal State Bypass**: Attempt to update a 'resolved' thread's status back to 'active'.
6. **PII Leak**: Attempt to read private user profile data as a different citizen.
7. **Action Forgery**: Attempt to create an `Action` document as a citizen.
8. **Resource Poisoning**: Attempt to inject a 10MB string into the complaint `text` field.
9. **SLA Manual Override**: Attempt to manually set `isEscalated: true` as a citizen.
10. **Reputation Manipulation**: Attempt to increase own `reputationScore` in profile.
11. **Cross-District Modification**: Attempt to update a thread in a district the authority is not assigned to (future expansion).
12. **Audit Tampering**: Attempt to delete or update an existing Audit Log.
