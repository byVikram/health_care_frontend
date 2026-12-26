// src/features/admin/posts/PostEditorPage.tsx
//
// Write or edit a blog or article: preview it, keep it as a draft, publish it or take it back to drafts.
import { Box, Switch } from '@mui/material'
import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import ContentImageField from '../../../components/admin/ContentImageField'
import RichTextEditor from '../../../components/admin/RichTextEditor'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import ConfirmModal from '../../../components/common/Modal/ConfirmModal'
import SearchSelect from '../../../components/common/SearchSelect/SearchSelect'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import SegmentTabs from '../../../components/common/Tabs/SegmentTabs'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { dayText } from '../shared/people/peopleFormat'
import { BUTTON, CAPS, CARD } from '../verification/consoleStyles'
import { readMinutes, slugFrom, STATUS, TYPE_LABELS, wordCount } from './postFormat'
import PostPreview from './PostPreview'
import { getPost, getPostOptions, savePost, searchAuthorDoctors } from './postsService'
import type { AuthorDoctor, Post, PostStatus, PostType } from './types'

const SUGGESTED = ['Diabetes', 'Heart health', 'Women’s health', 'Child health', 'Home care', 'Nutrition']

const EMPTY = {
	content_type: 'article' as PostType,
	title: '',
	summary: '',
	content: '',
	category: '',
	image_url: '',
	is_featured: false,
	slug: '',
	doctor: null as AuthorDoctor | null,
}

type Values = typeof EMPTY

const valuesOf = (post: Post): Values => ({
	content_type: post.content_type,
	title: post.title,
	summary: post.summary ?? '',
	content: post.content,
	category: post.category,
	image_url: post.image_url ?? '',
	is_featured: post.is_featured,
	slug: post.slug,
	doctor: post.doctor,
})

const PRIMARY = { ...BUTTON, height: 40, px: '18px', fontSize: 14, fontWeight: 800 }

const FIELD = {
	width: '100%',
	boxSizing: 'border-box',
	px: '14px',
	border: `1px solid ${DESK.field}`,
	borderRadius: '10px',
	font: 'inherit',
	fontSize: 14,
	color: DESK.ink,
	bgcolor: DESK.raised,
	'&:focus': { outline: `2px solid ${DESK.primary}`, outlineOffset: -1 },
	'&:disabled': { bgcolor: DESK.chip, color: DESK.muted },
} as const

const PANEL = { ...CARD, p: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }

export default function PostEditorPage() {
	const { id } = useParams()
	// A new key for each post, so nothing typed for one carries over to another.
	return <Editor key={id ?? 'new'} id={id} />
}

