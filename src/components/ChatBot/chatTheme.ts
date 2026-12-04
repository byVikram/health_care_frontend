// src/components/ChatBot/chatTheme.tsx
//
// The Care AI look, ported from the mobile app (health_care_mobile/src/features/care-ai): its few extra colours, the
// 24x24 stroke icon paths, the welcome starters and the scripted prompts they open with. The base colours (ink, teal,
// mint) come from DESK.

import { DESK } from '../../styles/deskTokens'

export const CARE_AI = {
	hairline: '#E8EEEF',
	cardBorder: '#E1EAEB',
	rowDivider: '#EEF2F2',
	softSurface: '#F2F7F7',
	avatarGlow: '#9FD3D14D',
	online: '#1E9E5A',
	chipBorder: '#9FC4C5',
	body: '#3D5357',
	bullet: '#3D4F52',
	noteText: '#5C3D00',
	urgentBorder: '#F3C1BA',
	urgentBody: '#4A3A38',
	composerBorder: '#C9D6D7',
	caption: '#7A8B8E',
} as const

export const CARE_AI_ICONS = {
	back: 'M15 18l-6-6 6-6',
	plus: 'M12 5v14M5 12h14',
	close: 'M6 6l12 12M18 6L6 18',
	sparkle:
		'M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
	history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
	compose: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
	chevronDown: 'M6 9l6 6 6-6',
	file: 'M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6',
	warning: 'M12 3l9.5 17h-19zM12 10v4M12 17.5v.01',
	info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
	thumbUp: 'M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.3 20H7',
	thumbDown: 'M17 13V4h3v9zM17 13l-4 8a2 2 0 0 1-2-2v-4H5.5a2 2 0 0 1-2-2.3l1.2-7A2 2 0 0 1 6.7 4H17',
	share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M7 8l5-5 5 5',
	mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
	send: 'M12 19V5M5 12l7-7 7 7',
	search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
	shield: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z',
	chat: 'M4 5h16v11H9l-5 4z',
	chevronRight: 'M9 6l6 6-6 6',
} as const

export type StarterId = 'health-ask' | 'symptom' | 'meds' | 'doctor'

export type Starter = {
	id: StarterId
	title: string
	sub: string
	icon: string
	/** Tile background and icon colour. */
	bg: string
	ink: string
}

export const STARTERS: Starter[] = [
	{
		id: 'health-ask',
		title: 'Ask a health question',
		sub: 'Diet, sleep, lifestyle',
		icon: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
		bg: '#DDEBFA',
		ink: '#2463A8',
	},
	{
		id: 'symptom',
		title: 'Check a symptom',
		sub: 'Get advice on what to do',
		icon: 'M3 12h4l2-6 4 12 2-6h6',
		bg: '#FDE8DC',
		ink: '#B4532A',
	},
	{
		id: 'meds',
		title: 'Ask about medicines',
		sub: 'Uses, side effects, interactions',
		icon: 'M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7zM8.5 8.5l7 7',
		bg: '#ECE6FA',
		ink: '#6A4BB5',
	},
	{
		id: 'doctor',
		title: 'Find the right doctor',
		sub: 'Based on your health',
		icon: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-1a8 8 0 0 1 16 0v1',
		bg: '#E3EFEF',
		ink: '#2B6F71',
	},
]

export type ScriptedPrompt = { text: string; chips?: string[] }

/** What Care AI says when a starter is picked (same wording as the mobile app); the chips then go to the backend. */
export const STARTER_PROMPTS: Record<StarterId, ScriptedPrompt> = {
	'health-ask': {
		text: 'Sure! What would you like to know? Type your question below, or pick one of these:',
		chips: ['How can I control my blood sugar?', 'How much water should I drink?', 'Tips for better sleep'],
	},
	symptom: {
		text: 'I’m sorry you’re not feeling well. What’s bothering you the most right now?',
		chips: ['Fever', 'Headache', 'Dizziness', 'Stomach pain', 'Chest pain or breathlessness'],
	},
	meds: {
		text: 'Sure. Which medicine would you like to know about? Type its name and what you’d like to know, for example “Can I take paracetamol with other tablets?”',
	},
	doctor: {
		text: 'Sure, I’ll help you find the right doctor. What do you need help with?',
		chips: ['Diabetes or thyroid', 'Fever, cold or cough', 'Skin or hair', 'Heart or blood pressure', 'Child’s health'],
	},
}

/** What a tapped chip says to Care AI, by the kind of prompt it sat under. */
export const chipMessage = (kind: StarterId | undefined, chip: string) => {
	if (kind === 'symptom') return `I have ${chip.charAt(0).toLowerCase()}${chip.slice(1)}`
	if (kind === 'doctor') return `Find me a doctor for: ${chip}`
	return chip
}

export const INK = DESK.ink
export const PRIMARY = DESK.primary
export const MINT = DESK.mint
