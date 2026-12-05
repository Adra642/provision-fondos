---

name: workflow-transition
description: Use when adding or changing any status change of a funds request or settlement.
---

1. Read the transition table in docs/dominio.md. If the move is not there, ask.
2. Declare it in the single transition table (from, to, actor, conditions). No scattered `if status` checks.
3. In one database transaction: re-read the row with a lock, check state, role and scope, apply, write historial_estado and any observation.
4. Return 403 for wrong actor, 409 for wrong state, 422 for a broken business rule.
5. Test the allowed move, every forbidden source state and a wrong actor.
