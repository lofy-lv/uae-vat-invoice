/**
 * Puts the API's field errors ({ field, message } details) on the matching form inputs.
 * Returns true if at least one was shown inline, so the caller only toasts otherwise.
 */
export function applyServerErrors(error, setError, fieldNames) {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details)) return false;

  let applied = false;
  for (const { field, message } of details) {
    if (fieldNames.some((name) => field === name || field.startsWith(`${name}.`))) {
      setError(field, { type: 'server', message }, { shouldFocus: !applied });
      applied = true;
    }
  }
  return applied;
}
