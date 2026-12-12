# Security Camera

A Minecraft Bedrock Edition add-on for building a camera surveillance network.

## Features

- **Black Security Camera** and **White Security Camera**
- Click a camera to cycle its facing direction:
  `north → east → south → west → up → down`
- The lens is rendered only on the selected face
- Hold the **Monitor Tablet** and click a camera to set:
  - Camera name
  - Night vision mode
- Use the monitor to open the camera list and switch to that camera's viewpoint
- While viewing, use hotbar remotes:
  - Previous camera
  - Next camera
  - Night vision toggle
  - Exit
- Camera view ends automatically after 60 seconds
- Up to 32 cameras are saved per world

## Items

| Item | Description |
| --- | --- |
| Black Security Camera | Camera block with a black housing |
| White Security Camera | Camera block with a white housing |
| Monitor Tablet | Opens the camera list and control screen |
| Remote: Previous | Switch to the previous camera |
| Remote: Next | Switch to the next camera |
| Remote: Night Vision | Toggle night vision |
| Remote: Exit | Exit camera view |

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

Remote (Previous / Next / Night / Exit):

```text
I R I
R D R
I R I
```

- `B` = black dye
- `W` = white dye
- `D` = white dye (Previous), black dye (Next), blue dye (Night), red dye (Exit)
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
- The camera block is interactive, so sneaking is required when placing blocks on or next to it.

## Build

```sh
npm install
npm run build
```

The `.mcaddon` / `.mcpack` files are created in `dist/`.
