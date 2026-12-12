import {
  BlockPermutation,
  CommandPermissionLevel,
  CustomCommandParamType,
  CustomCommandStatus,
  InputPermissionCategory,
  Player,
  system,
  world,
} from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import type { Block, Vector2, Vector3 } from "@minecraft/server";

const CAMERA_BLACK = "security_camera:camera_black";
const CAMERA_WHITE = "security_camera:camera_white";
const CAMERA_BLOCKS = new Set([CAMERA_BLACK, CAMERA_WHITE]);
const MONITOR_ITEM = "security_camera:monitor";
const STORAGE_KEY = "security_camera:cameras";
const PREFIX = "§b[防犯カメラ]§r";
const MAX_CAMERAS = 32;
const VIEW_TIMEOUT_TICKS = 20 * 60;

const FACINGS = ["north", "east", "south", "west", "up", "down"] as const;
type Facing = (typeof FACINGS)[number];

interface CameraInfo {
  dimension: string;
  x: number;
  y: number;
  z: number;
  facing: Facing;
}

interface ActiveView {
  cameraKey: string;
  location: Vector3;
  rotation: Vector2;
  startedTick: number;
}

const cameras = new Map<string, CameraInfo>();
const activeViews = new Map<string, ActiveView>();
const monitorCooldown = new Map<string, number>();

function normalizeDimension(id: string): string {
  return id.replace(/^minecraft:/, "");
}

function cameraKey(
  dimension: string,
  x: number,
  y: number,
  z: number
): string {
  return `${dimension}:${x},${y},${z}`;
}

function keyOfCamera(camera: CameraInfo): string {
  return cameraKey(camera.dimension, camera.x, camera.y, camera.z);
}

function keyOfBlock(block: Block): string {
  return cameraKey(
    normalizeDimension(block.dimension.id),
    block.location.x,
    block.location.y,
    block.location.z
  );
}

function isFacing(value: unknown): value is Facing {
  return typeof value === "string" && FACINGS.includes(value as Facing);
}

function facingFromRotation(rotation: Vector2): Facing {
  const pitch = rotation.x;
  if (pitch <= -45) return "up";
  if (pitch >= 45) return "down";

  const yaw = ((rotation.y % 360) + 360) % 360;
  if (yaw >= 315 || yaw < 45) return "south";
  if (yaw < 135) return "west";
  if (yaw < 225) return "north";
  return "east";
}

function rotationOfFacing(facing: Facing): Vector2 {
  switch (facing) {
    case "north":
      return { x: 0, y: 180 };
    case "south":
      return { x: 0, y: 0 };
    case "east":
      return { x: 0, y: -90 };
    case "west":
      return { x: 0, y: 90 };
    case "up":
      return { x: -90, y: 0 };
    case "down":
      return { x: 90, y: 0 };
  }
}

function facingLabel(facing: Facing): string {
  switch (facing) {
    case "north":
      return "北";
    case "south":
      return "南";
    case "east":
      return "東";
    case "west":
      return "西";
    case "up":
      return "上";
    case "down":
      return "下";
  }
}

function isCameraBlock(typeId: string): boolean {
  return CAMERA_BLOCKS.has(typeId);
}

function setBlockFacing(block: Block, facing: Facing): void {
  try {
    block.setPermutation(
      BlockPermutation.resolve(block.typeId, {
        "security_camera:facing": facing,
      })
    );
  } catch (error) {
    console.warn(`[SecurityCamera] facing update failed: ${error}`);
  }
}

function saveCameras(): void {
  try {
    world.setDynamicProperty(
      STORAGE_KEY,
      JSON.stringify([...cameras.values()])
    );
  } catch (error) {
    console.warn(`[SecurityCamera] save failed: ${error}`);
  }
}

