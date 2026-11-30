// src/features/doctor/profile/components/AvailabilityTimeOff.tsx
//
// "Time off & special hours": the doctor's saved date overrides for the chosen clinic (blocked windows and extra hours), each with a
// Remove, and an Add that opens the date-and-slots view (the existing flow that creates them).
import { useCallback, useEffect, useState } from 'react'
import { Box } from '@mui/material'
import dayjs from 'dayjs'
import { toast } from 'react-toastify'
import DeskButton from '../../../../components/common/Button/DeskButton'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import ProfileCard, { IconAction } from '../../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../../components/common/ProfileShell/profileIcons'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import { deleteSlotOverride, getSlotOverrides, type SlotOverrideItem } from '../../doctorService'

interface AvailabilityTimeOffProps {
	/** The clinic on screen (its public id): only its overrides are listed. */
	hospitalId: string
	/** Opens the view where dates are blocked or opened. */
	onAdd: () => void
	/** Changes whenever the doctor saves date slots, so the list reloads. */
	refreshKey?: number
}

const clock = (time: string) => {
	const [h, m] = time.split(':').map(Number)
	return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

export default function AvailabilityTimeOff({ hospitalId, onAdd, refreshKey = 0 }: AvailabilityTimeOffProps) {
	const [items, setItems] = useState<SlotOverrideItem[]>([])
	const [loading, setLoading] = useState(true)
	const [removingId, setRemovingId] = useState<number | null>(null)

	const load = useCallback(async () => {
		try {
			setItems(await getSlotOverrides())
		} catch (err) {
			console.error('Failed to load the date overrides', err)
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		void load()
	}, [load, refreshKey])

	const today = dayjs().format('YYYY-MM-DD')
	const upcoming = items
		.filter((o) => o.hospital_public_id === hospitalId && o.date >= today)
		.sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time))

	const remove = async (id: number) => {
		setRemovingId(id)
		try {
			await deleteSlotOverride(id)
			toast.success('Removed')
			await load()
		} catch (err) {
			console.error('Failed to remove the override', err)
		} finally {
			setRemovingId(null)
		}
	}

	return (
		<ProfileCard
			title="Time off & special hours"
			sub="Block days you're away, or change the hours for one date."
			span={1}
			action={<DeskButton label="Add" kind="primary" size="md" icon={DESK_ICONS.plus} fullWidth={false} onClick={onAdd} />}
		>
			{loading ? null : upcoming.length === 0 ? (
				<Box sx={{ fontSize: 13, color: DESK.muted }}>Nothing planned. Add a date to block it or open extra hours.</Box>
			) : (
				<Box sx={{ display: 'flex', flexDirection: 'column' }}>
					{upcoming.map((o) => (
						<Box
							key={o.id}
							sx={{ display: 'flex', alignItems: 'center', gap: '12px', py: '10px', borderBottom: `1px solid ${DESK.lineSoft}`, '&:last-of-type': { borderBottom: 0 } }}
						>
							<Box sx={{ flex: 1, minWidth: 0 }}>
								<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
									<Box sx={{ fontSize: 14, fontWeight: 800 }}>{dayjs(o.date).format('ddd, DD/MM/YYYY')}</Box>
									<StatusPill tone={o.is_blocked ? 'bad' : 'move'} label={o.is_blocked ? 'Time off' : 'Special hours'} />
								</Box>
								<Box sx={{ fontSize: 13, color: DESK.muted }}>
									{clock(o.start_time)} – {clock(o.end_time)} · {o.appointment_mode === 'video_call' ? 'Video call' : 'Clinic visit'}
									{o.reason ? ` · ${o.reason}` : ''}
								</Box>
							</Box>
							<IconAction
								icon={PROFILE_ICONS.trash}
								label="Remove"
								danger
								disabled={removingId === o.id}
								onClick={() => void remove(o.id)}
							/>
						</Box>
					))}
				</Box>
			)}
		</ProfileCard>
	)
}
