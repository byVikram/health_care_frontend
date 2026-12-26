// src/features/admin/verification/documentState.ts
import type { ApplicationDocument } from './verificationService'

export const RE_UPLOAD_REASONS = [
	'Blurry or unreadable',
	'Expired',
	'Name doesn’t match',
	'Wrong document',
	'Cropped or incomplete',
] as const

/** The chip beside a document, and the colour of its status line. */
export const documentState = ({ url, status }: Pick<ApplicationDocument, 'url' | 'status'>) => {
	if (!url) return { label: 'Missing', bg: '#FDECEA', fg: '#B42318' }
	if (status === 'approved') return { label: 'Verified', bg: '#E6F4EC', fg: '#1E7A4E' }
	if (status === 'reupload') return { label: 'Re-upload asked', bg: '#F0F3F3', fg: '#5B6B6E' }
	if (status === 'rejected') return { label: 'Rejected', bg: '#FDECEA', fg: '#B42318' }
	return { label: 'Needs check', bg: '#FDF1DC', fg: '#8A5300' }
}
