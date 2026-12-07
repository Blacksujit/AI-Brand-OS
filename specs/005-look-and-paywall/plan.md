# Implementation Plan: Look and Paywall

**Spec**: [spec.md](./spec.md) | **Status**: approval delegated by the founder for the 2026-12-07 night run

## ADR-001: theme tokens hold whole colours

Tailwind wrapped every token as `hsl(var(--x))`, so a token could only be an HSL triplet. Tokens now hold
a whole colour and `tailwind.config.ts` mixes in the opacity (`color-mix`), so `bg-primary/90` still works.
The old tokens keep their values as `hsl(...)`. `.theme-paper` only points the semantic names at the seven
v2 colours. *Rejected*: HSL copies of the OKLCH values (two sources of truth); new class names on every
paper component (large diff, no gain).

## ADR-002: the paywall is a place, not a flag

`FlowState.paywall` becomes `"fixes" | "channels" | null`: under the questions or under the locked cards.
`rewriteFailed` carries `from`, where the visitor acted, so the panel and its error show there. A new action,
`lockedTapped`, opens "channels". One value means there can't be two panels. The server still decides
who has Pro.

## ADR-003: pricing is a ruled list

One `<PlanRow>` for every plan: name and audience, what's in it, price and button. Pro has the only filled button.
Monthly/yearly become native radio inputs, which bring arrow keys with them.

## Files

`app/globals.css`, `tailwind.config.ts` (tokens) · `lib/flow/*` (paywall) · `features/redpen/*`,
`features/brief/*`, `features/vault/*`, `features/voice/*`, `features/sources/*` (shared classes) ·
`features/offer/*`, `app/pay` (pricing, /pay) · `DESIGN.md` (v2 is now in code)
