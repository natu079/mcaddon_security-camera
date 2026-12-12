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
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import type {
  Block,
  EntityInventoryComponent,
  Vector2,
  Vector3,
} from "@minecraft/server";

const CAMERA_BLACK = "security_camera:camera_black";
const CAMERA_WHITE = "security_camera:camera_white";
const CAMERA_BLOCKS = new Set([CAMERA_BLACK, CAMERA_WHITE]);
const MONITOR_ITEM = "security_camera:monitor";
const REMOTE_PREV = "security_camera:remote_prev";
const REMOTE_NEXT = "security_camera:remote_next";
const REMOTE_NIGHT = "security_camera:remote_night";
const REMOTE_EXIT = "security_camera:remote_exit";
const REMOTE_ITEMS = new Set([
  REMOTE_PREV,
  REMOTE_NEXT,
  REMOTE_NIGHT,
  REMOTE_EXIT,
]);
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
  name?: string;
  nightVision: boolean;
}

interface ActiveView {
  cameraKey: string;
  location: Vector3;
  rotation: Vector2;
  startedTick: number;
  nightVision: boolean;
}

const cameras = new Map<string, CameraInfo>();
const activeViews = new Map<string, ActiveView>();
const useCooldown = new Map<string, number>();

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

function isCameraBlock(typeId: string): boolean {
  return CAMERA_BLOCKS.has(typeId);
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

function getHeldItemType(player: Player): string | undefined {
  const inventory = player.getComponent(
    "minecraft:inventory"
  ) as EntityInventoryComponent | undefined;
  return inventory?.container?.getItem(player.selectedSlotIndex)?.typeId;
}

function cameraName(camera: CameraInfo): string {
  return camera.name?.trim() || "カメラ";
}

function cameraLabel(camera: CameraInfo): string {
  return (
    `§e${cameraName(camera)} §7(${camera.x}, ${camera.y}, ${camera.z}) ` +
    `§8[${facingLabel(camera.facing)}]` +
    (camera.nightVision ? " §b夜間" : "")
  );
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
        name:
          typeof camera.name === "string" && camera.name.trim()
            ? camera.name.trim().slice(0, 32)
            : undefined,
        nightVision: Boolean(camera.nightVision),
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
    name: existing?.name,
    nightVision: existing?.nightVision ?? false,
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

function applyNightVision(player: Player): void {
  try {
    player.addEffect("night_vision", 20 * 10, {
      showParticles: false,
    });
  } catch {
    // ignore
  }
}

function clearNightVision(player: Player): void {
  try {
    player.removeEffect("night_vision");
  } catch {
    // ignore
  }
}

function exitCamera(player: Player, notify = true): void {
  const view = activeViews.get(player.id);
  if (!view) return;
  activeViews.delete(player.id);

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

  if (view.nightVision) clearNightVision(player);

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
    nightVision: camera.nightVision,
  });

  try {
    player.inputPermissions.setPermissionCategory(
      InputPermissionCategory.Camera,
      false
    );
  } catch {
    // ignore
  }

  if (camera.nightVision) applyNightVision(player);

  player.onScreenDisplay.setActionBar(
    `${PREFIX} 監視中: ${cameraName(camera)}（${facingLabel(camera.facing)}向き）` +
      ` / ホットバーのリモコンで操作`
  );
}

function camerasInDimension(dimension: string): CameraInfo[] {
  return [...cameras.values()]
    .filter((camera) => camera.dimension === dimension)
    .sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z);
}

function switchCamera(player: Player, offset: number): void {
  const view = activeViews.get(player.id);
  if (!view) return;

  const list = camerasInDimension(normalizeDimension(player.dimension.id));
  if (list.length === 0) return;

  let index = list.findIndex(
    (camera) => keyOfCamera(camera) === view.cameraKey
  );
  if (index < 0) index = 0;

  const next =
    list[(index + offset + list.length) % list.length]!;
  enterCamera(player, next);
}

