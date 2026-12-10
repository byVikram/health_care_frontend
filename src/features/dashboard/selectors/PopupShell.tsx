// src/features/dashboard/selectors/PopupShell.tsx
//
// The frame of the V2 landing page's pop-ups (care at home, radiology, more services): a white rounded panel over a dimmed, blurred page, with a title,
// a subtitle and a close button. It grows OUT OF the tile that was clicked (design video): a small window opens at the tile with the full-size content
// clipped inside it, then widens and slides to the middle while the page dims. Closing plays it backwards into the tile.
import { useEffect, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Box, Dialog, IconButton, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { keyframes } from '@mui/material/styles'

const OPEN_MS = 440
const CLOSE_MS = 320
const START = 56 // the size of the small window at the tile
const DARK = '#12373E'
const MUTED = '#6B7F84'

const fadeBackdrop = keyframes`
	from { opacity: 0; }
	to { opacity: 1; }
`
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Keyframes that take the panel from a small window over `origin` to its full size. */
function growFrames(panel: DOMRect, origin: DOMRect | null) {
	const ox = origin ? origin.left + origin.width / 2 : panel.left + panel.width / 2
	const oy = origin ? origin.top + origin.height / 2 : panel.top + panel.height
	const dx = ox - (panel.left + panel.width / 2)
	const dy = oy - (panel.top + panel.height / 2)
	const insetX = (panel.width - START) / 2
	const insetY = (panel.height - START) / 2
	return [
		{ clipPath: `inset(${insetY}px ${insetX}px ${insetY}px ${insetX}px round 14px)`, transform: `translate(${dx}px, ${dy}px)`, opacity: 0.6 },
		{ clipPath: 'inset(0px 0px 0px 0px round 20px)', transform: 'translate(0px, 0px)', opacity: 1 },
	]
}

interface Props {
	open: boolean
	onClose: () => void
	/** The tile the pop-up grows out of (and shrinks back into). Without it the pop-up rises from the bottom of its own panel. */
	origin?: DOMRect | null
	title: string
	subtitle?: string
	/** Widest the panel gets, in px. */
	maxWidth?: number
	children: ReactNode
}

export default function PopupShell({ open, onClose, origin = null, title, subtitle, maxWidth = 1000, children }: Props) {
	// `mounted` outlives `open` by the closing animation
	const [mounted, setMounted] = useState(open)
	const [closing, setClosing] = useState(false)
	// the panel is in a portal, so it exists a render after `mounted`: keep it in state so the effects run when it appears
	const [panel, setPanel] = useState<HTMLDivElement | null>(null)

	// opening again while the closing animation still runs: stay mounted
	if (open && (!mounted || closing)) {
		setMounted(true)
		setClosing(false)
	}

	// opening: runs before the first paint, so the full-size panel is never seen
	useLayoutEffect(() => {
		const el = panel
		if (!open || !mounted || !el || reducedMotion()) return
		const anim = el.animate(growFrames(el.getBoundingClientRect(), origin), {
			duration: OPEN_MS,
			easing: 'cubic-bezier(.22,.9,.3,1)',
		})
		return () => anim.cancel()
	}, [open, mounted, origin, panel])

	// closing: back into the tile, then unmount
	useEffect(() => {
		if (open || !mounted) return
		const el = panel
		if (!el || reducedMotion()) {
			queueMicrotask(() => setMounted(false))
			return
		}
		queueMicrotask(() => setClosing(true))
		const anim = el.animate(growFrames(el.getBoundingClientRect(), origin).reverse(), {
			duration: CLOSE_MS,
			easing: 'cubic-bezier(.5,0,.75,.4)',
			fill: 'forwards',
		})
		let active = true
		const finish = () => {
			if (!active) return
			setMounted(false)
			setClosing(false)
		}
		anim.onfinish = finish
		return () => {
			active = false
			anim.cancel()
		}
	}, [open, mounted, origin, panel])

	return (
		<Dialog
			open={mounted}
			onClose={onClose}
			maxWidth={false}
			transitionDuration={0}
			slotProps={{
				backdrop: {
					sx: {
						bgcolor: 'rgba(18,55,62,0.55)',
						backdropFilter: 'blur(3px)',
						animation: `${fadeBackdrop} ${closing ? CLOSE_MS : OPEN_MS}ms ease both`,
						animationDirection: closing ? 'reverse' : 'normal',
						'@media (prefers-reduced-motion: reduce)': { animation: 'none' },
					},
				},
				paper: {
					ref: setPanel,
					sx: {
						width: `min(${maxWidth}px, calc(100% - 24px))`,
						m: 1.5,
						borderRadius: '20px',
						boxShadow: '0 30px 80px rgba(18,55,62,0.35)',
						overflow: 'hidden',
						maxHeight: 'calc(100% - 24px)',
					},
				},
			}}
			aria-labelledby="popup-shell-title"
		>
			<Box sx={{ position: 'relative', px: { xs: 2, md: 3 }, pt: 2.5, pb: 2.5, overflowY: 'auto' }}>
				<IconButton
					onClick={onClose}
					aria-label="Close"
					size="small"
					sx={{ position: 'absolute', top: 14, right: 14, width: 30, height: 30, bgcolor: '#EAF1F1', color: DARK, '&:hover': { bgcolor: '#DCE8E8' } }}
				>
					<CloseIcon sx={{ fontSize: 16 }} />
				</IconButton>

				<Box sx={{ pr: 5 }}>
					<Typography id="popup-shell-title" component="h2" sx={{ fontSize: 18, fontWeight: 800, color: DARK, lineHeight: 1.25 }}>
						{title}
					</Typography>
					{subtitle && <Typography sx={{ mt: 0.25, fontSize: 12.5, color: MUTED }}>{subtitle}</Typography>}
				</Box>

				{children}
			</Box>
		</Dialog>
	)
}
