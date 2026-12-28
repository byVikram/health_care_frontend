// "Invite an admin": who they are, the number they will sign in with and what they may do.
import { Box } from '@mui/material'
import { useState } from 'react'
import { toast } from 'react-toastify'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import { INVITABLE_ADMIN_ROLES, type InvitableAdminRole } from '../../../constants/constants'
import { DESK } from '../../../styles/deskTokens'
import { Field, TextInput } from '../shared/fields'
import { BUTTON, CAPS } from '../verification/consoleStyles'
import { inviteAdmin } from './adminsService'
import { roleSummary } from './roles'

export default function InviteDialog({ onClose, onInvited }: { onClose: () => void; onInvited: () => void }) {
	const [name, setName] = useState('')
	const [email, setEmail] = useState('')
	const [phone, setPhone] = useState('')
	const [department, setDepartment] = useState('')
	const [role, setRole] = useState<InvitableAdminRole>('support_admin')
	const [busy, setBusy] = useState(false)

	const send = async () => {
		if (!name.trim() || !email.trim() || !phone.trim()) {
			toast.warning('Enter their name, work email and mobile number.')
			return
		}
		setBusy(true)
		try {
			const res = await inviteAdmin({
				name: name.trim(),
				email: email.trim().toLowerCase(),
				contact_number: phone.trim(),
				role,
				department: department.trim() || undefined,
			})
			toast.success(res.message)
			onInvited()
			onClose()
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	return (
		<DeskDialog
			open
			title="Invite an admin"
			sub="They get an email saying how to sign in. There is no password."
			okLabel="Send invite"
			busy={busy}
			onClose={onClose}
			onOk={() => void send()}
		>
			<Field label="FULL NAME *">
				<TextInput value={name} onChange={setName} maxLength={150} autoFocus />
			</Field>
			<Field label="WORK EMAIL *" hint="The sign-in code is sent here.">
				<TextInput value={email} onChange={setEmail} type="email" />
			</Field>
			<Field label="MOBILE NUMBER *" hint="They sign in by entering this number, exactly as typed here.">
				<TextInput value={phone} onChange={setPhone} type="tel" maxLength={20} />
			</Field>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
				<Box component="span" id="invite-role" sx={CAPS}>
					ROLE
				</Box>
				<Box role="group" aria-labelledby="invite-role" sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
					{INVITABLE_ADMIN_ROLES.map((option) => {
						const on = option.value === role
						return (
							<Box
								key={option.value}
								component="button"
								type="button"
								aria-pressed={on}
								onClick={() => setRole(option.value)}
								sx={{
									...BUTTON,
									height: 36,
									px: '14px',
									fontSize: 13,
									fontWeight: 700,
									...(on
										? { bgcolor: DESK.primarySoft, borderColor: DESK.primary, color: DESK.primary }
										: {}),
								}}
							>
								{option.label}
							</Box>
						)
					})}
				</Box>
				<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
					{roleSummary(role)}
				</Box>
			</Box>
			<Field label="DEPARTMENT">
				<TextInput value={department} onChange={setDepartment} maxLength={100} />
			</Field>
		</DeskDialog>
	)
}
