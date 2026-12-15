// src/components/common/Modal/ReasonList.tsx
//
// The "Reason" list of every cancel / decline dialog, as in the app's cancel sheet: a bold "Reason" (with a muted "(optional)"), then one
// full-width row per reason, its round radio on the right, the picked row tinted. Tapping the picked row again clears it when the
// reason is optional. The dialog owns the choice.
import { Box } from '@mui/material'
import { DESK } from '../../../styles/deskTokens'

interface ReasonListProps {
	reasons: readonly string[]
	value: string
	onChange: (reason: string) => void
	/** The heading ("Reason"). */
	label?: string
	/** A reason need not be picked: the heading says "(optional)" and the picked row can be tapped off. */
	optional?: boolean
	disabled?: boolean
}

export default function ReasonList({
	reasons,
	value,
	onChange,
	label = 'Reason',
	optional = false,
	disabled = false,
}: ReasonListProps) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
			<Box component="span" id="reason-list-label" sx={{ fontSize: 14, fontWeight: 800, color: DESK.ink }}>
				{label}
				{optional ? (
					<Box component="span" sx={{ fontWeight: 400, color: DESK.muted }}>
						{' (optional)'}
					</Box>
				) : null}
			</Box>
			<Box
				role="radiogroup"
				aria-labelledby="reason-list-label"
				sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
			>
				{reasons.map((reason) => {
					const on = reason === value
					return (
						<Box
							key={reason}
							component="button"
							type="button"
							role="radio"
							aria-checked={on}
							disabled={disabled}
							onClick={() => onChange(on && optional ? '' : reason)}
							sx={{
								width: '100%',
								minHeight: 48,
								boxSizing: 'border-box',
								p: '10px 14px',
								borderRadius: '12px',
								border: `1px solid ${on ? DESK.primary : DESK.line}`,
								bgcolor: on ? DESK.primaryTint : DESK.raised,
								color: DESK.ink,
								fontFamily: 'inherit',
								fontSize: 14,
								fontWeight: 700,
								textAlign: 'left',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: '12px',
								cursor: disabled ? 'default' : 'pointer',
								'&:hover': disabled ? undefined : { borderColor: DESK.primary },
							}}
						>
							{reason}
							<Box
								component="span"
								aria-hidden="true"
								sx={{
									width: 22,
									height: 22,
									flexShrink: 0,
									boxSizing: 'border-box',
									borderRadius: '9999px',
									border: on ? `6px solid ${DESK.primary}` : `2px solid ${DESK.fainter}`,
									bgcolor: DESK.raised,
								}}
							/>
						</Box>
					)
				})}
			</Box>
		</Box>
	)
}
