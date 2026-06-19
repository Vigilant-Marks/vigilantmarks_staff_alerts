local isServer = IsDuplicityVersion()

VigilantStaffAlertsConfig = {
  Enabled = true,

  -- Only players with this ACE permission receive staff alerts.
  StaffAce = isServer and GetConvar("vigilantmarks_staff_ace", "vigilantmarks.staff") or "vigilantmarks.staff",

  -- Server-side minimum risk sent to staff. LOW sends every marked player.
  MinimumRisk = isServer and GetConvar("vigilantmarks_staff_alert_minimum_risk", "LOW") or "LOW",

  -- Delay after playerJoining before reading identifiers.
  CheckDelayMs = 2500,

  -- Client-side alert behavior.
  AlertDurationMs = 14000,
  PlaySound = true,
  ToggleCommand = "vmalerts",
  KeyMapping = "F7",
  MaxHistory = 30,

  -- Default NUI filters. Staff can change these in the NUI panel.
  DefaultFilters = {
    LOW = true,
    MEDIUM = true,
    HIGH = true
  },

  ShowIdentifiers = true,
  Debug = false
}
