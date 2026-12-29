// src/components/common/Modal/ReasonList.tsx
//
// The "Reason" choice of every cancel / decline dialog, as in the app's cancel sheet: a bold "Reason" (with a muted "(optional)") and
// the reasons to pick from. Short reasons ("Booked by mistake") are chips that wrap over a few lines, so the window stays short; long
// sentences (a doctor's decline reasons) are full-width rows with a round radio. Either way the picked one is tinted and, when the
// reason is optional, tapping it again clears it. The dialog owns the choice.
import { Box } from '@mui/material'
import { useId, useRef, type KeyboardEvent } from 'react'
import DeskIcon from '../Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

interface ReasonListProps {
	reasons: readonly string[]
	value: string
	onChange: (reason: string) => void
	/** The heading ("Reason"). */
	label?: string
	/** A reason need not be picked: the heading says "(optional)" and the picked one can be tapped off. */
	optional?: boolean
	disabled?: boolean
}

/** Longest reason that still sits well as a chip. */
const CHIP_MAX_CHARS = 32

export default function ReasonList({
	reasons,
	value,
	onChange,
	label = 'Reason',
	optional = false,
	disabled = false,
}: ReasonListProps) {
	const chips = reasons.every((reason) => reason.length <= CHIP_MAX_CHARS)
	const labelId = useId()
	const buttons = useRef<(HTMLButtonElement | null)[]>([])
	// one reason is a tab stop (the picked one, else the first); the arrow keys move the choice, as in any radio group
	const stop = Math.max(0, reasons.indexOf(value))
	const onKeyDown = (event: KeyboardEvent, index: number) => {
		const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key]
		if (!step || disabled) return
		event.preventDefault()
		const next = (index + step + reasons.length) % reasons.length
		onChange(reasons[next])
		buttons.current[next]?.focus()
	}
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
			<Box component="span" id={labelId} sx={{ fontSize: 14, fontWeight: 800, color: DESK.ink }}>
				{label}
				{optional ? (
					<Box component="span" sx={{ fontWeight: 400, color: DESK.muted }}>
						{' (optional)'}
					</Box>
				) : null}
			</Box>
			<Box
				role="radiogroup"
				aria-labelledby={labelId}
				sx={
					chips
						? { display: 'flex', flexWrap: 'wrap', gap: '8px' }
						: { display: 'flex', flexDirection: 'column', gap: '8px' }
				}
			>
				{reasons.map((reason, index) => {
					const on = reason === value
					return (
						<Box
							key={reason}
							component="button"
							type="button"
							role="radio"
							ref={(el: HTMLButtonElement | null) => {
								buttons.current[index] = el
							}}
							tabIndex={index === stop ? 0 : -1}
							onKeyDown={(e: KeyboardEvent) => onKeyDown(e, index)}
							aria-checked={on}
							disabled={disabled}
							onClick={() => onChange(on && optional ? '' : reason)}
							sx={{
								boxSizing: 'border-box',
								fontFamily: 'inherit',
								fontSize: 14,
								fontWeight: on ? 800 : 600,
								color: on ? DESK.primaryDark : DESK.ink,
								border: `1px solid ${on ? DESK.primary : DESK.lineStrong}`,
								bgcolor: on ? DESK.primarySoft : DESK.raised,
								cursor: disabled ? 'default' : 'pointer',
								transition: 'background-color 120ms, border-color 120ms',
								'&:hover': disabled ? undefined : { borderColor: DESK.primary },
								'&:focus-visible': { outline: `2px solid ${DESK.primary}`, outlineOffset: 2 },
								...(chips
									? {
											height: 38,
											px: '14px',
											borderRadius: '9999px',
											display: 'inline-flex',
											alignItems: 'center',
											gap: '6px',
										}
									: {
											width: '100%',
											minHeight: 44,
											p: '9px 14px',
											borderRadius: '12px',
											textAlign: 'left',
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'space-between',
											gap: '12px',
										}),
							}}
						>
							{chips && on ? <DeskIcon d={DESK_ICONS.check} size={14} strokeWidth={3} /> : null}
							{reason}
							{chips ? null : (
								<Box
									component="span"
									aria-hidden="true"
									sx={{
										width: 20,
										height: 20,
										flexShrink: 0,
										boxSizing: 'border-box',
										borderRadius: '9999px',
										border: on ? `6px solid ${DESK.primary}` : `2px solid ${DESK.fainter}`,
										bgcolor: DESK.raised,
									}}
								/>
							)}
						</Box>
					)
				})}
			</Box>
		</Box>
	)
}
