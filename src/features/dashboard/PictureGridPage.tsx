// src/features/dashboard/PictureGridPage.tsx
// Shared layout of the V2 "view all" pages (all specialities / all symptoms): breadcrumb + title + search in a pale header,
// a 5-column grid of picture cards, and a "not sure?" card at the bottom.
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Box, Button, InputBase, Skeleton, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import HelpOutlineIcon from '@mui/icons-material/HelpOutline'

import { ROUTES } from '../../constants/routes'

const C = { teal: '#2B6F71', dark: '#12373E', muted: '#6B7F84', line: '#E3EBEC' }

export type PictureGridItem = {
	key: string
	label: string
	sub?: string | null
	pic?: string
	bg: string
	color: string
	icon: ReactNode
	onClick: () => void
}

type Props = {
	crumb: string
	title: string
	subtitle: string
	searchPlaceholder: string
	search: string
	onSearch: (v: string) => void
	items: PictureGridItem[]
	loading: boolean
	error?: string | null
	emptyText: string
	helpTitle: string
	helpText: string
	primaryLabel: string
	onPrimary: () => void
}

/** The floating "Ask Care AI" button owns the chat window's open state, so this just presses it. */
const openCareAi = () => document.querySelector<HTMLElement>('[aria-label^="Ask Care AI"]')?.click()

export default function PictureGridPage(p: Props) {
	return (
		<Box sx={{ bgcolor: '#fff', minHeight: 'calc(100vh - 64px)', pb: 6 }}>
			<Box sx={{ background: 'linear-gradient(180deg,#E3F0EF 0%,#F4F9F9 100%)', pt: 3, pb: 3.5 }}>
				<Box sx={{ width: { xs: 'calc(100% - 32px)', md: '86%' }, maxWidth: 1240, mx: 'auto' }}>
					<Typography sx={{ fontSize: 12.5, color: C.muted }}>
						<Box component={RouterLink} to={ROUTES.HOME_V2} sx={{ color: C.teal, fontWeight: 700, textDecoration: 'none' }}>Home</Box>
						<Box component="span" sx={{ mx: 0.75 }}>/</Box>
						{p.crumb}
					</Typography>
					<Box sx={{ mt: 1.5, display: 'flex', alignItems: { xs: 'flex-start', md: 'flex-end' }, justifyContent: 'space-between', gap: 2, flexDirection: { xs: 'column', md: 'row' } }}>
						<Box>
							<Typography component="h1" sx={{ fontSize: { xs: 28, md: 36 }, fontWeight: 800, color: C.dark, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
								{p.title}
							</Typography>
							<Typography sx={{ mt: 1, fontSize: 14, color: C.muted }}>{p.subtitle}</Typography>
						</Box>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#fff', border: `1px solid ${C.line}`, borderRadius: '10px', px: 1.75, height: 44, width: { xs: '100%', md: 340 } }}>
							<SearchIcon sx={{ fontSize: 20, color: C.muted }} />
							<InputBase fullWidth value={p.search} onChange={(e) => p.onSearch(e.target.value)} placeholder={p.searchPlaceholder} sx={{ fontSize: 14 }} />
						</Box>
					</Box>
				</Box>
			</Box>

			<Box sx={{ width: { xs: 'calc(100% - 32px)', md: '86%' }, maxWidth: 1240, mx: 'auto', mt: 4 }}>
				{p.error && <Typography sx={{ mb: 2, color: '#B92214', fontSize: 13.5, fontWeight: 600 }}>{p.error}</Typography>}
				<Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2,1fr)', sm: 'repeat(3,1fr)', md: 'repeat(5,1fr)' }, gap: { xs: 2, md: 3 } }}>
					{p.loading
						? Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} variant="rounded" height={190} />)
						: p.items.map((x) => (
								<Box
									key={x.key}
									onClick={x.onClick}
									sx={{ cursor: 'pointer', textAlign: 'center', '&:hover .tile': { transform: 'translateY(-3px)', boxShadow: '0 8px 20px rgba(18,55,62,0.12)' } }}
								>
									<Box className="tile" sx={{ width: '100%', aspectRatio: '4 / 3', borderRadius: '16px', bgcolor: x.bg, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'transform .2s, box-shadow .2s' }}>
										{x.pic ? (
											<Box component="img" src={x.pic} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
										) : (
											<Box sx={{ width: 64, height: 64, borderRadius: '50%', bgcolor: '#fff', color: x.color, display: 'flex', alignItems: 'center', justifyContent: 'center', '& svg': { fontSize: 32 } }}>{x.icon}</Box>
										)}
									</Box>
									<Typography sx={{ mt: 1.5, fontSize: 15, fontWeight: 800, color: C.dark, lineHeight: 1.3 }}>{x.label}</Typography>
									{x.sub && <Typography sx={{ mt: 0.25, fontSize: 12.5, color: C.muted, lineHeight: 1.35 }}>{x.sub}</Typography>}
								</Box>
							))}
				</Box>
				{!p.loading && p.items.length === 0 && (
					<Typography sx={{ textAlign: 'center', py: 8, color: C.muted, fontSize: 15 }}>{p.emptyText}</Typography>
				)}

				<Box sx={{ mt: 6, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', bgcolor: '#fff', border: `1px solid ${C.line}`, borderRadius: '20px', boxShadow: '0 8px 30px rgba(18,55,62,0.07)', px: { xs: 2, md: 3 }, py: 2.25 }}>
					<Box sx={{ width: 48, height: 48, borderRadius: '12px', bgcolor: '#E3F0EF', color: C.teal, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
						<HelpOutlineIcon />
					</Box>
					<Box sx={{ flex: 1, minWidth: 220 }}>
						<Typography sx={{ fontSize: 17, fontWeight: 800, color: C.dark }}>{p.helpTitle}</Typography>
						<Typography sx={{ fontSize: 13.5, color: C.muted }}>{p.helpText}</Typography>
					</Box>
					<Button onClick={openCareAi} variant="outlined" sx={{ color: C.dark, borderColor: C.line, textTransform: 'none', fontWeight: 800, fontSize: 14, borderRadius: '10px', px: 2.5, py: 1.1 }}>
						Ask Care AI
					</Button>
					<Button onClick={p.onPrimary} variant="contained" disableElevation sx={{ bgcolor: C.teal, '&:hover': { bgcolor: C.dark }, textTransform: 'none', fontWeight: 800, fontSize: 14, borderRadius: '10px', px: 2.75, py: 1.1 }}>
						{p.primaryLabel}
					</Button>
				</Box>
			</Box>
		</Box>
	)
}
