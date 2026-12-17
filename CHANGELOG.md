# Changelog

## v1.1.0

Language support update.

- Auto-detect the player's Minecraft language: Japanese (`ja_*`) uses Japanese, all other locales use English
- Localized all in-game text: action bars, messages, monitor camera list, monitoring controls, camera settings, and command feedback
- Localized command descriptions and `/security_camera:list` output
- Japanese and English item names continue to use the resource pack language files
- Added unit tests for locale detection and message formatting

## v1.0.0

First public release.

- Black Security Camera and White Security Camera blocks
- Click a camera to cycle its aim: north, east, south, west, up, down
- The lens is shown only on the aimed face
- Hold the Monitor Tablet and click a camera to set its name and toggle night vision
- Use the monitor to open a list of cameras in the same dimension
- While watching, the hotbar is replaced with five remotes: previous, next, night vision, exit, menu
- Original hotbar items are moved to the main inventory and restored on exit
- Camera names, night vision settings and up to 32 cameras are saved per world
- Pixel-art pack icon
