// The partner's profile: the hospital card and section list on the left, the chosen section on the right.
import { Box } from '@mui/material'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import SettingsScreen from '../../../components/common/ProfileShell/SettingsScreen'
import SessionsTab from '../../../components/common/SessionsTab/SessionsTab'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { logout } from '../../auth/authService'
import { initialsOf, phoneLabel, placeOf } from '../icuFormat'
import { Card, Pill } from '../IcuParts'
import DocumentsPanel from './DocumentsPanel'
import HospitalForm from './HospitalForm'
import { useIcuHospital } from './useIcuHospital'

const SECTIONS = ['details', 'contact', 'documents', 'settings', 'security'] as const
type Section = (typeof SECTIONS)[number]

const HEADINGS: Record<Section, { title: string; sub: string }> = {
	details: { title: 'Hospital details', sub: 'Shown to families looking for ICU beds' },
	contact: { title: 'Hospital details', sub: 'Shown to families looking for ICU beds' },
	documents: { title: 'Registration & documents', sub: 'Checked by our team before families see your hospital' },
	settings: { title: 'Settings', sub: 'Notifications, language, privacy' },
	security: { title: 'Login & security', sub: 'Login number, logged-in devices' },
}

export default function IcuProfilePage() {
	const { hospital } = useIcuHospital()
	const navigate = useNavigate()
	const [params, setParams] = useSearchParams()
	const section: Section = SECTIONS.find((s) => s === params.get('section')) ?? 'details'
	const verified = hospital.verification_status === 'approved'

	const rows: { id: Section; label: string; sub: string }[] = [
		{ id: 'details', label: 'Hospital details', sub: 'Name, address, logo' },
		{
			id: 'contact',
			label: 'Contact for families',
			sub: hospital.helpdesk_number
				? `ICU helpdesk ${phoneLabel(hospital.helpdesk_number)}`
				: 'ICU helpdesk number',
		},
		{ id: 'documents', label: 'Registration & documents', sub: 'Registration, HFR ID, photo ID, letters' },
		{ id: 'settings', label: 'Settings', sub: 'Notifications, language, privacy' },
		{ id: 'security', label: 'Login & security', sub: 'Login number, logged-in devices' },
	]

	const handleLogout = async () => {
		await logout()
		navigate(ROUTES.AUTH.LOGIN, { replace: true })
	}

	return (
		<>
			<Box sx={{ mb: '18px' }}>
				<DeskButton
					label="ICU beds"
					icon={DESK_ICONS.chevronLeft}
					fullWidth={false}
					onClick={() => navigate(ROUTES.ICU.PARTNER_BEDS)}
				/>
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '336px 1fr' }, gap: '24px' }}>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px', minWidth: 0 }}>
					<Card sx={{ textAlign: 'center' }}>
						<Box
							sx={{
								width: 88,
								height: 88,
								mx: 'auto',
								borderRadius: '50%',
								overflow: 'hidden',
								bgcolor: DESK.primarySoft,
								color: DESK.primary,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								fontSize: 28,
								fontWeight: 800,
							}}
						>
							{hospital.photo_url ? (
								<Box
									component="img"
									src={hospital.photo_url}
									alt=""
									sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
								/>
							) : (
								initialsOf(hospital.name)
							)}
						</Box>
						<Box sx={{ mt: '14px', fontSize: 19, fontWeight: 800 }}>{hospital.name}</Box>
						<Box sx={{ fontSize: 13, color: DESK.muted }}>
							{['ICU care partner', placeOf(hospital)].filter(Boolean).join(' · ')}
						</Box>
						<Box sx={{ mt: '10px' }}>
							<Pill
								bg={verified ? DESK.successSoft : DESK.warningSoft}
								fg={verified ? DESK.success : DESK.warning}
							>
								{verified ? '✓ Verified partner' : 'Not verified yet'}
							</Pill>
						</Box>
					</Card>

					<Card sx={{ p: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
						{rows.map((row) => (
							<Box
								key={row.id}
								component="button"
								type="button"
								aria-current={section === row.id ? 'page' : undefined}
								onClick={() => setParams({ section: row.id })}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '10px',
									p: '10px 14px',
									border: 0,
									borderRadius: '10px',
									bgcolor: section === row.id ? DESK.primarySoft : 'transparent',
									color: section === row.id ? DESK.primary : DESK.ink,
									font: 'inherit',
									textAlign: 'left',
									cursor: 'pointer',
								}}
							>
								<Box sx={{ flexGrow: 1 }}>
									<Box sx={{ fontWeight: 800, fontSize: 14 }}>{row.label}</Box>
									<Box sx={{ fontSize: 12.5, color: DESK.muted }}>{row.sub}</Box>
								</Box>
								{row.id === 'documents' && verified && (
									<Pill bg={DESK.successSoft} fg={DESK.success}>
										Verified
									</Pill>
								)}
								<DeskIcon d={DESK_ICONS.chevronRight} size={16} />
							</Box>
						))}
						<Box sx={{ mt: '8px', display: 'flex', flexDirection: 'column' }}>
							<DeskButton label="Log out" kind="danger" onClick={handleLogout} />
						</Box>
					</Card>
				</Box>

				<Card sx={{ p: '24px', alignSelf: 'start' }}>
					<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px', mb: '20px' }}>
						<Box sx={{ flexGrow: 1 }}>
							<Box component="h1" sx={{ m: 0, fontSize: 22, fontWeight: 800 }}>
								{HEADINGS[section].title}
							</Box>
							<Box sx={{ color: DESK.muted, fontSize: 14 }}>{HEADINGS[section].sub}</Box>
						</Box>
						{verified && (section === 'details' || section === 'contact') && (
							<Pill bg={DESK.successSoft} fg={DESK.success}>
								✓ Verified
							</Pill>
						)}
					</Box>
					{(section === 'details' || section === 'contact') && <HospitalForm focus={section} />}
					{section === 'documents' && <DocumentsPanel />}
					{section === 'settings' && <SettingsScreen role="icu" />}
					{section === 'security' && <SessionsTab />}
				</Card>
			</Box>
		</>
	)
}
