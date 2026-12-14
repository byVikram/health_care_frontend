// src/features/consultation/components/TestsCard.tsx
//
// "Tests" of Today's consultation (the same card as the mobile app's): lab tests AND packages from our lab catalogue, or a test typed by
// hand. The list is held by the page and goes out as data (see consultationRx.ts); the server draws it as TESTS ADVISED.
import { useState } from 'react'
import { Box, IconButton, InputAdornment, TextField, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import SearchIcon from '@mui/icons-material/Search'
import { customCardStyle } from '../../../styles/commonStyles'
import { DESK } from '../../../styles/deskTokens'
import { MAX_PRESCRIPTION_LINES, newTest, type RxTest } from '../consultationRx'
import { MIN_TEST_QUERY, searchLabTests, useCatalogueSearch } from '../consultationCatalogue'
import { searchHint } from './cardStyles'

interface Props {
	tests: RxTest[]
	onChange: (tests: RxTest[]) => void
}

export default function TestsCard({ tests, onChange }: Props) {
	const [query, setQuery] = useState('')
	// The first page of the catalogue is listed when the box is focused, as the patient's lab list does.
	const [focused, setFocused] = useState(false)

	const search = useCatalogueSearch(query, MIN_TEST_QUERY, searchLabTests, focused || query.trim().length > 0)
	// A test already on the prescription is not offered again.
	const suggestions = search.results.filter((s) => !tests.some((t) => t.testId === s.testId))
	const typed = query.trim()
	const typedKey = newTest(typed).key
	const noHit =
		typed.length > 1 && !search.loading && suggestions.length === 0 && !tests.some((t) => t.key === typedKey)
	const full = tests.length >= MAX_PRESCRIPTION_LINES

	const add = (test: RxTest) => {
		if (full || tests.some((t) => t.key === test.key || (test.testId && t.testId === test.testId))) return
		onChange([...tests, test])
		setQuery('')
	}

	return (
		<Box sx={{ ...customCardStyle, mb: 2 }} aria-label="Tests">
			<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1.5 }}>
				<Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
					Tests
				</Typography>
				<Typography sx={{ fontSize: '12px', color: DESK.muted }}>
					{tests.length ? `${tests.length} ordered` : 'None yet'}
				</Typography>
			</Box>

			<TextField
				fullWidth
				size="small"
				value={query}
				onChange={(e) => setQuery(e.target.value)}
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
				placeholder="Search a test or package to order"
				disabled={full}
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
			{full && (
				<Typography sx={searchHint}>A prescription holds up to {MAX_PRESCRIPTION_LINES} tests.</Typography>
			)}
			{search.loading && <Typography sx={searchHint}>Searching…</Typography>}
			{search.failed && (
				<Typography sx={searchHint}>
					Could not load tests ({search.reason}). You can add what you typed.
				</Typography>
			)}
			{suggestions.length > 0 && (
				<Box
					sx={{ mt: 1, border: '1px solid', borderColor: DESK.line, borderRadius: '8px', overflow: 'hidden' }}
				>
					{suggestions.map((s, i) => (
						<Box
							key={s.testId}
							component="button"
							type="button"
							// The list stays open while the box has focus: pressing a row must not blur the box first.
							onMouseDown={(e) => e.preventDefault()}
							onClick={() => add(newTest(s.name, { testId: s.testId, kind: s.kind, meta: s.meta }))}
							aria-label={`Add ${s.name}`}
							sx={{
								display: 'block',
								width: '100%',
								textAlign: 'left',
								px: 1.5,
								py: 1,
								bgcolor: DESK.raised,
								border: 0,
								borderTop: i > 0 ? `1px solid ${DESK.lineSoft}` : 0,
								cursor: 'pointer',
								'&:hover': { bgcolor: DESK.primaryTint },
							}}
						>
							<Typography sx={{ fontSize: '14px', color: DESK.ink }}>
								<b>{s.hit}</b>
								{s.rest}
							</Typography>
							{!!s.meta && <Typography sx={{ fontSize: '12px', color: DESK.muted }}>{s.meta}</Typography>}
						</Box>
					))}
				</Box>
			)}
			{noHit && !full && (
				<Box
					component="button"
					type="button"
					onMouseDown={(e) => e.preventDefault()}
					onClick={() => add(newTest(typed))}
					sx={{
						mt: 1,
						width: '100%',
						px: 1.5,
						py: 1,
						textAlign: 'left',
						bgcolor: 'transparent',
						border: `1px dashed ${DESK.field}`,
						borderRadius: '8px',
						color: DESK.primary,
						fontWeight: 700,
						fontSize: '13px',
						cursor: 'pointer',
					}}
				>
					Add “{typed}” as typed
				</Box>
			)}

			{tests.length === 0 && !typed && (
				<Typography sx={{ mt: 1.5, fontSize: '13px', color: DESK.muted }}>
					No tests yet. Search above to add one.
				</Typography>
			)}

			{tests.map((t) => (
				<Box
					key={t.key}
					sx={{
						mt: 1,
						px: 1.5,
						py: 1,
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						gap: 1,
						border: '1px solid',
						borderColor: DESK.line,
						borderRadius: '8px',
					}}
				>
					<Box sx={{ minWidth: 0 }}>
						<Typography sx={{ fontWeight: 700, fontSize: '14px', color: DESK.ink }}>{t.name}</Typography>
						<Typography sx={{ fontSize: '12px', color: DESK.muted }}>{t.meta}</Typography>
					</Box>
					<IconButton
						size="small"
						onClick={() => onChange(tests.filter((x) => x.key !== t.key))}
						aria-label={`Remove ${t.name}`}
					>
						<CloseIcon sx={{ fontSize: 18 }} />
					</IconButton>
				</Box>
			))}
		</Box>
	)
}
