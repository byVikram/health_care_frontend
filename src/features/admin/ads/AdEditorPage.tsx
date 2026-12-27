// src/features/admin/ads/AdEditorPage.tsx
//
// One advertisement: where it shows, for how long, what it says and where a tap goes, with the banner drawn as you type.
import { Box } from '@mui/material'
import { useEffect, useState, type ChangeEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import ContentImageField from '../../../components/admin/ContentImageField'
import AdBanner from '../../../components/common/AdBanner/AdBanner'
import { AD_TONES, SIDE_AD_HEIGHT, type AdTone } from '../../../components/common/AdBanner/adTones'
import AppDatePicker from '../../../components/common/DatePicker/AppDatePicker'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BUTTON, CAPS, CARD } from '../verification/consoleStyles'
import { AD_STATUS } from './adFormat'
import { getAd, getAdOptions, saveAd } from './adsService'
import type { AdInput, AdOptions, AdRow } from './types'

const EMPTY: AdInput = {
	title: '',
	description: '',
	cta_label: 'Learn more',
	tone: 'mint',
	image_url: '',
	placement: 'home',
	link: '',
	start_date: null,
	end_date: null,
	publish: false,
}

const valuesOf = (ad: AdRow): AdInput => ({
	title: ad.title,
	description: ad.description ?? '',
	cta_label: ad.cta_label ?? '',
	tone: ad.tone ?? 'ink',
	image_url: ad.image_url ?? '',
	placement: ad.placement ?? 'home',
	link: ad.link,
	start_date: ad.start_date,
	end_date: ad.end_date,
	publish: ad.status !== 'draft',
})

const PANEL = { ...CARD, p: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }
const PRIMARY = { ...BUTTON, height: 40, px: '18px', fontSize: 14, fontWeight: 800 }
const FIELD = {
	width: '100%',
	boxSizing: 'border-box',
	height: 44,
	px: '14px',
	border: `1px solid ${DESK.field}`,
	borderRadius: '10px',
	font: 'inherit',
	fontSize: 14,
	color: DESK.ink,
	bgcolor: DESK.raised,
}
const choice = (on: boolean) => ({
	...BUTTON,
	minHeight: 36,
	px: '14px',
	fontSize: 13,
	fontWeight: 700,
	borderColor: on ? DESK.primary : DESK.lineStrong,
	bgcolor: on ? DESK.primarySoft : DESK.raised,
	color: on ? DESK.primary : DESK.ink,
})

export default function AdEditorPage() {
	const { id } = useParams()
	// A new key for each ad, so nothing typed for one carries over to another.
	return <Editor key={id ?? 'new'} id={id} />
}

