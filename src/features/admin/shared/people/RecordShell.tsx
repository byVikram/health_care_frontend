// src/features/admin/shared/people/RecordShell.tsx
//
// The top of one person's record (back, initials, name, chips, contact line, tabs) with the chosen tab under it. The tab is
// kept in the address bar; changing it drops the previous tab's filters.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import AvatarTile from '../../../../components/common/Avatar/AvatarTile'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import UnderlineTabs, { type TabOption } from '../../../../components/common/Tabs/UnderlineTabs'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import { BUTTON, CARD } from '../../verification/consoleStyles'
import { initialsOf } from '../../verification/verificationFormat'

interface RecordShellProps<T extends string> {
	/** The list the back button returns to. */
	backTo: string
	name: string
	/** Whose initials the avatar shows, when the title is not a person's name. */
	initialsFrom?: string
	avatar?: string | null
	/** At the right of the title (an amount). */
	aside?: ReactNode
	chips: ReactNode
	/** Phone, email, area... The empty ones are left out. */
	facts: (string | null | undefined)[]
	tabs: TabOption<T>[]
	tab: T
	children: ReactNode
}

export default function RecordShell<T extends string>({
	backTo,
	name,
	initialsFrom,
	avatar,
	aside,
	chips,
	facts,
	tabs,
	tab,
	children,
}: RecordShellProps<T>) {
	const navigate = useNavigate()
	const [, setParams] = useSearchParams()

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px', color: DESK.ink }}>
			<Box sx={{ ...CARD, p: '16px 20px 0', boxShadow: '0 1px 2px #12373E0F, 0 8px 20px -10px #12373E2E' }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
					<Box
						component="button"
						type="button"
						aria-label="Back to the list"
						onClick={() => navigate(backTo)}
						sx={{ ...BUTTON, width: 38, height: 38, p: 0 }}
					>
						<DeskIcon d={DESK_ICONS.chevronLeft} size={17} />
					</Box>
					<AvatarTile
						src={avatar}
						initials={initialsOf(initialsFrom ?? name)}
						size={44}
						radius="round"
						bg={DESK.primarySoft}
						ink={DESK.primary}
					/>
					<Box sx={{ flex: 1, minWidth: 0 }}>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
							<Box component="h1" sx={{ m: 0, fontSize: 20, fontWeight: 800 }}>
								{name}
							</Box>
							{chips}
						</Box>
						<Box sx={{ fontSize: 13, color: DESK.muted, overflowWrap: 'anywhere' }}>
							{facts.filter(Boolean).join(' · ')}
						</Box>
					</Box>
					{aside}
				</Box>
				<Box
					sx={{
						mt: '10px',
						borderTop: `1px solid ${DESK.lineSoft}`,
						overflowX: 'auto',
						'& [role="tablist"]': { borderBottom: 0 },
					}}
				>
					<UnderlineTabs
						accent
						ariaLabel="Parts of the record"
						value={tab}
						options={tabs}
						onChange={(next) => setParams({ view: next }, { replace: true })}
					/>
				</Box>
			</Box>
			{children}
		</Box>
	)
}
