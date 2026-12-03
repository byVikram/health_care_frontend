import React, { useState, useEffect, useRef } from 'react'
import { Box } from '@mui/material'
import { CARE_AI_ICONS, INK, MINT } from './chatTheme'
import PathIcon from './PathIcon'

const SIZE = 58
const HINT_VISIBLE_MS = 6000
// The hint is a one-off per app session, not per visit to a page.
let hintShown = false

interface FloatingChatButtonProps {
	onClick: () => void
	visible: boolean
}

export default function FloatingChatButton({ onClick, visible }: FloatingChatButtonProps) {
	const buttonRef = useRef<HTMLDivElement>(null)
	const [position, setPosition] = useState(() => {
		if (typeof window === 'undefined') return { x: 0, y: 0 }
		const padding = 24
		return {
			x: window.innerWidth - SIZE - padding,
			y: window.innerHeight - SIZE - padding,
		}
	})
	const [isDragging, setIsDragging] = useState(false)
	const dragStart = useRef({ x: 0, y: 0 })
	const pointerStart = useRef({ x: 0, y: 0 })
	const hasDragged = useRef(false)
	const [hint, setHint] = useState(!hintShown)

	useEffect(() => {
		if (!hint) return
		hintShown = true
		const timer = setTimeout(() => setHint(false), HINT_VISIBLE_MS)
		return () => clearTimeout(timer)
	}, [hint])

	// Handle screen resize to keep button in viewport
	useEffect(() => {
		const handleResize = () => {
			const padding = 24
			const buttonSize = SIZE
			setPosition((prev) => {
				const newX = prev.x > window.innerWidth / 2 
					? window.innerWidth - buttonSize - padding 
					: padding
				const newY = Math.max(
					padding, 
					Math.min(prev.y, window.innerHeight - buttonSize - padding)
				)
				return { x: newX, y: newY }
			})
		}
		window.addEventListener('resize', handleResize)
		return () => window.removeEventListener('resize', handleResize)
	}, [])

	const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
		e.currentTarget.setPointerCapture(e.pointerId)
		setIsDragging(true)
		dragStart.current = { x: position.x, y: position.y }
		pointerStart.current = { x: e.clientX, y: e.clientY }
		hasDragged.current = false
	}

	const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
		if (!isDragging) return
		const dx = e.clientX - pointerStart.current.x
		const dy = e.clientY - pointerStart.current.y
		if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
			hasDragged.current = true
		}

		const buttonSize = SIZE
		const padding = 16

		// Calculate new position with boundary checks
		const newX = Math.max(padding, Math.min(dragStart.current.x + dx, window.innerWidth - buttonSize - padding))
		const newY = Math.max(padding, Math.min(dragStart.current.y + dy, window.innerHeight - buttonSize - padding))

		setPosition({ x: newX, y: newY })
	}

	const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
		if (!isDragging) return
		e.currentTarget.releasePointerCapture(e.pointerId)
		setIsDragging(false)

		if (!hasDragged.current) {
			onClick()
			return
		}

		// Snap to nearest edge
		const buttonSize = SIZE
		const padding = 24
		const midPoint = window.innerWidth / 2
		const currentCenterX = position.x + buttonSize / 2

		const snapX = currentCenterX < midPoint 
			? padding 
			: window.innerWidth - buttonSize - padding

		setPosition((prev) => ({
			x: snapX,
			y: prev.y,
		}))
	}

	if (!visible) return null

	// The hint sits left of the button when it is on the right half of the screen, right of it otherwise.
	const onRight = position.x + SIZE / 2 > window.innerWidth / 2

	return (
		<Box
			ref={buttonRef}
			role="button"
			tabIndex={0}
			aria-label="Ask Care AI, your health assistant"
			onKeyDown={(e) => {
				if (e.key === 'Enter' || e.key === ' ') onClick()
			}}
			onPointerDown={handlePointerDown}
			onPointerMove={handlePointerMove}
			onPointerUp={handlePointerUp}
			sx={{
				position: 'fixed',
				left: position.x,
				top: position.y,
				width: SIZE,
				height: SIZE,
				zIndex: 9999,
				cursor: isDragging ? 'grabbing' : 'pointer',
				touchAction: 'none',
				userSelect: 'none',
				transition: isDragging ? 'none' : 'left 0.3s cubic-bezier(0.25, 0.8, 0.25, 1), top 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
				borderRadius: '50%',
				bgcolor: INK,
				border: '3px solid #fff',
				boxShadow: '0 8px 24px rgba(18, 55, 62, 0.28)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				'&:hover': { transform: 'scale(1.06)' },
				'&:active': { transform: 'scale(0.96)' },
			}}
		>
			<Box
				aria-hidden
				sx={{
					position: 'absolute',
					inset: -3,
					borderRadius: '50%',
					border: `2px solid ${MINT}`,
					pointerEvents: 'none',
					animation: 'care-ai-ring 1.8s ease-out infinite',
					'@keyframes care-ai-ring': {
						from: { opacity: 0.7, transform: 'scale(1)' },
						to: { opacity: 0, transform: 'scale(1.35)' },
					},
				}}
			/>
			<PathIcon d={CARE_AI_ICONS.sparkle} size={26} strokeWidth={1.9} color={MINT} />
			{hint && !isDragging && (
				<Box
					aria-hidden
					sx={{
						position: 'absolute',
						top: '50%',
						transform: 'translateY(-50%)',
						...(onRight ? { right: SIZE + 12 } : { left: SIZE + 12 }),
						width: 'max-content',
						py: 1,
						px: 1.5,
						borderRadius: '14px',
						bgcolor: '#fff',
						boxShadow: '0 8px 24px rgba(18, 55, 62, 0.18)',
						pointerEvents: 'none',
					}}
				>
					<Box sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 800, color: INK }}>Ask Care AI</Box>
					<Box sx={{ fontSize: 11, lineHeight: '15px', color: '#5B6B6E' }}>Symptoms, medicines, reports</Box>
				</Box>
			)}
		</Box>
	)
}
