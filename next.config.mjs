import {existsSync} from "node:fs"

// Decide once at build time. A damaged private dataset must still fail validation.
const summaryOnly = process.env.VERCEL === "1" || process.env.DASHBOARD_MODE === "summary" || !existsSync("phase2_cleaning")
export default {
  ...(process.env.DOCKER_BUILD === "1" ? {output:"standalone"} : {}),
  devIndicators:false,
  env:{DASHBOARD_SUMMARY_ONLY:summaryOnly?"yes":"no"},
  outputFileTracingExcludes:{"/*":["./phase1_profiling/**/*","./phase2_cleaning/**/*","./website_data/**/*"]}
}
