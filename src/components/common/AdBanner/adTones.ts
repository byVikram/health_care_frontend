/** The six ad colours, light (behind the words) to deeper. The names are the server's `tone` values. */
export const AD_TONES = {
	mint: ['#9FD3D1', '#2B6F71'],
	sky: ['#C3DBF5', '#2463A8'],
	lilac: ['#D9CCF5', '#6A4BB5'],
	peach: ['#FBD2BC', '#B4532A'],
	sand: ['#F6DFAE', '#8A5300'],
	ink: ['#E3F2F1', '#9FD3D1'],
} as const

export type AdTone = keyof typeof AD_TONES

/** A banner in a narrow side column is taller than one across a page. */
export const SIDE_AD_HEIGHT = 240
