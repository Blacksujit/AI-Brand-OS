/** Free rewrites per signed-in account, ever (spec 035 D1). Server-only: read from the environment. */
export const FREE_REWRITES = Number(process.env.FIX_FREE_TOTAL) || 3;