function loadCameras(): void {
  try {
    const raw = world.getDynamicProperty(STORAGE_KEY);
    if (typeof raw !== "string") return;

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;

    for (const value of parsed.slice(0, MAX_CAMERAS)) {
      if (!value || typeof value !== "object") continue;
      const camera = value as Partial<CameraInfo> & {
        yaw?: number;
        pitch?: number;
      };
      if (
        typeof camera.dimension !== "string" ||
        typeof camera.x !== "number" ||
        typeof camera.y !== "number" ||
        typeof camera.z !== "number"
      ) {
        continue;
      }

      const facing = isFacing(camera.facing)
        ? camera.facing
        : facingFromRotation({
            x: Number(camera.pitch ?? 0),
            y: Number(camera.yaw ?? 0),
          });

      const info: CameraInfo = {
        dimension: camera.dimension,
        x: camera.x,
        y: camera.y,
        z: camera.z,
        facing,
      };
      cameras.set(keyOfCamera(info), info);
    }
  } catch (error) {
    console.warn(`[SecurityCamera] load failed: ${error}`);
  }
}

function addCamera(block: Block, facing: Facing, player?: Player): void {
  const key = keyOfBlock(block);
  const existing = cameras.get(key);

  if (!existing && cameras.size >= MAX_CAMERAS) {
    player?.sendMessage(
      `${PREFIX} §cカメラの上限（${MAX_CAMERAS}台）に達しています。`
    );
    return;
  }

  cameras.set(key, {
    dimension: normalizeDimension(block.dimension.id),
    x: block.location.x,
    y: block.location.y,
    z: block.location.z,
    facing,
  });
  saveCameras();

  player?.onScreenDisplay.setActionBar(
    `${PREFIX} カメラを登録しました（向き: ${facingLabel(facing)}）`
  );
}

function removeCamera(key: string): void {
  if (!cameras.delete(key)) return;
  saveCameras();

  for (const [playerId, view] of [...activeViews]) {
    if (view.cameraKey !== key) continue;
    const player = world.getAllPlayers().find((p) => p.id === playerId);
    if (player) exitCamera(player, false);
  }
}

function exitCamera(player: Player, notify = true): void {
  if (!activeViews.delete(player.id)) return;
  try {
    player.camera.clear();
  } catch {
    // ignore
  }
  try {
    player.inputPermissions.setPermissionCategory(
      InputPermissionCategory.Camera,
      true
    );
  } catch {
    // ignore
  }
  if (notify) {
    player.onScreenDisplay.setActionBar(`${PREFIX} 監視を終了しました`);
  }
}

function enterCamera(player: Player, camera: CameraInfo): void {
  exitCamera(player, false);

  const location: Vector3 = {
    x: camera.x + 0.5,
    y: camera.y + 0.55,
    z: camera.z + 0.5,
  };
  const rotation = rotationOfFacing(camera.facing);

  try {
    player.camera.setCamera("minecraft:free", { location, rotation });
  } catch (error) {
    player.sendMessage(
      `${PREFIX} §cカメラを切り替えられませんでした: ${error}`
    );
    return;
  }

  activeViews.set(player.id, {
    cameraKey: keyOfCamera(camera),
    location,
    rotation,
    startedTick: system.currentTick,
  });

  try {
    player.inputPermissions.setPermissionCategory(
      InputPermissionCategory.Camera,
      false
    );
  } catch {
    // ignore
  }

  player.onScreenDisplay.setActionBar(
    `${PREFIX} 監視中（${facingLabel(camera.facing)}向き）。スニークで終了`
  );
}

function showCameraList(player: Player): void {
  const dimension = normalizeDimension(player.dimension.id);
  const list = [...cameras.values()]
    .filter((camera) => camera.dimension === dimension)
    .sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z)
    .slice(0, 20);

  const form = new ActionFormData()
    .title("監視モニター")
    .body(
      list.length > 0
        ? "監視するカメラを選んでください。"
        : "このディメンションにカメラがありません。\n防犯カメラを設置してください。"
    );

  for (const camera of list) {
    form.button(
      `§eカメラ §7(${camera.x}, ${camera.y}, ${camera.z}) ` +
        `§8[${facingLabel(camera.facing)}]`
    );
  }

  if (list.length === 0) {
    form.button("閉じる");
  }

  form.show(player).then((response) => {
    if (response.canceled || response.selection === undefined) return;
    const camera = list[response.selection];
    if (camera) enterCamera(player, camera);
  });
}

