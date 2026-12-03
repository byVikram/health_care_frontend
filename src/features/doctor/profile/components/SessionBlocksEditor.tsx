// src/features/doctor/profile/components/SessionBlocksEditor.tsx
//
// A day's time blocks by session (Morning / Afternoon / Evening): each block is a start and an end time, with its number of slots, a bin
// and, at the end of the session, "Add slot block". The weekly hours editor and the special days (a break, different hours) both use it.
import { Box, Tooltip } from '@mui/material'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import { IconAction } from '../../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../../components/common/ProfileShell/profileIcons'
import AppSelect from '../../../../components/common/Select/AppSelect'
import AppSkeleton from '../../../../components/common/Skeleton/AppSkeleton'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import type { SectionSlots, TimeSlot } from '../../../../types/doctor-profile'

import {
	MAX_BLOCKS_PER_SESSION,
	SESSIONS,
	defaultBlockEnd,
	formatTime,
	timeOptions,
	toMinutes,
	toTime,
	withCurrent,
} from './sessionBlocks'

interface SessionBlocksEditorProps {
	/** The blocks of the day, by session key. */
	sections: SectionSlots
	/** The length of a slot in minutes. */
	slotDuration: number
	onChange: (next: SectionSlots) => void
	/** What a block clashes with (another clinic's hours), '' when nothing: the row is marked and the text shown. */
	clashFor?: (block: TimeSlot) => string
	/** Show placeholders instead of the blocks. */
	loading?: boolean
}

