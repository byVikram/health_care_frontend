// src/features/doctor/home/LearnSection.tsx
//
// "Health reads & communities": the patient dashboard's Learn block (DashboardPageV2) on the doctor home. Articles / Blogs / Podcasts
// pills, a Communities card on the left (featured groups with Join / Joined) and a scrolling row of ReadCards on the right.
// Reads: GET /api/blogs?content_type=..., communities: GET /api/communities (featured), join and leave through useGroupJoin.
import { useEffect, useRef, useState } from 'react'
import { Box } from '@mui/material'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import AppSkeleton from '../../../components/common/Skeleton/AppSkeleton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { DESK, DESK_ICONS, DESK_TILES } from '../../../styles/deskTokens'
import { customScrollbar } from '../../../styles/commonStyles'
import { listBlogs, type BlogContentType, type BlogPost } from '../../../services/blogService'
import { listCommunityGroups, type CommunityGroup } from '../../../services/communityService'
import { ReadCard } from '../../portal/BlogListPage'
import { useGroupJoin } from '../../portal/readsHelpers'
import { CardNote, TextLink } from './homeCommon'
import { cardSx } from './homeStyles'

const TABS: { label: string; type: BlogContentType }[] = [
	{ label: 'Articles', type: 'article' },
	{ label: 'Blogs', type: 'blog' },
	{ label: 'Podcasts', type: 'podcast' },
]

const TILES = [DESK_TILES.clinic, DESK_TILES.clinicAlt, DESK_TILES.doctor, DESK_TILES.care] as const

interface Props {
	onViewAllReads: (type: BlogContentType) => void
	onExplore: () => void
	onOpenGroup: (group: CommunityGroup) => void
}

