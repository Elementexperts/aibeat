import { SUBMITTED_TOOLS } from '../data/submitted-tools'
import automated from '../data/automated-tools.json'
import { hasEditorialNotes } from '../lib/editorial-notes'

// Preserve the two legacy imports until their individual reviews are complete.
const missing = [
  ...SUBMITTED_TOOLS.filter(t => !/^2026-12-2[78]T/.test(t.directoryPublishedAt ?? '')),
  ...automated,
].filter(t => !hasEditorialNotes(t.pros, t.cons))
if (missing.length) throw new Error('Add distinct pros and cons for: ' + missing.map(t => t.slug).join(', '))