function cycleCameraFacing(player: Player, block: Block): void {
  const key = keyOfBlock(block);
  let camera = cameras.get(key);

  if (!camera) {
    const facing = facingFromRotation(player.getRotation());
    setBlockFacing(block, facing);
    addCamera(block, facing, player);
    return;
  }

  const index = FACINGS.indexOf(camera.facing);
  const next = FACINGS[(index + 1) % FACINGS.length]!;
  camera.facing = next;
  setBlockFacing(block, next);
  saveCameras();

  player.onScreenDisplay.setActionBar(
    `${PREFIX} 向きを ${facingLabel(next)} に変更`
  );
}

world.afterEvents.worldLoad.subscribe(() => {
  system.run(() => {
    loadCameras();

    for (const camera of cameras.values()) {
      try {
        const dimension = world.getDimension(camera.dimension);
        const block = dimension.getBlock({
          x: camera.x,
          y: camera.y,
          z: camera.z,
        });
        if (block && isCameraBlock(block.typeId)) {
          setBlockFacing(block, camera.facing);
        }
      } catch {
        // chunk may not be loaded
      }
    }

    console.log(`[SecurityCamera] loaded ${cameras.size} camera(s)`);
  });
});

world.afterEvents.playerPlaceBlock.subscribe((event) => {
  if (!isCameraBlock(event.block.typeId)) return;

  const facing = facingFromRotation(event.player.getRotation());
  setBlockFacing(event.block, facing);
  addCamera(event.block, facing, event.player);
});

world.afterEvents.playerBreakBlock.subscribe((event) => {
  if (!isCameraBlock(event.brokenBlockPermutation.type.id)) return;
  removeCamera(
    cameraKey(
      normalizeDimension(event.block.dimension.id),
      event.block.location.x,
      event.block.location.y,
      event.block.location.z
    )
  );
});

function handleMonitorUse(player: Player): void {
  const now = system.currentTick;
  if ((monitorCooldown.get(player.id) ?? -1000) > now - 10) return;
  monitorCooldown.set(player.id, now);

  if (activeViews.has(player.id)) {
    exitCamera(player);
    return;
  }

  system.run(() => showCameraList(player));
}

world.afterEvents.itemUse.subscribe((event) => {
  if (event.itemStack.typeId !== MONITOR_ITEM) return;
  handleMonitorUse(event.source);
});

world.afterEvents.playerLeave.subscribe((event) => {
  activeViews.delete(event.playerId);
});

system.runInterval(() => {
  for (const [playerId, view] of [...activeViews]) {
    const player = world.getAllPlayers().find((p) => p.id === playerId);

    if (!player) {
      activeViews.delete(playerId);
      continue;
    }

    if (player.isSneaking) {
      exitCamera(player);
      continue;
    }

    if (!cameras.has(view.cameraKey)) {
      exitCamera(player);
      continue;
    }

    if (system.currentTick - view.startedTick > VIEW_TIMEOUT_TICKS) {
      exitCamera(player);
      continue;
    }

    try {
      player.camera.setCamera("minecraft:free", {
        location: view.location,
        rotation: view.rotation,
      });
    } catch {
      exitCamera(player, false);
    }
  }
}, 2);

