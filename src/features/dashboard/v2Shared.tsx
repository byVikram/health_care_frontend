// src/features/dashboard/v2Shared.tsx
// Tile colours and the label-to-icon picker shared by the V2 dashboard and its "view all" pages.
import type { ReactNode } from 'react'
import DeviceThermostatOutlinedIcon from '@mui/icons-material/DeviceThermostatOutlined'
import SentimentSatisfiedAltOutlinedIcon from '@mui/icons-material/SentimentSatisfiedAltOutlined'
import ChildCareOutlinedIcon from '@mui/icons-material/ChildCareOutlined'
import PsychologyOutlinedIcon from '@mui/icons-material/PsychologyOutlined'
import LocalFireDepartmentOutlinedIcon from '@mui/icons-material/LocalFireDepartmentOutlined'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import WaterDropOutlinedIcon from '@mui/icons-material/WaterDropOutlined'
import PregnantWomanOutlinedIcon from '@mui/icons-material/PregnantWomanOutlined'
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined'
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined'

// pale tile + stroke colour pairs, in the order the design uses them
export const SYMPTOM_TONES = [
	{ bg: '#DDE8F8', c: '#3D63B8' },
	{ bg: '#FCE3D6', c: '#D0693A' },
	{ bg: '#D8EEEA', c: '#2B8A7B' },
	{ bg: '#E5E0F6', c: '#6B56C0' },
	{ bg: '#FBEBCB', c: '#C98A14' },
]
export const SPECIALITY_TONES = [
	{ bg: '#D8EEEA', c: '#2B8A7B' },
	{ bg: '#FBE0E0', c: '#D24A4A' },
	{ bg: '#FBEBCB', c: '#C98A14' },
	{ bg: '#E5E0F6', c: '#6B56C0' },
	{ bg: '#F8DDEB', c: '#C2477F' },
]
/** An outline icon picked from the wording of a symptom / speciality label (the backend sends no drawing for it). */
export function iconFor(label: string): ReactNode {
	const l = label.toLowerCase()
	if (/fever|cold|cough|flu/.test(l)) return <DeviceThermostatOutlinedIcon />
	if (/skin|acne|derma|hair/.test(l)) return <SentimentSatisfiedAltOutlinedIcon />
	if (/child|paed|pedia|baby/.test(l)) return <ChildCareOutlinedIcon />
	if (/stress|anxiety|mental|psych|depress|mind/.test(l)) return <PsychologyOutlinedIcon />
	if (/stomach|gastro|digest|acid/.test(l)) return <LocalFireDepartmentOutlinedIcon />
	if (/cardio|heart|bp/.test(l)) return <FavoriteBorderIcon />
	if (/diabet|sugar|thyroid|endocr/.test(l)) return <WaterDropOutlinedIcon />
	if (/gyn|women|pregnan|obstet/.test(l)) return <PregnantWomanOutlinedIcon />
	if (/general|physician|fever/.test(l)) return <MonitorHeartOutlinedIcon />
	return <MedicalServicesOutlinedIcon />
}
