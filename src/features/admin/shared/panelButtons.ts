// src/features/admin/shared/panelButtons.ts
//
// The buttons at the foot of a DetailDrawer.
import { DESK } from '../../../styles/deskTokens'
import { BUTTON } from '../verification/consoleStyles'

export const PANEL_BUTTON = { ...BUTTON, flex: '1 1 140px', height: 40, px: '14px', fontSize: 14, fontWeight: 800 }

export const PANEL_PRIMARY = { ...PANEL_BUTTON, bgcolor: DESK.primary, borderColor: DESK.primary, color: DESK.raised }

export const PANEL_DANGER = { ...PANEL_BUTTON, color: DESK.danger, borderColor: DESK.dangerLine }
