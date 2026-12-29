// What the patient ICU pages share besides components.
import { toast } from 'react-toastify'
import { phoneLabel } from '../icuFormat'

export const PAGE_WIDTH = { maxWidth: 1240, mx: 'auto', px: { xs: '16px', md: '24px' } } as const

/** Said when a "Call" link is pressed: on a computer without a phone app the number is what the family needs. */
export const announceCall = (number: string | null) => toast.info(`Calling the ICU helpdesk · ${phoneLabel(number)}`)
