local RESOURCE_NAME = GetCurrentResourceName()
local Config = VigilantStaffAlertsConfig or {}

local function debugLog(...)
  if Config.Debug then
    print(("[VigilantStaffAlerts:%s]"):format(RESOURCE_NAME), ...)
  end
end

local function isStaff(playerId)
  playerId = tonumber(playerId)
  if not playerId or playerId <= 0 then
    return false
  end

  return IsPlayerAceAllowed(playerId, Config.StaffAce or "vigilantmarks.staff")
end

local function normalizeMarks(marks)
  local output = {}

  for _, mark in ipairs(marks or {}) do
    output[#output + 1] = {
      id = mark.id,
      risk = mark.risk or "UNKNOWN",
      reason = mark.reason or "No reason provided.",
      post = mark.post
    }
  end

  return output
end

local function getPlayerIdentifierSummary(playerId)
  if Config.ShowIdentifiers == false then
    return {}
  end

  return exports["vigilantmarks_api"]:GetPlayerVigilantIdentifiers(playerId) or {}
end

local function sendStaffState(playerId)
  TriggerClientEvent("vigilantmarks_staff_alerts:setStaff", playerId, isStaff(playerId))
end

local function handleToggleRequest(playerId)
  local allowed = isStaff(playerId)
  TriggerClientEvent("vigilantmarks_staff_alerts:setStaff", playerId, allowed)

  if allowed then
    TriggerClientEvent("vigilantmarks_staff_alerts:togglePanel", playerId)
    return
  end

  TriggerClientEvent(
    "vigilantmarks_staff_alerts:accessDenied",
    playerId,
    Config.StaffAce or "vigilantmarks.staff"
  )
end

local function notifyStaff(alert)
  local sent = 0

  for _, id in ipairs(GetPlayers()) do
    local staffId = tonumber(id)
    if isStaff(staffId) then
      TriggerClientEvent("vigilantmarks_staff_alerts:showAlert", staffId, alert)
      sent = sent + 1
    end
  end

  debugLog(("Alert sent to %s staff member(s) for %s"):format(sent, alert.playerName))
end

local function buildAlert(playerId, response, highestRisk, highestMark)
  local marks = normalizeMarks(response.data and response.data.marks or {})

  return {
    playerId = playerId,
    playerName = GetPlayerName(playerId) or ("Player " .. playerId),
    risk = highestRisk or "UNKNOWN",
    markCount = #marks,
    primaryReason = highestMark and highestMark.reason or "No reason provided.",
    primaryPost = highestMark and highestMark.post or nil,
    identifiers = getPlayerIdentifierSummary(playerId),
    marks = marks,
    joinedAt = os.time()
  }
end

local function checkJoinedPlayer(playerId)
  if Config.Enabled == false then
    return
  end

  if not GetPlayerName(playerId) then
    return
  end

  exports["vigilantmarks_api"]:CheckPlayer(playerId, function(response)
    if not GetPlayerName(playerId) then
      return
    end

    if not response.ok then
      debugLog(("API check failed for %s: %s"):format(playerId, response.error or "unknown error"))
      return
    end

    if not response.data or response.data.exists ~= true then
      return
    end

    local marks = response.data.marks or {}
    local highestRisk, highestMark = exports["vigilantmarks_api"]:GetHighestRisk(marks)
    local shouldAlert = exports["vigilantmarks_api"]:RiskMeetsMinimum(
      highestRisk,
      Config.MinimumRisk or "LOW"
    )

    if not shouldAlert then
      debugLog(
        "Marked player joined but risk did not meet staff alert threshold:",
        highestRisk or "UNKNOWN",
        "minimum:",
        Config.MinimumRisk or "LOW"
      )
      return
    end

    notifyStaff(buildAlert(playerId, response, highestRisk, highestMark))
  end)
end

RegisterNetEvent("vigilantmarks_staff_alerts:requestStaffState", function()
  sendStaffState(source)
end)

RegisterNetEvent("vigilantmarks_staff_alerts:requestToggle", function()
  handleToggleRequest(source)
end)

AddEventHandler("playerJoining", function()
  local playerId = source
  sendStaffState(playerId)

  SetTimeout(tonumber(Config.CheckDelayMs) or 2500, function()
    checkJoinedPlayer(playerId)
  end)
end)

AddEventHandler("onResourceStart", function(resourceName)
  if resourceName ~= RESOURCE_NAME then
    return
  end

  for _, id in ipairs(GetPlayers()) do
    sendStaffState(tonumber(id))
  end
end)
