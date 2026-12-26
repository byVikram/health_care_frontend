// src/features/admin/shared/people/SupportNotes.tsx
//
// The support team's notes about one person, newest first, and the box to add one.
import { Box } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import AvatarTile from '../../../../components/common/Avatar/AvatarTile'
import { DESK } from '../../../../styles/deskTokens'
import { BUTTON } from '../../verification/consoleStyles'
import { initialsOf } from '../../verification/verificationFormat'
import { whenText } from './peopleFormat'
import { addSupportNote, getSupportNotes } from './peopleService'
import type { SupportNote } from './peopleTypes'
import { SectionCard, TwoColumns } from './RecordParts'

const QUICK = ['Called the user.', 'Escalated to ops.', 'Asked for a callback.']
const MAX_LENGTH = 2000

export default function SupportNotes({ userId }: { userId: string }) {
	const [notes, setNotes] = useState<SupportNote[] | null>(null)
	const [body, setBody] = useState('')
	const [busy, setBusy] = useState(false)

	const load = useCallback(async () => {
		try {
			setNotes(await getSupportNotes(userId))
		} catch {
			setNotes([]) // the request layer has already said why
		}
	}, [userId])

	useEffect(() => {
		void load()
	}, [load])

	const save = async () => {
		setBusy(true)
		try {
			await addSupportNote(userId, body.trim())
			toast.success('Note saved')
			setBody('')
			await load()
		} catch {
			// as above
		} finally {
			setBusy(false)
		}
	}

	return (
		<TwoColumns
			side={
				<SectionCard title="Add a note">
					<Box
						component="textarea"
						aria-label="Note"
						value={body}
						maxLength={MAX_LENGTH}
						placeholder="What did the user ask, and what did you do?"
						onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => setBody(event.target.value)}
						sx={{
							width: '100%',
							boxSizing: 'border-box',
							minHeight: 110,
							resize: 'vertical',
							p: '10px 12px',
							borderRadius: '10px',
							border: `1px solid ${DESK.field}`,
							fontFamily: 'inherit',
							fontSize: 14,
							color: DESK.ink,
							'&:focus': { outline: 'none', borderColor: DESK.primary },
						}}
					/>
					<Box sx={{ fontSize: 12, fontWeight: 700, color: DESK.muted }}>Quick notes</Box>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', mt: '-6px' }}>
						{QUICK.map((text) => (
							<Box
								key={text}
								component="button"
								type="button"
								onClick={() =>
									setBody((current) => `${current.trim()} ${text}`.trim().slice(0, MAX_LENGTH))
								}
								sx={{
									...BUTTON,
									height: 30,
									px: '10px',
									borderRadius: '999px',
									fontSize: 12,
									fontWeight: 700,
								}}
							>
								{text.replace('.', '')}
							</Box>
						))}
					</Box>
					<Box
						component="button"
						type="button"
						disabled={busy || !body.trim()}
						onClick={() => void save()}
						sx={{
							...BUTTON,
							height: 40,
							bgcolor: DESK.primary,
							borderColor: DESK.primary,
							color: DESK.raised,
							fontSize: 14,
							fontWeight: 800,
							'&:disabled': { opacity: 0.55 },
						}}
					>
						Save
					</Box>
				</SectionCard>
			}
		>
			<SectionCard title="Support notes">
				{notes === null && <Box sx={{ fontSize: 14, color: DESK.muted }}>Loading…</Box>}
				{notes?.length === 0 && (
					<Box sx={{ fontSize: 14, color: DESK.muted }}>
						No notes yet. Add one after every call so the next person has context.
					</Box>
				)}
				{notes?.map((note) => (
					<Box
						key={note.id}
						sx={{ display: 'flex', gap: '10px', borderTop: `1px solid ${DESK.lineSoft}`, pt: '12px' }}
					>
						<AvatarTile
							initials={initialsOf(note.author)}
							size={32}
							radius="round"
							bg={DESK.primarySoft}
							ink={DESK.primary}
						/>
						<Box sx={{ minWidth: 0 }}>
							<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: '8px' }}>
								<Box component="b" sx={{ fontSize: 14 }}>
									{note.author}
								</Box>
								<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
									{whenText(note.minutes_ago, true)}
								</Box>
							</Box>
							<Box sx={{ fontSize: 14, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
								{note.body}
							</Box>
						</Box>
					</Box>
				))}
			</SectionCard>
		</TwoColumns>
	)
}