system.beforeEvents.startup.subscribe(
  ({ blockComponentRegistry, customCommandRegistry, itemComponentRegistry }) => {
    itemComponentRegistry.registerCustomComponent(
      "security_camera:monitor_use",
      {
        onUse: (event) => {
          handleMonitorUse(event.source);
        },
      }
    );

    blockComponentRegistry.registerCustomComponent(
      "security_camera:interactive",
      {
        onPlayerInteract: (event) => {
          const player = event.player;
          if (!player) return;
          system.run(() => cycleCameraFacing(player, event.block));
        },
      }
    );

    customCommandRegistry.registerCommand(
      {
        name: "security_camera:add",
        description: "実行者が見ている位置にカメラを登録します",
        permissionLevel: CommandPermissionLevel.GameDirectors,
        cheatsRequired: true,
        mandatoryParameters: [
          { name: "location", type: CustomCommandParamType.Location },
        ],
      },
      (origin, location) => {
        const point = location as Vector3;
        const player = origin.sourceEntity;
        if (!(player instanceof Player)) {
          return {
            status: CustomCommandStatus.Failure,
            message: "プレイヤーから実行してください",
          };
        }

        const block = player.dimension.getBlock({
          x: Math.floor(point.x),
          y: Math.floor(point.y),
          z: Math.floor(point.z),
        });
        if (!block || !isCameraBlock(block.typeId)) {
          return {
            status: CustomCommandStatus.Failure,
            message: "その位置に防犯カメラがありません",
          };
        }

        const facing = facingFromRotation(player.getRotation());
        const dimensionId = normalizeDimension(player.dimension.id);
        const { x, y, z } = block.location;

        system.run(() => {
          try {
            const target = world
              .getDimension(dimensionId)
              .getBlock({ x, y, z });
            if (target && isCameraBlock(target.typeId)) {
              setBlockFacing(target, facing);
              addCamera(target, facing, player);
            }
          } catch {
            // ignore
          }
        });

        return { status: CustomCommandStatus.Success };
      }
    );

    customCommandRegistry.registerCommand(
      {
        name: "security_camera:add_at",
        description: "座標と向きを指定してカメラを登録します",
        permissionLevel: CommandPermissionLevel.GameDirectors,
        cheatsRequired: true,
        mandatoryParameters: [
          { name: "location", type: CustomCommandParamType.Location },
          { name: "yaw", type: CustomCommandParamType.Float },
          { name: "pitch", type: CustomCommandParamType.Float },
        ],
      },
      (origin, location, yaw, pitch) => {
        const point = location as Vector3;
        const dimension =
          origin.sourceEntity?.dimension ?? world.getDimension("overworld");
        const block = dimension.getBlock({
          x: Math.floor(point.x),
          y: Math.floor(point.y),
          z: Math.floor(point.z),
        });
        if (!block || !isCameraBlock(block.typeId)) {
          return {
            status: CustomCommandStatus.Failure,
            message: "その位置に防犯カメラがありません",
          };
        }

        const player =
          origin.sourceEntity instanceof Player
            ? origin.sourceEntity
            : undefined;
        const facing = facingFromRotation({
          x: Number(pitch),
          y: Number(yaw),
        });
        const dimensionId = normalizeDimension(dimension.id);
        const { x, y, z } = block.location;

        system.run(() => {
          try {
            const target = world
              .getDimension(dimensionId)
              .getBlock({ x, y, z });
            if (target && isCameraBlock(target.typeId)) {
              setBlockFacing(target, facing);
              addCamera(target, facing, player);
            }
          } catch {
            // ignore
          }
        });

        return { status: CustomCommandStatus.Success };
      }
    );

    customCommandRegistry.registerCommand(
      {
        name: "security_camera:list",
        description: "登録済みカメラを表示します",
        permissionLevel: CommandPermissionLevel.Any,
        cheatsRequired: false,
      },
      (origin) => {
        const text =
          [...cameras.values()]
            .map(
              (c) =>
                `${c.x},${c.y},${c.z} ${c.facing}`
            )
            .join(" | ") || "なし";
        if (origin.sourceEntity instanceof Player) {
          origin.sourceEntity.sendMessage(`${PREFIX} ${text}`);
        } else {
          console.log(`[SecurityCamera] ${text}`);
        }
        return { status: CustomCommandStatus.Success };
      }
    );

    customCommandRegistry.registerCommand(
      {
        name: "security_camera:exit",
        description: "カメラ監視を終了します",
        permissionLevel: CommandPermissionLevel.Any,
        cheatsRequired: false,
      },
      (origin) => {
        const player = origin.sourceEntity;
        if (player instanceof Player) {
          exitCamera(player);
        }
        return { status: CustomCommandStatus.Success };
      }
    );
  }
);
