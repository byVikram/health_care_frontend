// src/features/portal/CommunityForumPage.tsx
//
// "Communities": the groups patients can join. GET /api/communities gives a title, a short description and the link
// "Join" opens; the content team adds them in the admin console.
import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Box } from '@mui/material'
import JoinLink from '../../components/common/JoinLink/JoinLink'
import { DESK } from '../../styles/deskTokens'
import { ROUTES } from '../../constants/routes'
import { listCommunityGroups, type CommunityGroup } from '../../services/communityService'
import { Column, EmptyBox, Hero, Pager, ReadsPage, ReadsSubNav, SearchPill, SideCard, Svg } from './readsKit'
import { CommunityListSkeleton } from './readsSkeletons'
import { TONES, cardSx, focusSx, hoverCardSx, topicStyle, useUrlPage } from './readsHelpers'

const PER_PAGE = 8

export default function CommunityForumPage() {
	const [list, setGroups] = useState<CommunityGroup[]>([])
	const [pages, setPages] = useState(1)
	const [page, setPage] = useUrlPage()
	const needleRef = useRef('')
	const [loading, setLoading] = useState(true)
	const [failed, setFailed] = useState(false)
	const [q, setQ] = useState('')
	const [needle, setNeedle] = useState('')

	// The search text goes to the server a moment after typing stops; the page only resets when the search really changed.
	useEffect(() => {
		const t = setTimeout(() => {
			const v = q.trim()
			if (v === needleRef.current) return
			needleRef.current = v
			setNeedle(v)
			setPage(1)
		}, 350)
		return () => clearTimeout(t)
	}, [q, setPage])

	useEffect(() => {
		let active = true
		const load = async () => {
			setLoading(true)
			setFailed(false)
			try {
				const res = await listCommunityGroups({ search: needle, limit: PER_PAGE, page })
				if (!active) return
				const lastPage = Math.max(1, res.meta.pages)
				// A link to a page that no longer exists falls back to the last real page.
				if (page > lastPage) {
					setPage(lastPage)
					return
				}
				setGroups(res.data)
				setPages(lastPage)
			} catch {
				if (active) setFailed(true)
			} finally {
				if (active) setLoading(false)
			}
		}
		void load()
		return () => {
			active = false
		}
	}, [needle, page, setPage])

	return (
		<ReadsPage>
			<ReadsSubNav active="communities" />
			<Hero
				eyebrow="COMMUNITIES"
				title="Talk to people who get it"
				subtitle="Community groups for conditions and caregiving that you can join."
				crumbs={[{ label: 'Communities' }]}
			>
				<SearchPill
					value={q}
					onChange={setQ}
					placeholder="Search by condition or topic"
					label="Search communities"
				/>
			</Hero>

			<Column
				sx={{
					pt: '28px',
					pb: '64px',
					display: 'grid',
					gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 360px' },
					gap: { xs: '24px', lg: '28px' },
					alignItems: 'start',
				}}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
					{loading ? (
						<CommunityListSkeleton />
					) : failed ? (
						<EmptyBox
							title="We couldn’t load the communities"
							text="Check your connection and try again."
						/>
					) : (
						<>
							<Box
								sx={{
									display: 'grid',
									gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
									gap: '14px',
								}}
							>
								{list.map((g) => {
									const { tone, icon } = topicStyle(g.name)
									const [bg, ink] = TONES[tone]
									return (
										<Box
											key={g.id}
											sx={{
												...cardSx,
												...hoverCardSx,
												p: '20px',
												borderRadius: '18px',
												display: 'flex',
												flexDirection: 'column',
												gap: '12px',
											}}
										>
											<Box
												sx={{
													display: 'flex',
													alignItems: 'flex-start',
													gap: '14px',
													flexGrow: 1,
												}}
											>
												<Box
													sx={{
														flexShrink: 0,
														width: 52,
														height: 52,
														borderRadius: '14px',
														bgcolor: bg,
														color: ink,
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'center',
													}}
												>
													<Svg name={icon} size={26} />
												</Box>
												<Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
													<Box component="b" sx={{ fontSize: 17, lineHeight: '23px' }}>
														{g.name}
													</Box>
													<Box sx={{ fontSize: 14, lineHeight: '20px', color: DESK.muted }}>
														{g.description}
													</Box>
												</Box>
											</Box>
											<Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
												<JoinLink href={g.link} name={g.name} />
											</Box>
										</Box>
									)
								})}
							</Box>
							{list.length === 0 && (
								<EmptyBox
									title={needle ? `No communities match “${needle}”` : 'No communities yet'}
									text="Try a condition like diabetes or BP."
								/>
							)}
							<Pager page={page} pages={pages} onChange={setPage} />
						</>
					)}
				</Box>

				<Box
					component="aside"
					sx={{
						position: { xs: 'static', lg: 'sticky' },
						top: 88,
						display: 'flex',
						flexDirection: 'column',
						gap: '16px',
						minWidth: 0,
					}}
				>
					<SideCard title="How communities work">
						<Box
							component="ul"
							sx={{
								m: 0,
								pl: '18px',
								display: 'flex',
								flexDirection: 'column',
								gap: '8px',
								fontSize: 14,
								lineHeight: '20px',
								color: DESK.inkSoft,
							}}
						>
							<li>Join opens the group outside Karolahealth.</li>
							<li>The group’s own rules and privacy terms apply there.</li>
							<li>Advice there doesn’t replace a consultation.</li>
						</Box>
					</SideCard>
					<Box
						component={RouterLink}
						to={ROUTES.PUBLIC.HEALTH_QUESTIONS}
						sx={{
							...cardSx,
							...hoverCardSx,
							p: '20px 22px',
							color: DESK.ink,
							textDecoration: 'none',
							display: 'flex',
							alignItems: 'center',
							gap: '12px',
							...focusSx,
						}}
					>
						<Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
							<Box component="b" sx={{ fontSize: 15 }}>
								Need a private answer?
							</Box>
							<Box sx={{ fontSize: 13, color: DESK.muted }}>Ask a doctor, free</Box>
						</Box>
						<Box sx={{ display: 'flex', color: DESK.primary }}>
							<Svg name="chevron" size={18} />
						</Box>
					</Box>
				</Box>
			</Column>
		</ReadsPage>
	)
}
