local Config = VigilantStaffAlertsConfig or {}
local isStaff = false
local panelOpen = false

local function notify(message)
  TriggerEvent("chat:addMessage", {
    color = { 239, 68, 68 },
    multiline = true,
    args = { "Vigilant Marks", message }
  })
end

local function sendInit()
  SendNUIMessage({
    action = "init",
    config = {
      alertDurationMs = tonumber(Config.AlertDurationMs) or 14000,
      playSound = Config.PlaySound == true,
      defaultFilters = Config.DefaultFilters or { LOW = true, MEDIUM = true, HIGH = true },
      maxHistory = tonumber(Config.MaxHistory) or 30
    }
  })
end

local function setPanelOpen(open)
  panelOpen = open == true
  SetNuiFocus(panelOpen, panelOpen)

  SendNUIMessage({
    action = "setOpen",
    open = panelOpen
  })
end

CreateThread(function()
  Wait(500)
  sendInit()
  TriggerServerEvent("vigilantmarks_staff_alerts:requestStaffState")
end)

RegisterNetEvent("vigilantmarks_staff_alerts:setStaff", function(canUse)
  isStaff = canUse == true

  SendNUIMessage({
    action = "setStaff",
    staff = isStaff
  })

  if not isStaff and panelOpen then
    setPanelOpen(false)
  end
end)

RegisterNetEvent("vigilantmarks_staff_alerts:togglePanel", function()
  isStaff = true
  setPanelOpen(not panelOpen)
end)

RegisterNetEvent("vigilantmarks_staff_alerts:accessDenied", function(permission)
  isStaff = false

  if panelOpen then
    setPanelOpen(false)
  end

  notify(("You need the %s ACE permission to open staff alerts."):format(permission or "vigilantmarks.staff"))
end)

RegisterNetEvent("vigilantmarks_staff_alerts:showAlert", function(alert)
  if not isStaff then
    return
  end

  SendNUIMessage({
    action = "pushAlert",
    alert = alert
  })
end)

RegisterCommand(Config.ToggleCommand or "vmalerts", function()
  TriggerServerEvent("vigilantmarks_staff_alerts:requestToggle")
end, false)

if Config.KeyMapping and Config.KeyMapping ~= "" then
  RegisterKeyMapping(
    Config.ToggleCommand or "vmalerts",
    "Open Vigilant Marks staff alerts",
    "keyboard",
    Config.KeyMapping
  )
end

RegisterNUICallback("ready", function(_, cb)
  sendInit()
  TriggerServerEvent("vigilantmarks_staff_alerts:requestStaffState")
  cb({ ok = true })
end)

RegisterNUICallback("close", function(_, cb)
  setPanelOpen(false)
  cb({ ok = true })
end)

RegisterNUICallback("setFilters", function(_, cb)
  cb({ ok = true })
end)