export default function SessionBlocksEditor({
	sections,
	slotDuration,
	onChange,
	clashFor,
	loading = false,
}: SessionBlocksEditorProps) {
	/** Where the next block of a session would start (after the last one), or null when the session is full. */
	const nextBlockStart = (sessionKey: string, blocks: TimeSlot[]): number | null => {
		const session = SESSIONS.find((s) => s.key === sessionKey)
		if (!session || blocks.length >= MAX_BLOCKS_PER_SESSION) return null
		const start = blocks.length ? toMinutes(blocks[blocks.length - 1].end) : toMinutes(session.start)
		return start < toMinutes(session.end) ? start : null
	}

	const setBlocks = (sessionKey: string, blocks: TimeSlot[]) => onChange({ ...sections, [sessionKey]: blocks })

	const addSlot = (sessionKey: string) => {
		const session = SESSIONS.find((s) => s.key === sessionKey)
		const blocks = sections[sessionKey] ?? []
		const start = nextBlockStart(sessionKey, blocks)
		if (!session || start === null) return
		// a new block runs to the last whole slot before the end of its session (shorten it if needed)
		const end = defaultBlockEnd(start, toMinutes(session.end), slotDuration)
		setBlocks(sessionKey, [...blocks, { start: toTime(start), end: toTime(end) }])
	}

	const removeSlot = (sessionKey: string, index: number) =>
		setBlocks(
			sessionKey,
			(sections[sessionKey] ?? []).filter((_, i) => i !== index)
		)

	const updateSlotTime = (sessionKey: string, index: number, field: 'start' | 'end', value: string) => {
		const session = SESSIONS.find((s) => s.key === sessionKey)
		const blocks = sections[sessionKey] ?? []
		setBlocks(
			sessionKey,
			blocks.map((slot, i) => {
				if (i !== index) return slot
				if (field === 'end' || !session) return { ...slot, [field]: value }
				// the end that was chosen is kept while it still fits (at least one slot after the new start, and before the next
				// block or the session end); otherwise the new start brings the default end
				const limit = blocks[index + 1] ? toMinutes(blocks[index + 1].start) : toMinutes(session.end)
				const start = toMinutes(value)
				const chosenEnd = toMinutes(slot.end)
				const fits = chosenEnd >= start + slotDuration && chosenEnd <= limit
				return {
					...slot,
					start: value,
					end: fits ? slot.end : toTime(defaultBlockEnd(start, limit, slotDuration)),
				}
			})
		)
	}

	if (loading) {
		return (
			<Box sx={{ display: 'flex', flexDirection: 'column' }}>
				{SESSIONS.map((session) => (
					<Box key={session.key} sx={{ py: '14px' }}>
						<AppSkeleton width={150} height={18} sx={{ mb: 1 }} />
						<AppSkeleton width={240} height={40} />
					</Box>
				))}
			</Box>
		)
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column' }}>
			{SESSIONS.map((session, sessionIdx) => {
				const blocks = sections[session.key] ?? []
				// the button stays while the session has fewer than the maximum blocks; it is disabled when the last block already
				// reaches the end of the session (no room for another)
				const showAdd = blocks.length < MAX_BLOCKS_PER_SESSION
				const canAdd = nextBlockStart(session.key, blocks) !== null
				const windowStart = toMinutes(session.start)
				const windowEnd = toMinutes(session.end)

				const addIcon = showAdd ? (
					<Tooltip title={canAdd ? 'Add another time block' : 'Shorten the last block to add another one'}>
						<Box component="span" sx={{ display: 'inline-flex' }}>
							<IconAction
								icon={PROFILE_ICONS.plus}
								label="Add another time block"
								disabled={!canAdd}
								onClick={() => addSlot(session.key)}
							/>
						</Box>
					</Tooltip>
				) : null

				const addButton = showAdd ? (
					<Tooltip title={canAdd ? '' : 'Shorten the last block to add another one'}>
						<Box component="span" sx={{ display: 'inline-flex' }}>
							<Box
								component="button"
								type="button"
								disabled={!canAdd}
								onClick={() => addSlot(session.key)}
								sx={{
									height: 38,
									px: '14px',
									borderRadius: '10px',
									border: `1px solid ${DESK.lineStrong}`,
									bgcolor: DESK.raised,
									color: DESK.primary,
									fontSize: 14,
									fontWeight: 700,
									fontFamily: 'inherit',
									display: 'inline-flex',
									alignItems: 'center',
									gap: '6px',
									whiteSpace: 'nowrap',
									cursor: 'pointer',
									'&:hover:not(:disabled)': { bgcolor: DESK.primaryTint },
									'&:disabled': { opacity: 0.5, cursor: 'default' },
								}}
							>
								<DeskIcon d={DESK_ICONS.plus} size={15} />
								Add slot block
							</Box>
						</Box>
					</Tooltip>
				) : null

				return (
					<Box
						key={session.key}
						sx={{
							display: 'flex',
							flexDirection: 'column',
							gap: '10px',
							py: '16px',
							borderTop: sessionIdx === 0 ? 0 : `1px solid ${DESK.lineSoft}`,
						}}
					>
						<Box sx={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
							<Box
								component="span"
								sx={{
									fontSize: 12,
									fontWeight: 800,
									letterSpacing: '0.06em',
									textTransform: 'uppercase',
									color: DESK.ink,
								}}
							>
								{session.label}
							</Box>
							<Box component="span" sx={{ fontSize: 12, color: DESK.faint }}>
								({formatTime(session.start)} – {formatTime(session.end)})
							</Box>
						</Box>

						{blocks.length === 0 && (
							<Box sx={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
								<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
									No hours
								</Box>
								{addButton}
							</Box>
						)}

						{blocks.map((slot, slotIdx) => {
							const startChoices = timeOptions(windowStart, windowEnd, slotDuration, false).filter(
								(o) => slotIdx === 0 || o.value >= blocks[slotIdx - 1].end
							)
							// a block cannot run into the next one
							const endLimit = blocks[slotIdx + 1] ? toMinutes(blocks[slotIdx + 1].start) : windowEnd
							const endChoices = timeOptions(
								toMinutes(slot.start) + slotDuration,
								endLimit,
								slotDuration,
								true
							).filter((o) => o.value > slot.start)
							const clash = clashFor?.(slot) ?? ''
							const isLast = slotIdx === blocks.length - 1

							return (
								<Box key={slotIdx}>
									<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
										<AppSelect
											value={slot.start}
											onChange={(e) =>
												updateSlotTime(session.key, slotIdx, 'start', e.target.value)
											}
											size="small"
											error={Boolean(clash)}
											options={withCurrent(startChoices, slot.start)}
											sx={{ width: 150 }}
										/>
										<Box component="span" sx={{ display: 'flex', color: DESK.faint }}>
											<DeskIcon d={DESK_ICONS.refer} size={16} />
										</Box>
										<AppSelect
											value={slot.end}
											onChange={(e) =>
												updateSlotTime(session.key, slotIdx, 'end', e.target.value)
											}
											size="small"
											error={Boolean(clash)}
											options={withCurrent(endChoices, slot.end)}
											sx={{ width: 150 }}
										/>
										{isLast ? addIcon : null}
										<IconAction
											icon={PROFILE_ICONS.trash}
											label="Remove this time block"
											danger
											onClick={() => removeSlot(session.key, slotIdx)}
										/>
									</Box>
									{clash && (
										<Box role="alert" sx={{ mt: '4px', fontSize: 12, color: DESK.danger }}>
											Clashes with {clash}
										</Box>
									)}
								</Box>
							)
						})}
					</Box>
				)
			})}
		</Box>
	)
}
