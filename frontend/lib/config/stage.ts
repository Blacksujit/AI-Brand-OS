/** Where this build runs. Only a build with CONTEXT=production is "production"; everything else is "staging". */
export type Stage = "production" | "staging";

/**
 * Maps the build's CONTEXT (from Netlify, or fly.toml) to a stage (ADR-029-1). Anything but "production" (branch-deploy, deploy-preview,
 * dev, local, CI, missing) is staging, so a build that lost the value writes test data, never live data.
 */
export function stageFromContext(context: string | undefined): Stage {
  return context?.trim() === "production" ? "production" : "staging";
}

/** Next inlines DEPLOY_CONTEXT at build time (next.config.js), so it must be read as this exact literal. */
export function currentStage(): Stage {
  return stageFromContext(process.env.DEPLOY_CONTEXT);
}
