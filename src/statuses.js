// The three library statuses: the value stored in the database and the label
// shown to readers.
export const STATUSES = [
  { value: 'want_to_read', label: 'Want to read' },
  { value: 'reading', label: 'Reading' },
  { value: 'finished', label: 'Finished' },
]

// Label for a status value, or undefined for anything else.
export function statusLabel(value) {
  return STATUSES.find((status) => status.value === value)?.label
}
