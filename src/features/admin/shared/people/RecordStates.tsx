// src/features/admin/shared/people/RecordStates.tsx
//
// What a record page shows before it has its data.
import { Box } from '@mui/material'
import { Link } from 'react-router-dom'
import { DESK } from '../../../../styles/deskTokens'
import { RecordSkeleton } from '../AdminSkeletons'

export default function RecordStates({ error, backTo }: { error: string | null; backTo: string }) {
	if (!error) {
		return <RecordSkeleton />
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