function showCameraList(player: Player): void {
  const list = camerasInDimension(
    normalizeDimension(player.dimension.id)
  ).slice(0, 20);

  const form = new ActionFormData()
    .title("監視モニター")
    .body(
      list.length > 0
        ? "監視するカメラを選んでください。"
        : "このディメンションにカメラがありません。\n防犯カメラを設置してください。"
    );

  for (const camera of list) {
    form.button(cameraLabel(camera));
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

function showCameraControl(player: Player): void {
  const view = activeViews.get(player.id);
  if (!view) {
    showCameraList(player);
    return;
  }

  const camera = cameras.get(view.cameraKey);
  if (!camera) {
    exitCamera(player, false);
    return;
  }

  const list = camerasInDimension(camera.dimension);
  const form = new ActionFormData()
    .title("監視コントロール")
    .body(
      `現在: ${cameraLabel(camera)}\n` +
        `夜間モード: ${camera.nightVision ? "§bON" : "§7OFF"}`
    )
    .button("前のカメラ")
    .button("次のカメラ")
    .button(`夜間モード: ${camera.nightVision ? "OFF にする" : "ON にする"}`)
    .button("監視を終了")
    .button("閉じる");

  form.show(player).then((response) => {
    if (response.canceled || response.selection === undefined) return;

    switch (response.selection) {
      case 0:
        switchCamera(player, -1);
        system.run(() => showCameraControl(player));
        break;
      case 1:
        switchCamera(player, 1);
        system.run(() => showCameraControl(player));
        break;
      case 2: {
        camera.nightVision = !camera.nightVision;
        saveCameras();

        const active = activeViews.get(player.id);
        if (active) {
          active.nightVision = camera.nightVision;
          if (camera.nightVision) applyNightVision(player);
          else clearNightVision(player);
        }

        system.run(() => showCameraControl(player));
        break;
      }
      case 3:
        exitCamera(player);
        break;
    }
  });
}

function showCameraSettings(player: Player, block: Block): void {
  const key = keyOfBlock(block);
  let camera = cameras.get(key);

  if (!camera) {
    const facing = facingFromRotation(player.getRotation());
    setBlockFacing(block, facing);
    addCamera(block, facing, player);
    camera = cameras.get(key);
  }
  if (!camera) return;

  const current = camera;
  const form = new ModalFormData()
    .title("カメラ設定")
    .textField("カメラ名", "例: 玄関", {
      defaultValue: current.name ?? "",
    })
    .toggle("夜間モード", {
      defaultValue: current.nightVision,
    })
    .submitButton("保存");

  form.show(player).then((response) => {
    if (response.canceled || !response.formValues) return;

    const name = String(response.formValues[0] ?? "").trim();
    current.name = name ? name.slice(0, 32) : undefined;
    current.nightVision = Boolean(response.formValues[1]);
    saveCameras();

    const active = activeViews.get(player.id);
    if (active?.cameraKey === key) {
      active.nightVision = current.nightVision;
      if (current.nightVision) applyNightVision(player);
      else clearNightVision(player);
    }

    player.onScreenDisplay.setActionBar(
      `${PREFIX} 設定を保存しました`
    );
  });
}

function cycleCameraFacing(player: Player, block: Block): void {
  const key = keyOfBlock(block);
  const camera = cameras.get(key);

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
    `${PREFIX} ${cameraName(camera)} の向きを ${facingLabel(next)} に変更`
  );
}

function toggleNightVision(player: Player): void {
  const view = activeViews.get(player.id);
  if (!view) return;

  const camera = cameras.get(view.cameraKey);
  if (!camera) return;

  camera.nightVision = !camera.nightVision;
  saveCameras();

  view.nightVision = camera.nightVision;
  if (camera.nightVision) applyNightVision(player);
  else clearNightVision(player);

  player.onScreenDisplay.setActionBar(
    `${PREFIX} 夜間モード: ${camera.nightVision ? "ON" : "OFF"}`
  );
}

function handleItemUse(player: Player, typeId: string): void {
  const now = system.currentTick;
  if ((useCooldown.get(player.id) ?? -1000) > now - 5) return;
  useCooldown.set(player.id, now);

  if (typeId === MONITOR_ITEM) {
    if (activeViews.has(player.id)) {
      showCameraControl(player);
    } else {
      system.run(() => showCameraList(player));
    }
    return;
  }

  if (!REMOTE_ITEMS.has(typeId)) return;

  if (!activeViews.has(player.id)) {
    player.onScreenDisplay.setActionBar(
      `${PREFIX} 監視中ではありません`
    );
    return;
  }

  switch (typeId) {
    case REMOTE_PREV:
      switchCamera(player, -1);
      break;
    case REMOTE_NEXT:
      switchCamera(player, 1);
      break;
    case REMOTE_NIGHT:
      toggleNightVision(player);
      break;
    case REMOTE_EXIT:
      exitCamera(player);
      break;
  }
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

world.afterEvents.itemUse.subscribe((event) => {
  handleItemUse(event.source, event.itemStack.typeId);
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

    if (
      player.isSneaking &&
      system.currentTick - view.startedTick > 20
    ) {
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
      continue;
    }

    if (view.nightVision) {
      try {
        if (!player.getEffect("night_vision")) {
          applyNightVision(player);
        }
      } catch {
        // ignore
      }
    }
  }
}, 2);

system.beforeEvents.startup.subscribe(
  ({ blockComponentRegistry, customCommandRegistry, itemComponentRegistry }) => {
    itemComponentRegistry.registerCustomComponent(
      "security_camera:monitor_use",
      {
        onUse: (event) => {
          const typeId = event.itemStack?.typeId;
          if (typeId) handleItemUse(event.source, typeId);
        },
      }
    );

    itemComponentRegistry.registerCustomComponent(
      "security_camera:remote_use",
      {
        onUse: (event) => {
          const typeId = event.itemStack?.typeId;
          if (typeId) handleItemUse(event.source, typeId);
        },
      }
    );

    blockComponentRegistry.registerCustomComponent(
      "security_camera:interactive",
      {
        onPlayerInteract: (event) => {
          const player = event.player;
          if (!player) return;

          system.run(() => {
            if (getHeldItemType(player) === MONITOR_ITEM) {
              showCameraSettings(player, event.block);
            } else {
              cycleCameraFacing(player, event.block);
            }
          });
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
        name: "security_camera:name",
        description: "カメラに名前を設定します",
        permissionLevel: CommandPermissionLevel.GameDirectors,
        cheatsRequired: true,
        mandatoryParameters: [
          { name: "location", type: CustomCommandParamType.Location },
          { name: "name", type: CustomCommandParamType.String },
        ],
      },
      (origin, location, name) => {
        const point = location as Vector3;
        const dimension =
          origin.sourceEntity?.dimension ?? world.getDimension("overworld");
        const key = cameraKey(
          normalizeDimension(dimension.id),
          Math.floor(point.x),
          Math.floor(point.y),
          Math.floor(point.z)
        );

        system.run(() => {
          const camera = cameras.get(key);
          if (!camera) return;
          const text = String(name).trim().slice(0, 32);
          camera.name = text || undefined;
          saveCameras();
        });

        return { status: CustomCommandStatus.Success };
      }
    );

    customCommandRegistry.registerCommand(
      {
        name: "security_camera:night",
        description: "カメラの夜間モードを切り替えます",
        permissionLevel: CommandPermissionLevel.GameDirectors,
        cheatsRequired: true,
        mandatoryParameters: [
          { name: "location", type: CustomCommandParamType.Location },
          { name: "on", type: CustomCommandParamType.Boolean },
        ],
      },
      (origin, location, on) => {
        const point = location as Vector3;
        const dimension =
          origin.sourceEntity?.dimension ?? world.getDimension("overworld");
        const key = cameraKey(
          normalizeDimension(dimension.id),
          Math.floor(point.x),
          Math.floor(point.y),
          Math.floor(point.z)
        );

        system.run(() => {
          const camera = cameras.get(key);
          if (!camera) return;
          camera.nightVision = Boolean(on);
          saveCameras();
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
              (camera) =>
                `${cameraName(camera)} (${camera.x},${camera.y},${camera.z}) ` +
                `${camera.facing}${camera.nightVision ? " night" : ""}`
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
