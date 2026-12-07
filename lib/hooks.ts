/**
 * Legacy warm-up hook.
 *
 * Phase 1 cost-control: disabled on paid/always-on Render to avoid an extra
 * request on every page navigation. Keep the export so existing pages don't
 * need churn; it is intentionally a no-op.
 */
export function useWarmUp() {
  // no-op
}
