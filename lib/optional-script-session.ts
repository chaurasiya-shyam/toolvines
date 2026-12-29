/**
 * A third-party script cannot be unloaded safely in an SPA. Remember activation
 * for the lifetime of this document; never reset the marker without navigation.
 */
let optionalScriptsStarted = false;
let reloadRequested = false;

export function markOptionalScriptStarted(): void {
  if (typeof window !== 'undefined') optionalScriptsStarted = true;
}

export function hasOptionalScriptsStarted(): boolean {
  return optionalScriptsStarted;
}

export function requestCleanDocument(): void {
  if (typeof window === 'undefined' || reloadRequested) return;
  reloadRequested = true;
  window.location.reload();
}
