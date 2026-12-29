let unsaved = false;

/** Remembers whether something was entered in the workspace, so leaving only warns when it matters. */
export function setUnsavedWork(value: boolean) {
  unsaved = value;
}

export function hasUnsavedWork() {
  return unsaved;
}
