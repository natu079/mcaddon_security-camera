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

const CAMERA_BLOCK = "security_camera:camera";
const MONITOR_ITEM = "security_camera:monitor";
const STORAGE_KEY = "security_camera:cameras";
const PREFIX = "§b[防犯カメラ]§r";
const MAX_CAMERAS = 32;
const VIEW_TIMEOUT_TICKS = 20 * 60;

interface CameraInfo {
  dimension: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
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
      const camera = value as Partial<CameraInfo>;
      if (
        typeof camera.dimension !== "string" ||
        typeof camera.x !== "number" ||
        typeof camera.y !== "number" ||
        typeof camera.z !== "number" ||
        typeof camera.yaw !== "number" ||
        typeof camera.pitch !== "number"
      ) {
        continue;
      }
      const info: CameraInfo = {
        dimension: camera.dimension,
        x: camera.x,
        y: camera.y,
        z: camera.z,
        yaw: camera.yaw,
        pitch: camera.pitch,
      };
      cameras.set(keyOfCamera(info), info);
    }
  } catch (error) {
    console.warn(`[SecurityCamera] load failed: ${error}`);
  }
}

function addCamera(block: Block, rotation: Vector2, player?: Player): void {
  if (cameras.size >= MAX_CAMERAS) {
    player?.sendMessage(`${PREFIX} §cカメラの上限（${MAX_CAMERAS}台）に達しています。`);
    return;
  }

  const camera: CameraInfo = {
    dimension: normalizeDimension(block.dimension.id),
    x: block.location.x,
    y: block.location.y,
    z: block.location.z,
    yaw: rotation.y,
    pitch: rotation.x,
  };

  cameras.set(keyOfCamera(camera), camera);
  saveCameras();
  player?.onScreenDisplay.setActionBar(
    `${PREFIX} カメラを登録しました（今の向き）`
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
  const rotation: Vector2 = { x: camera.pitch, y: camera.yaw };

  try {
    player.camera.setCamera("minecraft:free", { location, rotation });
  } catch (error) {
    player.sendMessage(`${PREFIX} §cカメラを切り替えられませんでした: ${error}`);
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
    `${PREFIX} 監視中。スニークで終了（/security_camera:exit）`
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
      `§eカメラ §7(${camera.x}, ${camera.y}, ${camera.z})`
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

function showCameraForm(player: Player, block: Block): void {
  const key = keyOfBlock(block);
  const camera = cameras.get(key);

  if (!camera) {
    addCamera(block, player.getRotation(), player);
    showCameraForm(player, block);
    return;
  }

  const form = new ActionFormData()
    .title("防犯カメラ")
    .body(
      `§7座標: ${camera.x}, ${camera.y}, ${camera.z}\n` +
        `§7向き: yaw ${camera.yaw.toFixed(1)} / pitch ${camera.pitch.toFixed(1)}`
    )
    .button("今の向きに設定")
    .button("このカメラを監視")
    .button("閉じる");

  form.show(player).then((response) => {
    if (response.canceled || response.selection === undefined) return;

    if (response.selection === 0) {
      const rotation = player.getRotation();
      camera.yaw = rotation.y;
      camera.pitch = rotation.x;
      saveCameras();
      player.onScreenDisplay.setActionBar(
        `${PREFIX} カメラの向きを更新しました`
      );
    } else if (response.selection === 1) {
      enterCamera(player, camera);
    }
  });
}

world.afterEvents.worldLoad.subscribe(() => {
  system.run(() => {
    loadCameras();
    console.log(`[SecurityCamera] loaded ${cameras.size} camera(s)`);
  });
});

world.afterEvents.playerPlaceBlock.subscribe((event) => {
  if (event.block.typeId !== CAMERA_BLOCK) return;
  addCamera(event.block, event.player.getRotation(), event.player);
});

world.afterEvents.playerBreakBlock.subscribe((event) => {
  if (event.brokenBlockPermutation.type.id !== CAMERA_BLOCK) return;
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
  if (event.itemStack.typeId !== MONITOR_ITEM) return;

  const player = event.source;
  const now = system.currentTick;
  if ((monitorCooldown.get(player.id) ?? -1000) > now - 10) return;
  monitorCooldown.set(player.id, now);

  if (activeViews.has(player.id)) {
    exitCamera(player);
    return;
  }

  system.run(() => showCameraList(player));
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

system.beforeEvents.startup.subscribe(({ blockComponentRegistry, customCommandRegistry }) => {
  blockComponentRegistry.registerCustomComponent(
    "security_camera:interactive",
    {
      onPlayerInteract: (event) => {
        const player = event.player;
        if (!player) return;
        system.run(() => showCameraForm(player, event.block));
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
      if (!block) {
        return {
          status: CustomCommandStatus.Failure,
          message: "その位置を読み込めません",
        };
      }
      addCamera(block, player.getRotation(), player);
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
      if (!block || block.typeId !== CAMERA_BLOCK) {
        return {
          status: CustomCommandStatus.Failure,
          message: "その位置に防犯カメラがありません",
        };
      }
      const player =
        origin.sourceEntity instanceof Player
          ? origin.sourceEntity
          : undefined;
      addCamera(block, { x: Number(pitch), y: Number(yaw) }, player);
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
              `${c.x},${c.y},${c.z} yaw=${c.yaw.toFixed(0)} pitch=${c.pitch.toFixed(0)}`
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
});
