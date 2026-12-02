// src/components/common/ProfileShell/profileIcons.ts
//
// Stroke icon paths (24x24, drawn by DeskIcon) used by the profile screens' rail and cards (the "My profile" desktop design).
export const PROFILE_ICONS = {
	user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0',
	pulse: 'M3 12h4l2-6 4 12 2-6h6',
	heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
	fam: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19a6 6 0 0 1 12 0M16 11a2.5 2.5 0 1 0 0-5M17 19h4a5 5 0 0 0-4-4.8',
	home: 'M4 11l8-6 8 6v9H4zM10 20v-5h4v5',
	gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13a7.5 7.5 0 0 0 0-2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1L15 3.6h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.3-1-2 3.4 2 1.5a7.5 7.5 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.3 1 2-3.4z',
	lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
	help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6M12 17h.01',
	steth: 'M5 3v5a5 5 0 0 0 10 0V3M10 13v3a4 4 0 0 0 8 0v-3M18 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
	hosp: 'M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16M2 21h20M12 7v6M9 10h6M9 21v-4h6v4',
	cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
	eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
	pill: 'M10.5 20.5a5 5 0 0 1-7-7l6-6a5 5 0 0 1 7 7zM8.5 8.5l7 7',
	phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
	grad: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5',
	pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
	file: 'M14 3v5h5M6 3h8l5 5v13H6z',
	edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
	trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
	plus: 'M12 5v14M5 12h14',
	upload: 'M12 16V5M7 10l5-5 5 5M5 20h14',
	camera: 'M4 8h3l2-3h6l2 3h3v12H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
	ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
	logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
	device: 'M3 5h18v11H3zM8 20h8M12 16v4',
	mobile: 'M8 3h8v18H8zM11 18h2',
	chevR: 'M9 6l6 6-6 6',
	chevL: 'M15 18l-6-6 6-6',
	check: 'M5 12l5 5 9-10',
	alert: 'M12 3l10 18H2zM12 10v5M12 18h.01',
	clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
} as const

/** The solid pencil used on every edit button (draw it with `filled`). */
export const EDIT_SOLID =
	'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z'

/** Tile colours of the rail rows: [background, ink]. */
export const RAIL_TONES = {
	teal: ['#E3EFEF', '#2B6F71'],
	peach: ['#FDEBE3', '#B4532A'],
	lilac: ['#ECE6FA', '#6A4BB5'],
	green: ['#E6F4EC', '#1E7A4E'],
	blue: ['#DDEBFA', '#2463A8'],
	grey: ['#F0F3F3', '#3D5054'],
	sand: ['#FBEFD5', '#8A5300'],
} as const
