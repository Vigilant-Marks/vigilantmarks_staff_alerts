fx_version "cerulean"
game "gta5"
lua54 "yes"

author "Vigilant Marks"
description "Staff NUI alerts when marked players join a FiveM server"
version "1.0.0"

shared_script "config.lua"

server_script "server/server.lua"
client_script "client/client.lua"

ui_page "html/index.html"

files {
  "html/index.html",
  "html/style.css",
  "html/script.js"
}
