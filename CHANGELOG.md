# Changelog

## v1.2.1

Camera wall clipping fix.

- Fixed the camera view showing through a wall when a camera block is placed with its lens against a block
- Camera blocks now render with a non-opaque culling material (`alpha_test_single_sided`) while remaining visually opaque, so adjacent block faces are no longer culled from inside the camera block
- Moved the camera viewpoint from the block center to just behind the lens face and centered it vertically/horizontally, so a camera embedded flush in a wall no longer looks like peering through a recessed 1x1 hole
- Optional night-game scoreboard integration: while `nt_phase` is `1` keep the camera view open instead of timing out at 60 seconds, and publish the active viewer count to `sc_viewing`

## v1.2.0

Camera capacity and list navigation update.

- Increased camera capacity to 64 per world (previously the monitor camera list only showed up to 20 cameras, so only 20 could be managed)
- Added pagination to the monitor camera list: 8 cameras per page with Previous page / Next page buttons
- Added page indicator (current page, total pages, total cameras)
- Added unit tests for page count and page clamping
- Added a camera-reset watchdog that retries player.camera.clear() briefly after exiting a view to prevent rare stuck camera perspectives
- Localized the new pagination UI in Japanese and English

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
