---
name: verified-plugin-apis
description: Engine APIs verified against create.roblox.com for the Studio plugin (HTTP upload, settings, dock widgets, toolbar), with dates and caveats
metadata:
  type: reference
---

Verified 2026-12-21 (ship 016, upload panel):

- HttpService:RequestAsync: Security None, Yields, wrap in pcall. https://create.roblox.com/docs/reference/engine/classes/HttpService
  - Plugins: per-domain permission prompt the first time; user can revoke in Plugin Management; plugins may reach localhost/127.0.0.1. https://create.roblox.com/docs/cloud-services/http-service
  - Studio plugins ignore the experience's "Allow HTTP Requests" setting (DevForum "Introducing Plugin HTTP Permissions", t/493269). Local plugins bypass the prompt. Each subdomain needs its own permission.
  - CAVEAT: the http-service page's "Limitations" list says "Only HTTPS", "Only x-api-key and content-type headers", "no port below 1024 except 80/443, not 1194". It sits right after the Open Cloud section, and the docs don't say whether it covers third-party URLs. Plain-http localhost and an Authorization header are therefore not confirmed by docs; they need a Studio check.
- Plugin:GetSetting / SetSetting: PluginSecurity, no yield, not deprecated, no documented size limit. https://create.roblox.com/docs/reference/engine/classes/Plugin
- Plugin:CreateDockWidgetPluginGuiAsync: PluginSecurity, Yields. CreateDockWidgetPluginGui (non-Async) is Deprecated.
- DockWidgetPluginGuiInfo.new(InitialDockState, InitialEnabled, InitialEnabledShouldOverrideRestore, FloatingXSize, FloatingYSize, MinWidth, MinHeight). https://create.roblox.com/docs/reference/engine/datatypes/DockWidgetPluginGuiInfo
- PluginToolbar:CreateButton(buttonId, tooltip, iconname, text?): PluginSecurity; ids should be distinct. https://create.roblox.com/docs/reference/engine/classes/PluginToolbar
- GuiButton.Activated(inputObject, clickCount): not deprecated, the page shows only the signature. https://create.roblox.com/docs/reference/engine/classes/GuiButton
- utf8.codes(str) -> iterator (bytePosition, codepoint). The Roblox page doesn't document how it handles bad input; standard Luau raises on invalid UTF-8, so wrap it in pcall. https://create.roblox.com/docs/reference/engine/libraries/utf8

create.roblox.com is blocked for curl through the agent proxy (403); WebFetch works.
