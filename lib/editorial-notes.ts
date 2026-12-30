export function hasEditorialNotes(pros: unknown, cons: unknown): boolean {
  const seen = new Set<string>()
  for (const list of [pros, cons]) {
    if (!Array.isArray(list) || !list.length) return false
    for (const note of list) {
      if (typeof note !== 'string') return false
      const key = note.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!]+$/, '')
      if (key.length < 10 || /^(?:none|n\/a|tbd|placeholder|no (?:known )?(?:pros|cons|downsides|drawbacks)(?: yet| found| available)?)$/.test(key) || seen.has(key)) return false
      seen.add(key)
    }
  }
  return true
}
