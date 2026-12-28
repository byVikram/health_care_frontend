// src/features/admin/dashboard/officer/outcomes.ts
//
// The words and colours of a verification decision, in the list and on the week's chart.
import { DESK } from '../../../../styles/deskTokens'
import type { Outcome } from '../types'

export const OUTCOMES: Record<Outcome, { label: string; bg: string; fg: string; bar: string }> = {
	approved: { label: 'Approved', bg: DESK.successSoft, fg: DESK.success, bar: DESK.primary },
	sent_back: { label: 'Sent back', bg: DESK.warningSoft, fg: DESK.warning, bar: DESK.amber },
	rejected: { label: 'Rejected', bg: DESK.dangerSoft, fg: DESK.danger, bar: DESK.danger },
}