function Editor({ id }: { id?: string }) {
	const navigate = useNavigate()
	const [values, setValues] = useState<Values>(EMPTY)
	const [saved, setSaved] = useState<Values>(EMPTY)
	const [post, setPost] = useState<Post | null>(null)
	const [used, setUsed] = useState<string[]>([])
	const [loading, setLoading] = useState(!!id)
	const [busy, setBusy] = useState(false)
	const [preview, setPreview] = useState(false)
	const [leaving, setLeaving] = useState(false)

	const load = useCallback(
		async (postId: string, stale: () => boolean) => {
			try {
				const found = await getPost(postId)
				if (stale()) return
				setPost(found)
				setValues(valuesOf(found))
				setSaved(valuesOf(found))
			} catch {
				// the request layer has already said why
				if (!stale()) navigate(ROUTES.ADMIN.BLOGS, { replace: true })
			} finally {
				if (!stale()) setLoading(false)
			}
		},
		[navigate]
	)

	useEffect(() => {
		if (!id) return
		let stale = false
		const run = async () => load(id, () => stale)
		run()
		return () => {
			stale = true
		}
	}, [id, load])

	useEffect(() => {
		let stale = false
		const run = async () => {
			try {
				const options = await getPostOptions()
				if (!stale) setUsed(options.categories)
			} catch {
				// the suggested categories are still offered
			}
		}
		run()
		return () => {
			stale = true
		}
	}, [])

	const dirty = JSON.stringify(values) !== JSON.stringify(saved)
	useEffect(() => {
		if (!dirty) return
		const warn = (event: BeforeUnloadEvent) => event.preventDefault()
		window.addEventListener('beforeunload', warn)
		return () => window.removeEventListener('beforeunload', warn)
	}, [dirty])

	const set = <K extends keyof Values>(key: K, value: Values[K]) =>
		setValues((current) => ({ ...current, [key]: value }))

	const published = post?.status === 'published'
	const linkFixed = !!post?.published_at
	const podcast = values.content_type === 'podcast'
	const words = wordCount(values.content)
	const categories = [...new Set([...SUGGESTED, ...used, ...(values.category ? [values.category] : [])])]
	const slug = values.slug || slugFrom(values.title)

	const save = async (status?: PostStatus) => {
		const goingLive = status === 'published' || (published && status === undefined)
		if (!values.title.trim()) {
			toast.warning('Add a title first.')
			return
		}
		if (goingLive && !podcast && (!values.category || (!words && !/<img\b/i.test(values.content)))) {
			toast.warning('Choose a category and write something before publishing.')
			return
		}
		setBusy(true)
		try {
			const { slug: typed, content_type, doctor, ...rest } = values
			const res = await savePost(
				{
					...rest,
					doctor_id: doctor?.id ?? '',
					// a podcast keeps its type; a published link never changes
					...(content_type === 'podcast' ? {} : { content_type }),
					...(!linkFixed && typed ? { slug: typed } : {}),
					...(status ? { status } : {}),
				},
				id
			)
			toast.success(res.message)
			setSaved(values)
			if (status === 'published') navigate(ROUTES.ADMIN.BLOGS)
			else if (!id) navigate(ROUTES.ADMIN.BLOG_EDIT.replace(':id', res.data.id), { replace: true })
			else await load(id, () => false)
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const primary = (label: string, run: () => void) => (
		<Box
			component="button"
			type="button"
			disabled={busy || loading}
			onClick={run}
			sx={{ ...PRIMARY, bgcolor: DESK.primary, borderColor: DESK.primary, color: DESK.raised }}
		>
			{label}
		</Box>
	)
	const secondary = (label: string, run: () => void) => (
		<Box component="button" type="button" disabled={busy || loading} onClick={run} sx={PRIMARY}>
			{label}
		</Box>
	)

	const author = post ? `By ${post.author_name} · ` : ''
	const state = dirty || !id ? 'Not saved yet' : published ? `Published ${dayText(post?.published_at)}` : 'Saved'

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
				<Box
					component={Link}
					to={ROUTES.ADMIN.BLOGS}
					aria-label="Back to blog and articles"
					onClick={(event: React.MouseEvent) => {
						if (!dirty) return
						event.preventDefault()
						setLeaving(true)
					}}
					sx={{ ...BUTTON, width: 36, height: 36 }}
				>
					<DeskIcon d={DESK_ICONS.chevronLeft} size={16} />
				</Box>
				<Box sx={{ flex: '1 1 320px' }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
						<Box component="h1" sx={{ m: 0, fontSize: 24, fontWeight: 800 }}>
							{`${id ? 'Edit' : 'New'} ${TYPE_LABELS[values.content_type].toLowerCase()}`}
						</Box>
						<StatusPill {...STATUS[post?.status ?? 'draft']} size="md" />
					</Box>
					<Box sx={{ fontSize: 14, color: DESK.muted }}>
						{author}
						{state}
					</Box>
				</Box>
				{secondary('Preview', () => setPreview(true))}
				{published ? (
					<>
						{secondary('Unpublish', () => void save('draft'))}
						{primary('Save changes', () => void save())}
					</>
				) : (
					<>
						{secondary('Save draft', () => void save('draft'))}
						{primary('Publish now', () => void save('published'))}
					</>
				)}
			</Box>

			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px' }}>
				<Box sx={{ ...PANEL, flex: '999 1 520px', minWidth: 0 }}>
					{!podcast && (
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-start' }}>
							<Box component="span" sx={CAPS}>
								TYPE
							</Box>
							<SegmentTabs
								ariaLabel="Type"
								value={values.content_type as 'blog' | 'article'}
								options={[
									{ value: 'blog', label: 'Blog' },
									{ value: 'article', label: 'Article' },
								]}
								onChange={(value) => set('content_type', value)}
							/>
						</Box>
					)}

					<Box component="label" sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
						<Box component="span" sx={CAPS}>
							TITLE *
						</Box>
						<Box
							component="input"
							maxLength={255}
							placeholder="Untitled"
							value={values.title}
							disabled={loading}
							onChange={(event: ChangeEvent<HTMLInputElement>) => set('title', event.target.value)}
							sx={{ ...FIELD, height: 48, fontSize: 18, fontWeight: 800 }}
						/>
					</Box>

					<Box component="label" sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
						<Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
							<Box component="span" sx={CAPS}>
								SUMMARY · SHOWN ON THE CARD
							</Box>
							<Box component="span" sx={{ fontSize: 12, color: DESK.faint }}>
								{values.summary.length}/300
							</Box>
						</Box>
						<Box
							component="textarea"
							rows={2}
							maxLength={300}
							placeholder="One line that tells readers what they will learn. Left empty, the start of the text is used."
							value={values.summary}
							disabled={loading}
							onChange={(event: ChangeEvent<HTMLTextAreaElement>) => set('summary', event.target.value)}
							sx={{ ...FIELD, py: '10px', resize: 'vertical' }}
						/>
					</Box>

					<ContentImageField
						label="COVER IMAGE"
						kind="blogs"
						previewHeight={200}
						value={values.image_url}
						disabled={busy || loading}
						onChange={(url) => set('image_url', url)}
					/>

					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
						<Box component="span" sx={CAPS}>
							{podcast ? 'DESCRIPTION' : 'ARTICLE'}
						</Box>
						<RichTextEditor
							value={values.content}
							onChange={(html) => set('content', html)}
							placeholder="Start writing here. Use short paragraphs and plain words."
						/>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>
							{words} words · about {readMinutes(words)} min read
						</Box>
					</Box>
				</Box>

				<Box sx={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
					<Box sx={PANEL}>
						<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
							Author
						</Box>
						<SearchSelect
							label="Doctor"
							placeholder="Search by name"
							value={values.doctor}
							disabled={busy || loading}
							search={searchAuthorDoctors}
							getKey={(doctor) => doctor.id}
							getLabel={(doctor) => doctor.name}
							getNote={(doctor) => doctor.speciality}
							getImage={(doctor) => doctor.avatar_url}
							emptyText="No verified doctor matches"
							onChange={(doctor) => set('doctor', doctor)}
						/>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>
							{values.doctor
								? 'Readers see this doctor as the author and can open their profile.'
								: 'Without a doctor, the post shows under your team.'}
						</Box>
					</Box>

					<Box sx={PANEL}>
						<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
							Settings
						</Box>
						<Box>
							<Box sx={{ ...CAPS, mb: '8px' }}>CATEGORY</Box>
							<Box
								role="group"
								aria-label="Category"
								sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}
							>
								{categories.map((category) => {
									const on = values.category === category
									return (
										<Box
											key={category}
											component="button"
											type="button"
											aria-pressed={on}
											onClick={() => set('category', category)}
											sx={{
												...BUTTON,
												height: 32,
												px: '12px',
												borderRadius: '999px',
												fontSize: 13,
												fontWeight: 700,
												...(on
													? {
															bgcolor: DESK.primarySoft,
															borderColor: DESK.primary,
															color: DESK.primary,
														}
													: {}),
											}}
										>
											{category}
										</Box>
									)
								})}
							</Box>
						</Box>

						<Box
							component="label"
							sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}
						>
							<Box>
								<Box sx={{ fontSize: 14, fontWeight: 700 }}>Feature at the top of Health reads</Box>
								<Box sx={{ fontSize: 12, color: DESK.muted }}>Up to 3 of each type.</Box>
							</Box>
							<Switch
								checked={values.is_featured}
								disabled={loading}
								onChange={(event) => set('is_featured', event.target.checked)}
							/>
						</Box>

						<Box component="label" sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
							<Box component="span" sx={CAPS}>
								LINK
							</Box>
							<Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
								<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
									/blogs/
								</Box>
								<Box
									component="input"
									maxLength={200}
									value={slug}
									disabled={loading || linkFixed}
									onChange={(event: ChangeEvent<HTMLInputElement>) =>
										set('slug', event.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'))
									}
									sx={{ ...FIELD, height: 40 }}
								/>
							</Box>
							<Box sx={{ fontSize: 12, color: DESK.muted }}>
								{linkFixed
									? 'This has been published, so its link stays as it is.'
									: 'Made from the title. It cannot be changed after publishing.'}
							</Box>
						</Box>
					</Box>

					<Box sx={{ ...PANEL, gap: '6px' }}>
						<Box sx={{ fontSize: 14, fontWeight: 800 }}>Where it shows</Box>
						<Box sx={{ fontSize: 13, color: DESK.muted }}>
							A published post shows in Health reads in the app and on the website. A draft shows nowhere.
						</Box>
					</Box>
				</Box>
			</Box>

			<PostPreview
				open={preview}
				onClose={() => setPreview(false)}
				title={values.title}
				category={values.category}
				imageUrl={values.image_url}
				content={values.content}
				byline={[
					values.doctor ? `By ${values.doctor.name}` : post ? `By ${post.written_by}` : '',
					values.doctor?.speciality,
					`${readMinutes(words)} min read`,
				]
					.filter(Boolean)
					.join(' · ')}
			/>

			<ConfirmModal
				open={leaving}
				variant="warning"
				title="Leave without saving?"
				description="What you changed here has not been saved."
				confirmLabel="Leave"
				onClose={() => setLeaving(false)}
				onConfirm={() => navigate(ROUTES.ADMIN.BLOGS)}
			/>
		</Box>
	)
}