function Editor({ id }: { id?: string }) {
	const navigate = useNavigate()
	const [values, setValues] = useState<AdInput>(EMPTY)
	const [ad, setAd] = useState<AdRow | null>(null)
	const [options, setOptions] = useState<AdOptions>({ placements: [], links: [] })
	const [loading, setLoading] = useState(!!id)
	const [busy, setBusy] = useState(false)

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const choices = await getAdOptions()
				if (!stale) setOptions(choices)
				if (!id) return
				const found = await getAd(id)
				if (stale) return
				setAd(found)
				setValues(valuesOf(found))
			} catch {
				// the request layer has already said why
				if (!stale && id) navigate(ROUTES.ADMIN.ADS, { replace: true })
			} finally {
				if (!stale) setLoading(false)
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [id, navigate])

	const set = <K extends keyof AdInput>(key: K, value: AdInput[K]) =>
		setValues((current) => ({ ...current, [key]: value }))

	const live = !!ad && ad.status !== 'draft'
	const placement = options.placements.find((p) => p.key === values.placement)

	const save = async (publish: boolean) => {
		if (!values.title.trim()) {
			toast.warning('Add a title first.')
			return
		}
		if (publish && !(values.link.trim() && values.start_date && values.end_date)) {
			toast.warning('Both dates and a link are needed to publish.')
			return
		}
		if (values.start_date && values.end_date && values.end_date < values.start_date) {
			toast.warning('The end date is before the start date.')
			return
		}
		setBusy(true)
		try {
			const res = await saveAd({ ...values, link: values.link.trim(), publish }, id)
			const state = res.data.status
			toast.success(
				state === 'draft'
					? 'Draft saved. It stays hidden until you publish it.'
					: state === 'scheduled'
						? 'Scheduled. It goes live on its start date.'
						: state === 'expired'
							? 'Saved, but the end date has passed, so it stays hidden.'
							: 'Published. It is live now.'
			)
			navigate(ROUTES.ADMIN.ADS)
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const label = (text: string, count?: string) => (
		<Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
			<Box component="span" sx={CAPS}>
				{text}
			</Box>
			{count && (
				<Box component="span" sx={{ fontSize: 12, color: DESK.faint }}>
					{count}
				</Box>
			)}
		</Box>
	)

	const text = (key: 'title' | 'description' | 'cta_label', name: string, max: number, placeholder: string) => (
		<Box component="label" sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
			{label(name, `${values[key].length}/${max}`)}
			<Box
				component="input"
				maxLength={max}
				placeholder={placeholder}
				value={values[key]}
				disabled={loading}
				onChange={(event: ChangeEvent<HTMLInputElement>) => set(key, event.target.value)}
				sx={FIELD}
			/>
		</Box>
	)

	const date = (key: 'start_date' | 'end_date', name: string) => (
		<Box sx={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
			{label(name)}
			<AppDatePicker
				value={values[key]}
				valueFormat="YYYY-MM-DD"
				disabled={loading}
				minDate={key === 'end_date' ? (values.start_date ?? undefined) : undefined}
				onChange={(value) => set(key, value)}
				size="small"
				fullWidth
				clearable
			/>
		</Box>
	)

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
				<Box
					component={Link}
					to={ROUTES.ADMIN.ADS}
					aria-label="Back to advertisements"
					sx={{ ...BUTTON, width: 36, height: 36 }}
				>
					<DeskIcon d={DESK_ICONS.chevronLeft} size={16} />
				</Box>
				<Box sx={{ flex: '1 1 320px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
					<Box component="h1" sx={{ m: 0, fontSize: 24, fontWeight: 800 }}>
						{id ? 'Edit advertisement' : 'New advertisement'}
					</Box>
					<StatusPill {...AD_STATUS[ad?.status ?? 'draft']} size="md" />
				</Box>
				<Box
					component="button"
					type="button"
					disabled={busy || loading}
					onClick={() => void save(false)}
					sx={PRIMARY}
				>
					{live ? 'Unpublish' : 'Save draft'}
				</Box>
				<Box
					component="button"
					type="button"
					disabled={busy || loading}
					onClick={() => void save(true)}
					sx={{ ...PRIMARY, bgcolor: DESK.primary, borderColor: DESK.primary, color: DESK.raised }}
				>
					{live ? 'Save changes' : 'Publish'}
				</Box>
			</Box>

			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px' }}>
				<Box sx={{ flex: '999 1 480px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
					<Box sx={PANEL}>
						{text('title', 'TITLE *', 60, 'Your advertisement title')}
						{text('description', 'DESCRIPTION', 140, 'A short line about the offer')}
						{text('cta_label', 'BUTTON LABEL', 30, 'Learn more')}
						<ContentImageField
							label="BANNER PICTURE (OPTIONAL)"
							kind="ads"
							previewHeight={140}
							value={values.image_url}
							disabled={busy || loading}
							onChange={(url) => set('image_url', url)}
							hint={`JPEG, PNG or WebP, up to 5 MB${placement ? `, about ${placement.size}` : ''}. Without one the colour below is used.`}
						/>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
							<Box component="span" sx={CAPS}>
								COLOUR
							</Box>
							{(Object.keys(AD_TONES) as AdTone[]).map((tone) => (
								<Box
									key={tone}
									component="button"
									type="button"
									aria-label={`${tone} colour`}
									aria-pressed={values.tone === tone}
									onClick={() => set('tone', tone)}
									sx={{
										width: 30,
										height: 30,
										borderRadius: '50%',
										border: 0,
										cursor: 'pointer',
										background: `linear-gradient(135deg, ${AD_TONES[tone][0]}, ${AD_TONES[tone][1]})`,
										boxShadow:
											values.tone === tone ? `0 0 0 2px #fff, 0 0 0 4px ${DESK.primary}` : 'none',
									}}
								/>
							))}
						</Box>
					</Box>

					<Box sx={PANEL}>
						{label('PLACEMENT *')}
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
							{options.placements.map((p) => (
								<Box
									key={p.key}
									component="button"
									type="button"
									aria-pressed={values.placement === p.key}
									onClick={() => set('placement', p.key)}
									sx={choice(values.placement === p.key)}
								>
									{p.label}
								</Box>
							))}
						</Box>
						{placement && <Box sx={{ fontSize: 12, color: DESK.muted }}>{placement.hint}.</Box>}
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
							{date('start_date', 'START DATE')}
							{date('end_date', 'END DATE')}
						</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>It comes down by itself after the end date.</Box>
						<Box component="label" sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
							{label('WHERE A TAP GOES')}
							<Box
								component="input"
								maxLength={500}
								placeholder="https:// link, or pick a page below"
								value={values.link}
								disabled={loading}
								onChange={(event: ChangeEvent<HTMLInputElement>) => set('link', event.target.value)}
								sx={FIELD}
							/>
						</Box>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
							{options.links.map((link) => (
								<Box
									key={link.path}
									component="button"
									type="button"
									aria-pressed={values.link === link.path}
									onClick={() => set('link', link.path)}
									sx={choice(values.link === link.path)}
								>
									{link.label}
								</Box>
							))}
						</Box>
					</Box>
				</Box>

				<Box sx={{ ...PANEL, flex: '1 1 320px', maxWidth: 440, position: { md: 'sticky' }, top: 16 }}>
					<Box component="h2" sx={{ m: 0, fontSize: 15, fontWeight: 800 }}>
						How it looks
					</Box>
					<AdBanner
						title={values.title || 'Your advertisement title'}
						description={values.description || 'A short line about the offer.'}
						cta={values.cta_label || 'Learn more'}
						tone={values.tone}
						imageUrl={values.image_url}
						height={values.placement === 'reads_side' ? SIDE_AD_HEIGHT : undefined}
					/>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>
						Shown to patients on the website
						{values.placement === 'reads_side' ? ' only' : ' and in the app'}, in{' '}
						{placement?.label ?? 'the chosen place'}, while it is published and between its dates.
					</Box>
				</Box>
			</Box>
		</Box>
	)
}
