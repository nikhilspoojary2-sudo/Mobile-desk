# DEVELOPMENT_RULES.md — Mobiledesk

1. **Scope Discipline:** Never build out-of-scope features (multi-vendor, COD, EMI, international shipping, mobile apps, POS).
2. **No Assumed Business Data:** Keep undecided values (GSTIN, HSN, courier partner, shipping threshold, exact categories) configurable via `StoreSetting` and clearly mark seed data as placeholder.
3. **Design System Fidelity:** Use CSS variables / Tailwind tokens from `DESIGN.md` (`#070B12`, `#0D131E`, `#111823`, `#2864F0`). Never copy NOVATEK branding or assets.
4. **Accessibility:** 44×44 px minimum touch targets, visible `:focus-visible` outlines, `prefers-reduced-motion` support, semantic HTML, and separate click targets for product card navigation vs. quick-add.
5. **Security & Audit:** Validate all API inputs with `zod`, enforce RBAC on server routes, never expose secrets to client bundles, and log sensitive admin actions.
6. **Code Quality:** Small, single-purpose functions, no duplicated logic, explicit TypeScript types.
7. **Memory Maintenance:** Update `.ai/` files immediately after completing tasks or changing schema/files.
