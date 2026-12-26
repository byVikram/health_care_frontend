// src/features/admin/shared/people/RecordStates.tsx
//
// What a record page shows before it has its data.
import { Box, CircularProgress } from '@mui/material'
import { Link } from 'react-router-dom'
import { DESK } from '../../../../styles/deskTokens'

export default function RecordStates({ error, backTo }: { error: string | null; backTo: string }) {
	if (!error) {
		return (
			<Box sx={{ display: 'flex', justifyContent: 'center', p: '64px' }}>
				<CircularProgress aria-label="Loading" />
			</Box>
		)
	}
	return (
		<Box role="alert" sx={{ p: '40px 16px', textAlign: 'center', color: DESK.danger, fontSize: 14 }}>
			{error}
			<Box sx={{ mt: '8px' }}>
				<Link to={backTo}>Back to the list</Link>
			</Box>
		</Box>
	)
}