export default function LearnSection({ onViewAllReads, onExplore, onOpenGroup }: Props) {
	const [tab, setTab] = useState(TABS[0])
	const [posts, setPosts] = useState<BlogPost[] | null>(null)
	const [postsFailed, setPostsFailed] = useState(false)
	const [groups, setGroups] = useState<CommunityGroup[] | null>(null)
	const [groupsFailed, setGroupsFailed] = useState(false)
	const { toggle, busy } = useGroupJoin()
	const rail = useRef<HTMLDivElement>(null)
	const [canNext, setCanNext] = useState(false)

	useEffect(() => {
		let cancelled = false
		const run = async () => {
			setPosts(null)
			setPostsFailed(false)
			try {
				const res = await listBlogs(undefined, 1, 12, true, tab.type)
				if (!cancelled) setPosts(res.data ?? [])
			} catch {
				if (!cancelled) setPostsFailed(true)
			}
		}
		void run()
		return () => {
			cancelled = true
		}
	}, [tab.type])

	useEffect(() => {
		let cancelled = false
		const run = async () => {
			try {
				const res = await listCommunityGroups(true, { limit: 12 })
				if (!cancelled) setGroups(Array.isArray(res.data) ? res.data : [])
			} catch {
				if (!cancelled) setGroupsFailed(true)
			}
		}
		void run()
		return () => {
			cancelled = true
		}
	}, [])

	const updateNext = () => {
		const el = rail.current
		if (el) setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
	}
	useEffect(() => {
		const t = window.setTimeout(updateNext, 50)
		window.addEventListener('resize', updateNext)
		return () => {
			window.clearTimeout(t)
			window.removeEventListener('resize', updateNext)
		}
	}, [posts])

	return (
		<Box component="section" sx={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
			<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12px' }}>
				<Box>
					<Box sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', color: DESK.primary, textTransform: 'uppercase' }}>
						Learn
					</Box>
					<Box component="h2" sx={{ m: 0, fontSize: 26, lineHeight: '34px', fontWeight: 800, color: DESK.ink }}>
						Health reads &amp; communities
					</Box>
					<Box sx={{ fontSize: 14, color: DESK.muted }}>Written and reviewed by doctors.</Box>
				</Box>
				<TextLink label={`See all ${tab.label.toLowerCase()}`} onClick={() => onViewAllReads(tab.type)} />
			</Box>

			<Box role="tablist" aria-label="Content type" sx={{ display: 'flex', gap: '8px' }}>
				{TABS.map((t) => {
					const on = tab.type === t.type
					return (
						<Box
							key={t.type}
							component="button"
							type="button"
							role="tab"
							aria-selected={on}
							onClick={() => setTab(t)}
							sx={{
								px: '18px',
								py: '8px',
								borderRadius: '9999px',
								border: `1px solid ${on ? DESK.primary : DESK.line}`,
								bgcolor: on ? DESK.primary : DESK.raised,
								color: on ? '#fff' : DESK.ink,
								fontFamily: 'inherit',
								fontSize: 14,
								fontWeight: 800,
								cursor: 'pointer',
							}}
						>
							{t.label}
						</Box>
					)
				})}
			</Box>

			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(260px, 1fr) minmax(0, 2fr)' },
					gap: '20px',
					alignItems: 'stretch',
				}}
			>
				{/* Communities */}
				{groupsFailed ? null : (
					<Box sx={{ ...cardSx, p: '20px', display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: { md: 420 } }}>
						<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
							<Box component="h3" sx={{ m: 0, fontSize: 18, fontWeight: 800, color: DESK.ink }}>
								Communities
							</Box>
							<TextLink label="Explore" onClick={onExplore} />
						</Box>
						<Box sx={{ mt: '4px', fontSize: 13, lineHeight: '18px', color: DESK.muted }}>
							Talk to people going through the same thing, with doctors in the room.
						</Box>
						<Box
							sx={{
								mt: '8px',
								flex: 1,
								minHeight: 0,
								overflowY: 'auto',
								...customScrollbar,
							}}
						>
							{groups === null ? (
								[0, 1, 2, 3].map((i) => <AppSkeleton key={i} height={44} sx={{ mt: '10px', borderRadius: '12px' }} />)
							) : groups.length === 0 ? (
								<CardNote text="No communities to show yet." />
							) : (
								groups.map((group, index) => {
									const tile = TILES[index % TILES.length]
									const joined = !!group.is_joined
									return (
										<Box
											key={group.id}
											sx={{ display: 'flex', alignItems: 'center', gap: '12px', p: '12px 0', borderTop: `1px solid ${DESK.lineSoft}` }}
										>
											<Box
												component="button"
												type="button"
												onClick={() => onOpenGroup(group)}
												sx={{
													display: 'flex',
													alignItems: 'center',
													gap: '12px',
													flexGrow: 1,
													minWidth: 0,
													p: 0,
													border: 0,
													bgcolor: 'transparent',
													textAlign: 'left',
													fontFamily: 'inherit',
													cursor: 'pointer',
												}}
											>
												<Box
													component="span"
													sx={{
														width: 40,
														height: 40,
														flexShrink: 0,
														borderRadius: '12px',
														bgcolor: tile.bg,
														color: tile.ink,
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'center',
													}}
												>
													<DeskIcon d={DESK_ICONS.users} size={20} />
												</Box>
												<Box sx={{ minWidth: 0 }}>
													<Box sx={{ fontSize: 15, fontWeight: 800, color: DESK.ink, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
														{group.name}
													</Box>
													<Box sx={{ fontSize: 12.5, color: DESK.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
														{[group.category, group.group_type].filter(Boolean).join(' · ')}
													</Box>
												</Box>
											</Box>
											<Box
												component="button"
												type="button"
												disabled={busy}
												aria-pressed={joined}
												onClick={() =>
													void toggle(group.id, joined, (j) =>
														setGroups((prev) => (prev ?? []).map((g) => (g.id === group.id ? { ...g, is_joined: j } : g)))
													)
												}
												sx={{
													flexShrink: 0,
													height: 34,
													px: '16px',
													borderRadius: '9999px',
													border: `1.5px solid ${DESK.primary}`,
													bgcolor: joined ? DESK.primary : DESK.raised,
													color: joined ? '#fff' : DESK.ink,
													fontFamily: 'inherit',
													fontSize: 13,
													fontWeight: 800,
													cursor: 'pointer',
													'&:disabled': { opacity: 0.6, cursor: 'default' },
												}}
											>
												{joined ? 'Joined' : 'Join'}
											</Box>
										</Box>
									)
								})
							)}
						</Box>
					</Box>
				)}

				{/* Reads */}
				<Box sx={{ position: 'relative', minWidth: 0, gridColumn: groupsFailed ? { md: '1 / -1' } : undefined }}>
					{posts === null && !postsFailed ? (
						<AppSkeleton height={300} sx={{ borderRadius: '18px' }} />
					) : postsFailed ? (
						<Box sx={cardSx}>
							<CardNote text="Couldn’t load this." onRetry={() => setTab({ ...tab })} />
						</Box>
					) : posts && posts.length === 0 ? (
						<Box sx={cardSx}>
							<CardNote text="Nothing published here yet." />
						</Box>
					) : (
						<>
							<Box
								ref={rail}
								onScroll={updateNext}
								sx={{
									display: 'flex',
									gap: '16px',
									overflowX: 'auto',
									scrollSnapType: 'x proximity',
									scrollbarWidth: 'none',
									'&::-webkit-scrollbar': { display: 'none' },
									pb: '4px',
									height: '100%',
								}}
							>
								{(posts ?? []).map((post) => (
									<Box
										key={post.id || post.slug}
										sx={{
											flex: '0 0 300px',
											scrollSnapAlign: 'start',
											display: 'flex',
											'& > *': { flex: 1 },
											'& > a > div:first-of-type': { flex: 1, display: 'flex' },
											'& > a > div:first-of-type > div': { height: '100% !important', flex: 1 },
										}}
									>
										<ReadCard post={post} />
									</Box>
								))}
							</Box>
							{canNext && (posts?.length ?? 0) > 1 ? (
								<Box
									component="button"
									type="button"
									aria-label="Next"
									onClick={() => rail.current?.scrollBy({ left: 316, behavior: 'smooth' })}
									sx={{
										position: 'absolute',
										right: -6,
										top: '40%',
										width: 30,
										height: 30,
										p: 0,
										borderRadius: '50%',
										border: `1px solid ${DESK.line}`,
										bgcolor: DESK.raised,
										boxShadow: '0 2px 10px #12373E10',
										color: DESK.ink,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										cursor: 'pointer',
									}}
								>
									<ChevronRightIcon sx={{ fontSize: 18 }} />
								</Box>
							) : null}
						</>
					)}
				</Box>
			</Box>
		</Box>
	)
}
