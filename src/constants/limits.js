// Practical per-browser limits. These keep the interface responsive without
// restricting normal API-testing workflows.
export const LIMITS = Object.freeze({
  collections: 100,
  savedRequestsPerCollection: 100,
  paramsPerRequest: 50,
  headersPerRequest: 50,
});
