// src/features/consultation/components/ReferralCard.tsx
//
// "Refer to another doctor" of Today's consultation (the same as the mobile app's menu action): the doctor picks who, and confirming it
// MAKES THE REFERRAL (`createReferral`: the patient is told and the other doctor sees who referred), then the card reads "Referral sent"
// (no Change or Remove: both already know). It also goes as ONE LINE of the notes ("Referred to Dr X (Cardiology): note"). A failure
// shows inside the dialog, so the doctor knows nothing was sent. Only the doctor's SAVED doctors show until they search.
import { useEffect, useState } from 'react'
import axios from 'axios'
import {
	Avatar,
	Box,
	CircularProgress,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	InputAdornment,
	TextField,
	Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import BookmarkIcon from '@mui/icons-material/Bookmark'
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder'
import AppButton from '../../../components/common/Button/AppButton'
import { customCardStyle } from '../../../styles/commonStyles'
import { DESK } from '../../../styles/deskTokens'
import { buildS3Url } from '../../../utils/s3'
import { createReferral } from '../../../services/referralService'
import { getDoctors, getFavouriteDoctors, toggleFavouriteDoctor } from '../../doctor/doctorService'
import type { RxReferral } from '../consultationRx'

interface Props {
	referral: RxReferral | null
	/** The visit being consulted: the referral is made from it. */
	appointmentId: string | null
	disabled?: boolean
	onChange: (referral: RxReferral | null) => void
}

const SEARCH_DEBOUNCE_MS = 300
const PAGE_LIMIT = 20

/** A doctor in the picker: the saved ones and the search results are shown the same way. */
type PickDoctor = { id: string; name: string; speciality: string | null; place: string; avatar: string }

const initials = (name: string) =>
	name
		.replace(/^dr\.?\s+/i, '')
		.split(/\s+/)
		.slice(0, 2)
		.map((w) => w.charAt(0).toUpperCase())
		.join('')

function DoctorRow({
	doctor,
	on,
	saved,
	busy,
	onPick,
	onToggleSaved,
}: {
	doctor: PickDoctor
	on: boolean
	saved: boolean
	busy: boolean
	onPick: () => void
	onToggleSaved: () => void
}) {
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				mb: 0.5,
				bgcolor: on ? DESK.primarySoft : DESK.raised,
				border: '1px solid',
				borderColor: on ? DESK.primary : DESK.line,
				borderRadius: '8px',
			}}
		>
			<Box
				component="button"
				type="button"
				onClick={onPick}
				sx={{
					flex: 1,
					minWidth: 0,
					display: 'flex',
					alignItems: 'center',
					gap: 1.5,
					textAlign: 'left',
					px: 1.5,
					py: 1,
					bgcolor: 'transparent',
					border: 0,
					cursor: 'pointer',
				}}
			>
				<Avatar
					src={doctor.avatar || undefined}
					alt={doctor.name}
					sx={{ width: 40, height: 40, fontSize: '14px' }}
				>
					{initials(doctor.name)}
				</Avatar>
				<Box sx={{ minWidth: 0 }}>
					<Typography sx={{ fontWeight: 700, fontSize: '14px', color: DESK.ink }}>{doctor.name}</Typography>
					<Typography sx={{ fontSize: '12px', color: DESK.muted }}>
						{[doctor.speciality, doctor.place].filter(Boolean).join(' · ')}
					</Typography>
				</Box>
			</Box>
			<IconButton
				size="small"
				onClick={onToggleSaved}
				disabled={busy}
				aria-label={saved ? `Remove ${doctor.name} from saved doctors` : `Save ${doctor.name}`}
				aria-pressed={saved}
				sx={{ mr: 0.5, color: saved ? DESK.primary : DESK.faint }}
			>
				{saved ? <BookmarkIcon /> : <BookmarkBorderIcon />}
			</IconButton>
		</Box>
	)
}

const sectionLabel = {
	fontSize: '11px',
	fontWeight: 800,
	letterSpacing: '0.6px',
	color: DESK.muted,
	mt: 1,
	mb: 0.75,
} as const

