# Changelog

## v1.3.4

- New pack icon featuring the black/white security camera and monitor

## v1.3.3

- Night vision is refreshed before it expires, preventing flicker during camera view

## v1.3.0

- Added a fifth hotbar remote: Menu
- The menu opens camera controls and a Force Exit button
- Added a Force Exit button to the monitor camera list as well
- Force Exit clears the camera view, restores the hotbar, and clears night vision

## v1.2.2

- Night vision now renders correctly in the free camera by using a camera preset with `player_effects`
- Night mode toggle now plays a sound
- Hotbar restore is deferred until after the remote item use event and no longer clears original items first
- `/security_camera:exit` now always clears a stuck camera view
- Added `/security_camera:restore_hotbar` as a manual recovery command

## v1.2.1

- If the main inventory has no room for the hotbar, monitoring now starts without hotbar replacement
  and uses the monitor control screen instead
- Clarified that items are never deleted when the hotbar cannot be moved

## v1.2.0

- The hotbar is automatically replaced with four remote controls while viewing a camera
  (Previous / Next / Night Vision / Exit)
- The original hotbar items are moved to the main inventory and restored on exit
- If the main inventory does not have enough free slots, monitoring cannot start
- Hotbar snapshots are saved and restored after rejoining
- Remote items are no longer craftable or shown in the creative inventory

## v1.1.0

- Added four hotbar remote items: Previous / Next / Night Vision / Exit
- Added recipes for the remote items
- Monitor control screen remains available as an alternative
- White camera now uses the same design as the black camera, with a white housing, shared blue lens and red status LED

## v1.0.2

- Camera blocks now use a camera-shaped 3D item icon
- Added a clearer monitor control hint

## v1.0.1

- Camera settings open while holding the monitor and clicking a camera
- Added camera names and night vision mode
- Added previous / next camera controls and a monitor control screen

## v1.0.0

- Black security camera
- White security camera
- Monitor tablet
- Six-direction camera aiming
- Camera view switching

## v0.2.x

- Camera facing system
- Usable monitor item

## v0.1.0

- Initial camera prototype
