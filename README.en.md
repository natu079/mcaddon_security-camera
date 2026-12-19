# Security Camera

A Minecraft Bedrock Edition add-on for building a camera surveillance network.

## Language support

In-game messages, action bars, menus, and command feedback automatically follow the player's Minecraft language setting:

- Japanese (`ja_JP` and other `ja_*` locales): Japanese
- All other locales: English

Item and block names use the resource pack language files (`ja_JP.lang` / `en_US.lang`).

## Installation

1. Download `security-camera_vX.Y.Z.mcaddon` from Releases and open it.
2. Or import both the BP and RP `.mcpack` files and enable both in the world settings.
3. Find the cameras and monitor in the creative Equipment category.

## Features

- **Black Security Camera** and **White Security Camera**
- Click a camera to cycle its facing direction:
  `north → east → south → west → up → down`
- The lens is rendered only on the selected face
- Hold the **Monitor Tablet** and click a camera to set:
  - Camera name
  - Night vision mode
- Use the monitor to open the camera list and switch to that camera's viewpoint
- While viewing, the hotbar is automatically replaced with five remotes:
  - Slot 1: Previous camera
  - Slot 2: Next camera
  - Slot 3: Night vision toggle
  - Slot 4: Exit
  - Slot 5: Menu (force exit)
- The original hotbar items are moved to the main inventory and restored on exit
- The menu remote opens controls including a force-exit button
- Camera view ends automatically after 60 seconds
- Up to 64 cameras are saved per world (up from the previous 20-camera monitor-list limit)
- The camera list is paginated (8 cameras per page) with Previous page / Next page buttons
- Exiting a camera view briefly retries resetting the player camera automatically to prevent rare stuck camera perspectives (force exit from the remote remains available)
- v1.2.1: Fixed seeing through a wall when a camera is placed with its lens against a block
- v1.2.1: Moved the camera viewpoint toward the lens face and centered it, so a camera embedded flush in a wall no longer looks like peering through a 1x1 hole
- Optional night-game integration: while scoreboard `nt_phase` is `1`, the 60-second auto-exit is paused and the number of watching players is published to `sc_viewing` (normal use still exits after 60 seconds)

## Items

| Item | Description |
| --- | --- |
| Black Security Camera | Camera block with a black housing |
| White Security Camera | Camera block with a white housing |
| Monitor Tablet | Opens the camera list and control screen |

The five remotes are granted automatically during monitoring and are not craftable.

## Recipes

Black camera:

```text
B G I
G R G
I C I
```

White camera:

```text
W G I
G R G
I C I
```

Monitor tablet:

```text
G G G
G R G
I C I
```

- `B` = black dye
- `W` = white dye
- `I` = iron ingot
- `G` = glass
- `R` = redstone
- `C` = copper ingot

## Commands

- `/security_camera:add` — register the camera at the block you are looking at
- `/security_camera:add_at <x> <y> <z> <yaw> <pitch>` — register by coordinates
- `/security_camera:name <x> <y> <z> <name>` — set a camera name
- `/security_camera:night <x> <y> <z> <true|false>` — set night vision
- `/security_camera:list` — list cameras
- `/security_camera:exit` — exit camera view

## Notes

- Image files are not saved. Use your device's screenshot feature.
- Camera view ends automatically after 60 seconds.
- At least 9 free main-inventory slots are required to start monitoring, because the hotbar is moved there temporarily.
- The camera block is interactive, so sneaking is required when placing blocks on or next to it.
- Command descriptions are shown in English.
- In-game text supports Japanese and English (automatic by client locale).

## Build

```sh
npm install
npm run build
```

The `.mcaddon` / `.mcpack` files are created in `dist/`.