/** The server's reason for a failed call (its `message`), or a plain fallback. */
const failureText = (err: unknown) =>
	(axios.isAxiosError(err) && (err.response?.data as { message?: string } | undefined)?.message) ||
	'Could not send the referral. Please try again.'

export default function ReferralCard({ referral, appointmentId, disabled = false, onChange }: Props) {
	const [open, setOpen] = useState(false)
	const [query, setQuery] = useState('')
	const [doctors, setDoctors] = useState<PickDoctor[]>([])
	const [saved, setSaved] = useState<PickDoctor[]>([])
	const [page, setPage] = useState(1)
	const [hasMore, setHasMore] = useState(false)
	const [loading, setLoading] = useState(false)
	const [failed, setFailed] = useState(false)
	const [picked, setPicked] = useState<PickDoctor | null>(null)
	// Rows whose save call is running (a quick second click sends no second toggle), and why the last one failed.
	const [pendingIds, setPendingIds] = useState<string[]>([])
	const [saveError, setSaveError] = useState<string | null>(null)
	const [note, setNote] = useState('')
	const [busy, setBusy] = useState(false)
	const [sendError, setSendError] = useState<string | null>(null)
	const [savedLoading, setSavedLoading] = useState(false)
	// Nothing searched yet: only the saved doctors show, and no page of other doctors is read.
	const browsing = query.trim() !== ''

	// The doctor's saved doctors (their colleagues), read each time the picker opens. Best-effort: without them the list is all doctors.
	useEffect(() => {
		if (!open) return
		let active = true
		const load = async () => {
			setSavedLoading(true)
			try {
				const res = await getFavouriteDoctors(true)
				if (!active || !res.success) return
				setSaved(
					(res.data?.favourites ?? []).map((d) => ({
						id: d.id,
						name: d.name,
						speciality: d.specialities?.[0] ?? null,
						place: d.location ?? '',
						avatar: buildS3Url(d.avatar_s3_key),
					}))
				)
			} catch {
				setSaved([])
			} finally {
				if (active) setSavedLoading(false)
			}
		}
		void load()
		return () => {
			active = false
		}
	}, [open])

	// Every other doctor, a page at a time, only once something is searched; a new search starts again from the first page.
	useEffect(() => {
		if (!open) return
		if (!browsing) {
			setDoctors([])
			setHasMore(false)
			setFailed(false)
			setLoading(false)
			return
		}
		let active = true
		const controller = new AbortController()
		setLoading(true)
		setFailed(false)
		const timer = setTimeout(
			async () => {
				try {
					const res = await getDoctors(
						{ search: query.trim() || undefined, limit: PAGE_LIMIT, page, exclude_self: true },
						controller.signal
					)
					if (!active) return
					const batch = (res.data ?? []).map<PickDoctor>((d) => ({
						id: d.id,
						name: d.name,
						speciality: d.specialities?.[0] ?? null,
						place: d.hospital?.name ?? d.location ?? '',
						avatar: buildS3Url(d.avatar_s3_key),
					}))
					setHasMore(batch.length >= PAGE_LIMIT)
					// A page can repeat the doctor the one before ended on: keep each once.
					setDoctors((prev) => {
						if (page === 1) return batch
						const seen = new Set(prev.map((d) => d.id))
						return [...prev, ...batch.filter((d) => !seen.has(d.id))]
					})
				} catch {
					if (active && !controller.signal.aborted) {
						setFailed(true)
						setHasMore(false)
					}
				} finally {
					if (active) setLoading(false)
				}
			},
			page === 1 ? SEARCH_DEBOUNCE_MS : 0
		)
		return () => {
			active = false
			controller.abort()
			clearTimeout(timer)
		}
	}, [open, browsing, query, page])

	/** Saves the doctor or removes them from the saved doctors. The row changes at once; a failure puts it back and says so. */
	const toggleSaved = async (doctor: PickDoctor) => {
		if (pendingIds.includes(doctor.id)) return
		const wasSaved = saved.some((d) => d.id === doctor.id)
		const apply = (on: boolean) =>
			setSaved((prev) =>
				on
					? prev.some((d) => d.id === doctor.id)
						? prev
						: [doctor, ...prev]
					: prev.filter((d) => d.id !== doctor.id)
			)
		apply(!wasSaved)
		setSaveError(null)
		setPendingIds((prev) => [...prev, doctor.id])
		try {
			const res = await toggleFavouriteDoctor(doctor.id, true)
			if (res.success === false) throw new Error(res.message)
		} catch {
			apply(wasSaved)
			setSaveError('Could not update your saved doctors. Please try again.')
		} finally {
			setPendingIds((prev) => prev.filter((id) => id !== doctor.id))
		}
	}

	const changeQuery = (text: string) => {
		setQuery(text)
		setPage(1)
	}

	// The saved doctors first (those that match the search), then everyone else.
	const needle = query.trim().toLowerCase()
	const savedShown = saved.filter(
		(d) => !needle || [d.name, d.speciality, d.place].join(' ').toLowerCase().includes(needle)
	)
	const savedIds = new Set(saved.map((d) => d.id))
	const others = doctors.filter((d) => !savedIds.has(d.id))

	const openPicker = () => {
		setPicked(null)
		setNote(referral?.note ?? '')
		setQuery('')
		setPage(1)
		setSaveError(null)
		setSendError(null)
		setOpen(true)
	}

	const closePicker = () => {
		if (!busy) setOpen(false)
	}

	// Makes the referral now. A 409 means this visit is already referred to that doctor: it stands, so the card says sent (without the note
	// typed here, which the server did not keep). Any other failure stays in the dialog.
	const confirm = async () => {
		if (!picked || !appointmentId) return
		setBusy(true)
		setSendError(null)
		let kept = note
		try {
			await createReferral(
				{
					appointment_id: appointmentId,
					referred_doctor_id: picked.id,
					...(note.trim() ? { notes: note.trim() } : {}),
				},
				{ suppressErrorToast: true }
			)
		} catch (err) {
			if (axios.isAxiosError(err) && err.response?.status === 409) {
				kept = ''
			} else {
				setSendError(failureText(err))
				setBusy(false)
				return
			}
		}
		onChange({
			doctor: { id: picked.id, name: picked.name, speciality: picked.speciality },
			note: kept,
			sent: true,
		})
		setBusy(false)
		setOpen(false)
	}

	return (
		<Box sx={{ ...customCardStyle, mb: 2 }} aria-label="Referral">
			<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
				<Box sx={{ minWidth: 0 }}>
					<Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
						{referral?.sent ? 'Referral sent' : 'Referral'}
					</Typography>
					<Typography sx={{ fontSize: '13px', color: DESK.muted }}>
						{referral
							? `${referral.doctor.name}${referral.doctor.speciality ? ` · ${referral.doctor.speciality}` : ''}`
							: 'Optional. Sent to the patient and the other doctor when you confirm.'}
					</Typography>
					{referral?.note.trim() && (
						<Typography sx={{ fontSize: '13px', color: DESK.inkSoft, mt: 0.25 }}>
							{referral.note.trim()}
						</Typography>
					)}
				</Box>
				{!disabled && !referral?.sent && (
					<Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
						<AppButton
							variant="outlined"
							size="small"
							borderRadius="20px"
							label={referral ? 'Change' : 'Refer'}
							onClick={openPicker}
						/>
						{referral && (
							<AppButton
								variant="text"
								size="small"
								borderRadius="20px"
								label="Remove"
								onClick={() => onChange(null)}
							/>
						)}
					</Box>
				)}
			</Box>

			<Dialog open={open} onClose={closePicker} maxWidth="xs" fullWidth>
				<DialogTitle sx={{ fontWeight: 700 }}>Refer to another doctor</DialogTitle>
				<DialogContent>
					<Typography sx={{ fontSize: '13px', color: DESK.muted, mb: 1.5 }}>
						Choose who should see the patient. They are told now, the other doctor sees who referred them,
						and it is added to the prescription. Your saved doctors show first; search for any other doctor.
					</Typography>
					<TextField
						fullWidth
						size="small"
						value={query}
						onChange={(e) => changeQuery(e.target.value)}
						placeholder="Search a doctor by name"
						slotProps={{
							input: {
								startAdornment: (
									<InputAdornment position="start">
										<SearchIcon sx={{ fontSize: 18, color: DESK.muted }} />
									</InputAdornment>
								),
							},
						}}
					/>
					{saveError && (
						<Typography sx={{ fontSize: '12px', color: DESK.danger, mt: 0.75 }}>{saveError}</Typography>
					)}
					<Box sx={{ mt: 1, maxHeight: 300, overflowY: 'auto' }}>
						{savedShown.length > 0 && (
							<>
								<Typography sx={sectionLabel}>SAVED DOCTORS</Typography>
								{savedShown.map((d) => (
									<DoctorRow
										key={d.id}
										doctor={d}
										on={picked?.id === d.id}
										saved={savedIds.has(d.id)}
										busy={pendingIds.includes(d.id)}
										onPick={() => setPicked(d)}
										onToggleSaved={() => void toggleSaved(d)}
									/>
								))}
							</>
						)}
						{others.length > 0 && (
							<>
								<Typography sx={sectionLabel}>
									{savedShown.length > 0 ? 'ALL DOCTORS' : 'DOCTORS'}
								</Typography>
								{others.map((d) => (
									<DoctorRow
										key={d.id}
										doctor={d}
										on={picked?.id === d.id}
										saved={savedIds.has(d.id)}
										busy={pendingIds.includes(d.id)}
										onPick={() => setPicked(d)}
										onToggleSaved={() => void toggleSaved(d)}
									/>
								))}
							</>
						)}
						{loading && (
							<Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
								<CircularProgress size={20} />
							</Box>
						)}
						{failed && (
							<Typography sx={{ fontSize: '13px', color: DESK.danger }}>
								Could not load doctors. Try again.
							</Typography>
						)}
						{savedLoading && !browsing && savedShown.length === 0 && (
							<Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
								<CircularProgress size={20} />
							</Box>
						)}
						{!savedLoading && !browsing && savedShown.length === 0 && (
							<Typography sx={{ fontSize: '13px', color: DESK.muted }}>
								You have no saved doctors yet. Search for the doctor to refer to.
							</Typography>
						)}
						{browsing && !loading && !failed && savedShown.length === 0 && others.length === 0 && (
							<Typography sx={{ fontSize: '13px', color: DESK.muted }}>No doctors found.</Typography>
						)}
						{!loading && hasMore && (
							<AppButton
								variant="text"
								size="small"
								label="Show more doctors"
								onClick={() => setPage((n) => n + 1)}
							/>
						)}
					</Box>
					<TextField
						fullWidth
						multiline
						minRows={2}
						size="small"
						value={note}
						onChange={(e) => setNote(e.target.value)}
						placeholder="Note for the doctor (optional)"
						sx={{ mt: 1.5 }}
						slotProps={{ htmlInput: { maxLength: 300 } }}
					/>
					{sendError && (
						<Typography role="alert" sx={{ fontSize: '13px', color: DESK.danger, mt: 1 }}>
							{sendError}
						</Typography>
					)}
				</DialogContent>
				<DialogActions sx={{ px: 3, pb: 2 }}>
					<AppButton
						variant="outlined"
						label="Cancel"
						borderRadius="20px"
						disabled={busy}
						onClick={closePicker}
					/>
					<AppButton
						variant="contained"
						borderRadius="20px"
						loading={busy}
						disabled={!picked || !appointmentId}
						label={picked ? `Refer to ${picked.name}` : 'Select a doctor'}
						onClick={() => void confirm()}
					/>
				</DialogActions>
			</Dialog>
		</Box>
	)
}
