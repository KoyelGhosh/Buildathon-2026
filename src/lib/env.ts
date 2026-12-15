/**
 * True outside production. Developer-facing explanatory copy (setup
 * instructions, storage/memory internals) is only rendered when this is true.
 * Production is signaled by NODE_ENV=production (set by `next build`) or by
 * PRODUCTION=true in the environment. Note: Next.js only inlines NODE_ENV
 * (and NEXT_PUBLIC_* vars) into client bundles, so in client components the
 * PRODUCTION check reads as unset and NODE_ENV decides alone.
 */
export const showTechNotes =
  process.env.NODE_ENV !== "production" &&
  process.env.PRODUCTION?.toLowerCase() !== "true";
