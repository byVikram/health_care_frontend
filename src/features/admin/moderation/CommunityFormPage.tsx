// src/features/admin/moderation/CommunityFormPage.tsx
//
// Add or edit a community: the three fields and how the card looks in the app.
import { Box } from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import ConfirmModal from '../../../components/common/Modal/ConfirmModal'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BUTTON, CAPS, CARD } from '../verification/consoleStyles'
import { deleteCommunity, getCommunity, saveCommunity } from './moderationService'
import type { CommunityInput } from './types'

const EMPTY: CommunityInput = { title: '', description: '', link: '' }

const FIELDS: { key: keyof CommunityInput; label: string; placeholder: string; max: number; help?: string }[] = [
	{ key: 'title', label: 'TITLE', placeholder: 'e.g. Diabetes support group', max: 50 },
	{
		key: 'description',
		label: 'SHORT DESCRIPTION',
		placeholder: 'One line on who it’s for and what members talk about',
		max: 120,
	},
	{
		key: 'link',
		label: 'LINK',
		placeholder: 'https://',
		max: 500,
		help: 'For example a WhatsApp or Telegram group invite. It opens outside the app.',
	},
]

const PRIMARY = { ...BUTTON, height: 40, px: '18px', fontSize: 14, fontWeight: 800 }

export default function CommunityFormPage() {
	const { id } = useParams()
	const navigate = useNavigate()
	const [values, setValues] = useState<CommunityInput>(EMPTY)
	const [loading, setLoading] = useState(!!id)
	const [busy, setBusy] = useState(false)
	const [asking, setAsking] = useState(false)

	useEffect(() => {
		if (!id) return
		let stale = false
		const load = async () => {
			try {
				const found = await getCommunity(id)
				if (!stale)
					setValues({ title: found.title, description: found.description ?? '', link: found.link ?? '' })
			} catch {
				// the request layer has already said why
				if (!stale) navigate(ROUTES.ADMIN.COMMUNITIES, { replace: true })
			} finally {
				if (!stale) setLoading(false)
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [id, navigate])

	const complete =
		values.title.trim() &&
		values.description.trim().length <= 120 &&
		values.description.trim() &&
		values.link.trim()

	const submit = async (event: FormEvent) => {
		event.preventDefault()
		if (!complete || busy) return
		setBusy(true)
		try {
			const res = await saveCommunity(values, id)
			toast.success(res.message)
			navigate(ROUTES.ADMIN.COMMUNITIES)
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const remove = async () => {
		if (!id) return
		setBusy(true)
		try {
			const res = await deleteCommunity(id)
			toast.success(res.message)
			navigate(ROUTES.ADMIN.COMMUNITIES)
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
			setAsking(false)
		}
	}

	return (
		<Box
			component="form"
			onSubmit={submit}
			noValidate
			sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}
		>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
				<Box
					component={Link}
					to={ROUTES.ADMIN.COMMUNITIES}
					aria-label="Back to communities"
					sx={{ ...BUTTON, width: 36, height: 36 }}
				>
					<DeskIcon d={DESK_ICONS.chevronLeft} size={16} />
				</Box>
				<Box sx={{ flex: '1 1 320px' }}>
					<Box component="h1" sx={{ m: 0, fontSize: 24, fontWeight: 800 }}>
						{id ? 'Edit community' : 'Add community'}
					</Box>
					<Box sx={{ fontSize: 14, color: DESK.muted }}>
						A community is a link patients open from the Communities section of the app.
					</Box>
				</Box>
				{id && (
					<Box
						component="button"
						type="button"
						disabled={busy}
						onClick={() => setAsking(true)}
						sx={{ ...PRIMARY, color: DESK.danger }}
					>
						Delete
					</Box>
				)}
				<Box component={Link} to={ROUTES.ADMIN.COMMUNITIES} sx={PRIMARY}>
					Cancel
				</Box>
				<Box
					component="button"
					type="submit"
					disabled={!complete || busy || loading}
					sx={{
						...PRIMARY,
						bgcolor: DESK.primary,
						borderColor: DESK.primary,
						color: DESK.raised,
						'&:disabled': { opacity: 0.55 },
					}}
				>
					{id ? 'Save changes' : 'Add community'}
				</Box>
			</Box>

			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px' }}>
				<Box
					sx={{
						...CARD,
						flex: '999 1 480px',
						p: '18px',
						display: 'flex',
						flexDirection: 'column',
						gap: '16px',
					}}
				>
					<Box>
						<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
							Community details
						</Box>
						<Box sx={{ fontSize: 13, color: DESK.muted }}>All three fields are needed.</Box>
					</Box>
					{FIELDS.map((field) => (
						<Box
							key={field.key}
							component="label"
							sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
						>
							<Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
								<Box component="span" sx={CAPS}>
									{field.label} *
								</Box>
								{field.key !== 'link' && (
									<Box component="span" sx={{ fontSize: 12, color: DESK.faint }}>
										{values[field.key].length}/{field.max}
									</Box>
								)}
							</Box>
							<Box
								component="input"
								type={field.key === 'link' ? 'url' : 'text'}
								required
								maxLength={field.max}
								placeholder={field.placeholder}
								value={values[field.key]}
								disabled={loading}
								onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
									setValues((current) => ({ ...current, [field.key]: event.target.value }))
								}
								sx={{
									height: 44,
									px: '14px',
									border: `1px solid ${DESK.field}`,
									borderRadius: '10px',
									font: 'inherit',
									fontSize: 14,
									color: DESK.ink,
									'&:focus': { outline: `2px solid ${DESK.primary}`, outlineOffset: -1 },
								}}
							/>
							{field.help && <Box sx={{ fontSize: 12, color: DESK.muted }}>{field.help}</Box>}
						</Box>
					))}
				</Box>

				<Box sx={{ ...CARD, flex: '1 1 260px', p: '16px' }}>
					<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: '12px' }}>
						<Box sx={{ fontSize: 14, fontWeight: 800 }}>How it looks in the app</Box>
						<Box sx={{ fontSize: 12, color: DESK.faint }}>Live preview</Box>
					</Box>
					<Box sx={{ border: `4px solid ${DESK.hero}`, borderRadius: '18px', bgcolor: DESK.page, p: '12px' }}>
						<Box sx={{ fontSize: 13, fontWeight: 800, mb: '8px' }}>Communities</Box>
						<Box sx={{ ...CARD, p: '12px', overflowWrap: 'anywhere' }}>
							<Box sx={{ fontSize: 14, fontWeight: 800 }}>{values.title || 'Community title'}</Box>
							<Box sx={{ fontSize: 12, color: DESK.muted }}>
								{values.description || 'The short description shows here.'}
							</Box>
							<Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: '10px' }}>
								<Box
									sx={{
										borderRadius: '999px',
										bgcolor: DESK.primary,
										color: DESK.raised,
										fontSize: 12,
										fontWeight: 800,
										px: '14px',
										py: '5px',
									}}
								>
									Join ↗
								</Box>
							</Box>
						</Box>
					</Box>
				</Box>
			</Box>

			<ConfirmModal
				open={asking}
				variant="delete"
				title="Delete this community?"
				description={`“${values.title}” will be removed. To take it out of the app for a while, switch off “Show in app” instead.`}
				confirmLabel="Delete"
				loading={busy}
				onClose={() => setAsking(false)}
				onConfirm={() => void remove()}
			/>
		</Box>
	)
}
