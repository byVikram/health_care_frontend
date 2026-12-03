// src/components/common/ViewDocumentButton/ViewDocumentButton.tsx
//
// The eye button next to an uploaded document: opens it in a new tab so the person can check what they uploaded. Works for a file just
// picked in the browser (not saved yet) and for a stored one (the server's link). Renders nothing when there is nothing to open.
import { IconAction } from '../ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../ProfileShell/profileIcons'

interface ViewDocumentButtonProps {
	/** A file picked in the browser and not saved yet. */
	file?: File | null
	/** The link of a stored document (anything that is not a web link, such as a bare file name, is ignored). */
	url?: string | null
	label?: string
}

const isWebLink = (value?: string | null): value is string => !!value && /^https?:\/\//i.test(value)

export default function ViewDocumentButton({ file, url, label = 'View document' }: ViewDocumentButtonProps) {
	if (!file && !isWebLink(url)) return null

	const open = () => {
		if (file) {
			const objectUrl = URL.createObjectURL(file)
			window.open(objectUrl, '_blank', 'noopener')
			// give the new tab time to read it before the link is released
			window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
			return
		}
		window.open(url as string, '_blank', 'noopener,noreferrer')
	}

	return <IconAction icon={PROFILE_ICONS.eye} label={label} onClick={open} />
}
