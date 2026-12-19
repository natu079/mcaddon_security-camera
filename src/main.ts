import {
  BlockPermutation,
  CommandPermissionLevel,
  CustomCommandParamType,
  CustomCommandStatus,
  InputPermissionCategory,
  ItemStack,
  Player,
  system,
  world,
} from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import type {
  Block,
  CustomCommandOrigin,
  EntityInventoryComponent,
  Vector2,
  Vector3,
} from "@minecraft/server";
import { langOfPlayer, t } from "./i18n";
import type { Lang } from "./i18n";
import { clampPage, getPageCount } from "./paging";
import { cameraViewLocation } from "./view";

const CAMERA_BLACK = "security_camera:camera_black";
const CAMERA_WHITE = "security_camera:camera_white";
const CAMERA_BLOCKS = new Set([CAMERA_BLACK, CAMERA_WHITE]);
const MONITOR_ITEM = "security_camera:monitor";
const REMOTE_PREV = "security_camera:remote_prev";
const REMOTE_NEXT = "security_camera:remote_next";
const REMOTE_NIGHT = "security_camera:remote_night";
const REMOTE_EXIT = "security_camera:remote_exit";
const REMOTE_MENU = "security_camera:remote_menu";
const REMOTE_ITEMS = new Set([
  REMOTE_PREV,
  REMOTE_NEXT,
  REMOTE_NIGHT,
  REMOTE_EXIT,
  REMOTE_MENU,
]);
const STORAGE_KEY = "security_camera:cameras";
const MAX_CAMERAS = 64;
const CAMERA_LIST_PAGE_SIZE = 8;
const CAMERA_RESET_RETRY_TICKS = 60;
const VIEW_TIMEOUT_TICKS = 20 * 60;
const NIGHT_VISION_DURATION_TICKS = 20 * 60;
const NIGHT_VISION_REFRESH_TICKS = 20 * 10;
const HOTBAR_STATE_KEY = "security_camera:hotbar_state";
const CAMERA_PRESET = "security_camera:free";

const FACINGS = ["north", "east", "south", "west", "up", "down"] as const;
type Facing = (typeof FACINGS)[number];

const FACING_MESSAGE_KEYS = {
  north: "facing_north",
  east: "facing_east",
  south: "facing_south",
  west: "facing_west",
  up: "facing_up",
  down: "facing_down",
} as const;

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

interface HotbarMove {
  from: number;
  to: number;
}

interface HotbarSnapshot {
  selected: number;
  moves: HotbarMove[];
}

const cameras = new Map<string, CameraInfo>();
const activeViews = new Map<string, ActiveView>();
const pendingCameraResets = new Map<string, number>();
const useCooldown = new Map<string, number>();
const hotbarSnapshots = new Map<string, HotbarSnapshot>();

function readSharedScore(name: string, fallback = 0): number {
  try {
    const objective = world.scoreboard.getObjective(name);
    if (!objective) return fallback;
    const value = objective.getScore("global");
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

/** While a night-timer night is playing, keep camera views open instead of timing out at 60 seconds. */
function isNightShiftPlaying(): boolean {
  try {
    const objective = world.scoreboard.getObjective("nt_phase");
    if (!objective) return false;
    return readSharedScore("nt_phase", 0) === 1;
  } catch {
    return false;
  }
}

/** Publish the number of players currently viewing a camera for the power-grid add-on. */
function syncViewingScore(): void {
  try {
    const objective = world.scoreboard.getObjective("sc_viewing");
    if (objective) objective.setScore("global", activeViews.size);
  } catch {
    // ignore
  }
}

function restoreCameraInput(player: Player): void {
  try {
    player.inputPermissions.setPermissionCategory(
      InputPermissionCategory.Camera,
      true
    );
  } catch {
    // ignore
  }
}

function safeClearCamera(player: Player): void {
  try {
    player.camera.clear();
  } catch {
    // ignore; retried by the pending-reset watchdog
  }
}

/** Immediately return the player's camera and keep retrying for a short time if needed. */
function clearPlayerCamera(player: Player, scheduleRetry = false): void {
  if (activeViews.has(player.id)) return;
  restoreCameraInput(player);
  safeClearCamera(player);
  if (scheduleRetry) {
    pendingCameraResets.set(
      player.id,
      system.currentTick + CAMERA_RESET_RETRY_TICKS
    );
  }
}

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

function facingLabel(facing: Facing, lang: Lang): string {
  return t(lang, FACING_MESSAGE_KEYS[facing]);
}

function langOfOrigin(origin: CustomCommandOrigin): Lang {
  const entity = origin.sourceEntity;
  return entity instanceof Player ? langOfPlayer(entity) : "en";
}

function getHeldItemType(player: Player): string | undefined {
  const inventory = player.getComponent(
    "minecraft:inventory"
  ) as EntityInventoryComponent | undefined;
  return inventory?.container?.getItem(player.selectedSlotIndex)?.typeId;
}

function cameraName(camera: CameraInfo, lang: Lang): string {
  return camera.name?.trim() || t(lang, "default_camera_name");
}

function cameraLabel(camera: CameraInfo, lang: Lang): string {
  return (
    `§e${cameraName(camera, lang)} §7(${camera.x}, ${camera.y}, ${camera.z}) ` +
    `§8[${facingLabel(camera.facing, lang)}]` +
    (camera.nightVision ? ` §b${t(lang, "night_badge")}` : "")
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
    if (player) {
      const lang = langOfPlayer(player);
      player.sendMessage(
        `${t(lang, "prefix")} ${t(lang, "camera_limit", { max: MAX_CAMERAS })}`
      );
    }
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

  if (player) {
    const lang = langOfPlayer(player);
    player.onScreenDisplay.setActionBar(
      `${t(lang, "prefix")} ${t(lang, "camera_registered", { facing: facingLabel(facing, lang) })}`
    );
  }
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
    player.addEffect("night_vision", NIGHT_VISION_DURATION_TICKS, {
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

function getInventoryContainer(player: Player) {
  const inventory = player.getComponent(
    "minecraft:inventory"
  ) as EntityInventoryComponent | undefined;
  return inventory?.container;
}

function saveHotbarSnapshots(): void {
  try {
    world.setDynamicProperty(
      HOTBAR_STATE_KEY,
      JSON.stringify(Object.fromEntries(hotbarSnapshots))
    );
  } catch (error) {
    console.warn(`[SecurityCamera] hotbar save failed: ${error}`);
  }
}

function loadHotbarSnapshots(): void {
  try {
    const raw = world.getDynamicProperty(HOTBAR_STATE_KEY);
    if (typeof raw !== "string") return;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;

    for (const [playerId, value] of Object.entries(parsed)) {
      if (!value || typeof value !== "object") continue;
      const snapshot = value as Partial<HotbarSnapshot>;
      if (
        typeof snapshot.selected !== "number" ||
        !Array.isArray(snapshot.moves)
      ) {
        continue;
      }

      const moves = snapshot.moves
        .filter(
          (move): move is HotbarMove =>
            Boolean(move) &&
            typeof move === "object" &&
            typeof move.from === "number" &&
            typeof move.to === "number"
        )
        .slice(0, 9);

      hotbarSnapshots.set(playerId, {
        selected: snapshot.selected,
        moves,
      });
    }
  } catch (error) {
    console.warn(`[SecurityCamera] hotbar load failed: ${error}`);
  }
}

function setRemoteHotbar(container: {
  setItem: (slot: number, item?: ItemStack) => void;
}): void {
  const remotes = [
    REMOTE_PREV,
    REMOTE_NEXT,
    REMOTE_NIGHT,
    REMOTE_EXIT,
    REMOTE_MENU,
  ];
  for (let slot = 0; slot < 9; slot++) {
    container.setItem(slot, undefined);
  }
  remotes.forEach((typeId, index) => {
    container.setItem(index, new ItemStack(typeId, 1));
  });
}

type HotbarWithdrawResult = "ok" | "no_space" | "error";

function withdrawHotbar(player: Player): HotbarWithdrawResult {
  if (hotbarSnapshots.has(player.id)) {
    restoreHotbar(player);
    if (hotbarSnapshots.has(player.id)) return "error";
  }

  const container = getInventoryContainer(player);
  if (!container) {
    const lang = langOfPlayer(player);
    player.sendMessage(`${t(lang, "prefix")} ${t(lang, "inventory_read_error")}`);
    return "error";
  }

  const items: { slot: number; item: ItemStack }[] = [];
  for (let slot = 0; slot < 9; slot++) {
    const item = container.getItem(slot);
    if (item) items.push({ slot, item });
  }

  const freeSlots: number[] = [];
  for (let slot = 9; slot < container.size; slot++) {
    if (!container.getItem(slot)) freeSlots.push(slot);
  }

  if (freeSlots.length < items.length) {
    return "no_space";
  }

  const selected = player.selectedSlotIndex;
  const moves: HotbarMove[] = [];

  try {
    for (const { slot, item } of items) {
      const target = freeSlots.shift()!;
      container.setItem(target, item);
      container.setItem(slot, undefined);
      moves.push({ from: slot, to: target });
    }

    setRemoteHotbar(container);
    hotbarSnapshots.set(player.id, { selected, moves });
    saveHotbarSnapshots();
    player.selectedSlotIndex = 0;
    return "ok";
  } catch (error) {
    console.warn(`[SecurityCamera] hotbar withdraw failed: ${error}`);
    try {
      for (let slot = 0; slot < 9; slot++) {
        container.setItem(slot, undefined);
      }
      for (const move of moves) {
        const item = container.getItem(move.to);
        if (item && !REMOTE_ITEMS.has(item.typeId)) {
          container.setItem(move.from, item);
          container.setItem(move.to, undefined);
        }
      }
    } catch {
      // ignore
    }
    return "error";
  }
}

function restoreHotbar(player: Player): void {
  const snapshot = hotbarSnapshots.get(player.id);
  if (!snapshot) return;

  const container = getInventoryContainer(player);
  if (!container) return;

  try {
    let restored = 0;

    for (const move of snapshot.moves) {
      const item = container.getItem(move.to);
      if (!item || REMOTE_ITEMS.has(item.typeId)) continue;
      container.setItem(move.from, item);
      container.setItem(move.to, undefined);
      restored += 1;
    }

    // 残っているリモコンだけを消す（元アイテムは消さない）
    for (let slot = 0; slot < 9; slot++) {
      const item = container.getItem(slot);
      if (item && REMOTE_ITEMS.has(item.typeId)) {
        container.setItem(slot, undefined);
      }
    }

    if (snapshot.selected >= 0 && snapshot.selected < 9) {
      player.selectedSlotIndex = snapshot.selected;
    }

    hotbarSnapshots.delete(player.id);
    saveHotbarSnapshots();
    console.log(
      `[SecurityCamera] hotbar restored for ${player.name}: ` +
        `${restored}/${snapshot.moves.length}`
    );
  } catch (error) {
    console.warn(`[SecurityCamera] hotbar restore failed: ${error}`);
  }
}

function forceExitCamera(player: Player): void {
  activeViews.delete(player.id);
  syncViewingScore();
  clearPlayerCamera(player, true);

  clearNightVision(player);
  restoreHotbar(player);

  system.run(() => {
    if (activeViews.has(player.id)) return;
    clearPlayerCamera(player, true);
    restoreHotbar(player);
  });

  console.log(`[SecurityCamera] force exit: ${player.name}`);

  const lang = langOfPlayer(player);
  player.onScreenDisplay.setActionBar(`${t(lang, "prefix")} ${t(lang, "force_exit_done")}`);
}

function exitCamera(player: Player, notify = true): void {
  const view = activeViews.get(player.id);
  activeViews.delete(player.id);
  syncViewingScore();
  clearPlayerCamera(player, true);

  if (view?.nightVision) clearNightVision(player);

  // リモコン使用イベントの完了後にホットバーを戻す
  system.run(() => {
    if (activeViews.has(player.id)) return;
    clearPlayerCamera(player, true);
    restoreHotbar(player);
  });

  if (notify) {
    const lang = langOfPlayer(player);
    player.onScreenDisplay.setActionBar(`${t(lang, "prefix")} ${t(lang, "exit_done")}`);
  }
}

function setCameraView(
  player: Player,
  camera: CameraInfo,
  existing?: ActiveView
): void {
  const location: Vector3 = cameraViewLocation(
    camera.x,
    camera.y,
    camera.z,
    camera.facing
  );
  const rotation = rotationOfFacing(camera.facing);

  // カメラ設定前にナイトビジョンを反映する
  if (existing) {
    if (existing.nightVision && !camera.nightVision) {
      clearNightVision(player);
    } else if (!existing.nightVision && camera.nightVision) {
      applyNightVision(player);
    }
  } else if (camera.nightVision) {
    applyNightVision(player);
  }

  try {
    player.camera.setCamera(CAMERA_PRESET, { location, rotation });
  } catch {
    player.camera.setCamera("minecraft:free", { location, rotation });
  }

  pendingCameraResets.delete(player.id);
  activeViews.set(player.id, {
    cameraKey: keyOfCamera(camera),
    location,
    rotation,
    startedTick: existing?.startedTick ?? system.currentTick,
    nightVision: camera.nightVision,
  });
  syncViewingScore();

  const lang = langOfPlayer(player);
  const controlHint = hotbarSnapshots.has(player.id)
    ? t(lang, "hint_hotbar")
    : t(lang, "hint_monitor");

  player.onScreenDisplay.setActionBar(
    `${t(lang, "prefix")} ` +
      t(lang, "watching", {
        name: cameraName(camera, lang),
        facing: facingLabel(camera.facing, lang),
      }) +
      controlHint
  );
}

function enterCamera(player: Player, camera: CameraInfo): void {
  const existing = activeViews.get(player.id);

  if (existing) {
    try {
      setCameraView(player, camera, existing);
    } catch (error) {
      const lang = langOfPlayer(player);
      player.sendMessage(
        `${t(lang, "prefix")} ${t(lang, "switch_failed", { error: String(error) })}`
      );
    }
    return;
  }

  const withdrawResult = withdrawHotbar(player);
  if (withdrawResult === "error") return;
  if (withdrawResult === "no_space") {
    const lang = langOfPlayer(player);
    player.sendMessage(`${t(lang, "prefix")} ${t(lang, "no_space_notice")}`);
  }

  try {
    setCameraView(player, camera);
  } catch (error) {
    restoreHotbar(player);
    const lang = langOfPlayer(player);
    player.sendMessage(
      `${t(lang, "prefix")} ${t(lang, "switch_failed", { error: String(error) })}`
    );
    return;
  }

  try {
    player.inputPermissions.setPermissionCategory(
      InputPermissionCategory.Camera,
      false
    );
  } catch {
    // ignore
  }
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

function showCameraList(player: Player, page = 0): void {
  const lang = langOfPlayer(player);
  const allCameras = camerasInDimension(normalizeDimension(player.dimension.id));
  const total = allCameras.length;
  const pageCount = getPageCount(total, CAMERA_LIST_PAGE_SIZE);
  const safePage = clampPage(page, pageCount);
  const startIndex = safePage * CAMERA_LIST_PAGE_SIZE;
  const camerasOnPage = allCameras.slice(startIndex, startIndex + CAMERA_LIST_PAGE_SIZE);

  type ListAction =
    | { kind: "camera"; camera: CameraInfo }
    | { kind: "prev" }
    | { kind: "next" }
    | { kind: "force" }
    | { kind: "close" };
  const actions: ListAction[] = [];

  const form = new ActionFormData()
    .title(t(lang, "monitor_title"))
    .body(
      total > 0
        ? `${t(lang, "monitor_body_select")}\n` +
            t(lang, "list_page_info", {
              page: safePage + 1,
              pages: pageCount,
              total,
            })
        : t(lang, "monitor_body_empty")
    );

  for (const camera of camerasOnPage) {
    form.button(cameraLabel(camera, lang));
    actions.push({ kind: "camera", camera });
  }

  if (total === 0) {
    form.button(t(lang, "close"));
    actions.push({ kind: "close" });
  } else {
    if (safePage > 0) {
      form.button(t(lang, "list_prev_page"));
      actions.push({ kind: "prev" });
    }
    if (safePage < pageCount - 1) {
      form.button(t(lang, "list_next_page"));
      actions.push({ kind: "next" });
    }
  }

  form.button(t(lang, "force_exit_button"));
  actions.push({ kind: "force" });

  form.show(player).then((response) => {
    if (response.canceled || response.selection === undefined) return;
    const action = actions[response.selection];
    if (!action) return;

    if (action.kind === "camera") {
      enterCamera(player, action.camera);
    } else if (action.kind === "prev") {
      system.run(() => showCameraList(player, safePage - 1));
    } else if (action.kind === "next") {
      system.run(() => showCameraList(player, safePage + 1));
    } else if (action.kind === "force") {
      forceExitCamera(player);
    }
  }).catch((error) => {
    console.warn(`[SecurityCamera] camera list form error: ${error}`);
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

  const lang = langOfPlayer(player);
  const nightState = camera.nightVision ? "§bON" : "§7OFF";
  const form = new ActionFormData()
    .title(t(lang, "control_title"))
    .body(
      t(lang, "control_current", { camera: cameraLabel(camera, lang) }) +
        "\n" +
        t(lang, "night_mode_label", { state: nightState })
    )
    .button(t(lang, "control_prev"))
    .button(t(lang, "control_next"))
    .button(
      t(lang, camera.nightVision ? "control_night_turn_off" : "control_night_turn_on")
    )
    .button(t(lang, "control_exit"))
    .button(t(lang, "control_force"))
    .button(t(lang, "close"));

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
      case 4:
        forceExitCamera(player);
        break;
    }
  }).catch((error) => {
    console.warn(`[SecurityCamera] control form error: ${error}`);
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
  const lang = langOfPlayer(player);
  const form = new ModalFormData()
    .title(t(lang, "settings_title"))
    .textField(
      t(lang, "settings_name_label"),
      t(lang, "settings_name_placeholder"),
      {
        defaultValue: current.name ?? "",
      }
    )
    .toggle(t(lang, "settings_night_label"), {
      defaultValue: current.nightVision,
    })
    .submitButton(t(lang, "settings_save"));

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

    const lang = langOfPlayer(player);
    player.onScreenDisplay.setActionBar(`${t(lang, "prefix")} ${t(lang, "settings_saved")}`);
  }).catch((error) => {
    console.warn(`[SecurityCamera] settings form error: ${error}`);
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

  const lang = langOfPlayer(player);
  player.onScreenDisplay.setActionBar(
    `${t(lang, "prefix")} ` +
      t(lang, "turned_facing", {
        name: cameraName(camera, lang),
        facing: facingLabel(next, lang),
      })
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

  try {
    player.playSound("random.orb", { volume: 0.6 });
  } catch {
    // ignore
  }

  const lang = langOfPlayer(player);
  player.onScreenDisplay.setActionBar(
    `${t(lang, "prefix")} ` +
      t(lang, "night_vision_status", { state: camera.nightVision ? "ON" : "OFF" })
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

  if (typeId === REMOTE_MENU) {
    if (activeViews.has(player.id)) {
      showCameraControl(player);
    } else {
      showCameraList(player);
    }
    return;
  }

  if (!activeViews.has(player.id)) {
    const lang = langOfPlayer(player);
    player.onScreenDisplay.setActionBar(`${t(lang, "prefix")} ${t(lang, "not_monitoring")}`);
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
    loadHotbarSnapshots();
    loadCameras();
    syncViewingScore();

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

world.afterEvents.playerSpawn.subscribe((event) => {
  const player = event.player;
  system.run(() => {
    if (activeViews.has(player.id)) {
      exitCamera(player, false);
    } else {
      // Clear any camera perspective left over from a previous session/respawn.
      clearPlayerCamera(player, true);
    }
    restoreHotbar(player);
  });
});

world.afterEvents.playerLeave.subscribe((event) => {
  activeViews.delete(event.playerId);
  syncViewingScore();
  pendingCameraResets.delete(event.playerId);
  // ホットバーの退避記録は残す（次回参加時に復元）
});

system.runInterval(() => {
  for (const [playerId, view] of [...activeViews]) {
    const player = world.getAllPlayers().find((p) => p.id === playerId);

    if (!player) {
      activeViews.delete(playerId);
      syncViewingScore();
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

    if (
      !isNightShiftPlaying() &&
      system.currentTick - view.startedTick > VIEW_TIMEOUT_TICKS
    ) {
      exitCamera(player);
      continue;
    }

    try {
      try {
        player.camera.setCamera(CAMERA_PRESET, {
          location: view.location,
          rotation: view.rotation,
        });
      } catch {
        player.camera.setCamera("minecraft:free", {
          location: view.location,
          rotation: view.rotation,
        });
      }
    } catch {
      exitCamera(player, false);
      continue;
    }

    if (view.nightVision) {
      try {
        const effect = player.getEffect("night_vision");
        if (!effect || effect.duration < NIGHT_VISION_REFRESH_TICKS) {
          applyNightVision(player);
        }
      } catch {
        // ignore
      }
    }
  }

  // Watchdog: keep retrying player.camera.clear() briefly after exiting a view
  // in case the client missed or rejected the first reset.
  for (const [playerId, expireTick] of [...pendingCameraResets]) {
    if (activeViews.has(playerId)) {
      pendingCameraResets.delete(playerId);
      continue;
    }
    const player = world.getAllPlayers().find((p) => p.id === playerId);
    if (!player || system.currentTick > expireTick) {
      pendingCameraResets.delete(playerId);
      continue;
    }
    clearPlayerCamera(player);
  }
}, 2);

// 参加直後などにホットバー退避が残っている場合の復元
system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    if (!activeViews.has(player.id) && hotbarSnapshots.has(player.id)) {
      restoreHotbar(player);
    }
  }
}, 20);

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
        description: "Register the camera at the block you are looking at",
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
            message: t("en", "cmd_player_only"),
          };
        }
        const lang = langOfPlayer(player);

        const block = player.dimension.getBlock({
          x: Math.floor(point.x),
          y: Math.floor(point.y),
          z: Math.floor(point.z),
        });
        if (!block || !isCameraBlock(block.typeId)) {
          return {
            status: CustomCommandStatus.Failure,
            message: t(lang, "cmd_no_camera"),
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
        description: "Register a camera at coordinates with yaw and pitch",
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
            message: t(langOfOrigin(origin), "cmd_no_camera"),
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
        description: "Set a camera's name",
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
        description: "Set a camera's night vision mode",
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
        name: "security_camera:restore_hotbar",
        description: "Restore a stashed hotbar",
        permissionLevel: CommandPermissionLevel.Any,
        cheatsRequired: false,
      },
      (origin) => {
        const player = origin.sourceEntity;
        if (!(player instanceof Player)) {
          return {
            status: CustomCommandStatus.Failure,
            message: t("en", "cmd_player_only"),
          };
        }
        const lang = langOfPlayer(player);

        if (!hotbarSnapshots.has(player.id)) {
          return {
            status: CustomCommandStatus.Success,
            message: t(lang, "cmd_no_hotbar"),
          };
        }

        restoreHotbar(player);
        return {
          status: CustomCommandStatus.Success,
          message: t(lang, "cmd_hotbar_restored"),
        };
      }
    );

    customCommandRegistry.registerCommand(
      {
        name: "security_camera:list",
        description: "List registered cameras",
        permissionLevel: CommandPermissionLevel.Any,
        cheatsRequired: false,
      },
      (origin) => {
        const lang = langOfOrigin(origin);
        const text =
          [...cameras.values()]
            .map(
              (camera) =>
                `${cameraName(camera, lang)} (${camera.x},${camera.y},${camera.z}) ` +
                `${facingLabel(camera.facing, lang)}` +
                `${camera.nightVision ? t(lang, "cmd_list_night_suffix") : ""}`
            )
            .join(" | ") || t(lang, "cmd_list_empty");
        if (origin.sourceEntity instanceof Player) {
          origin.sourceEntity.sendMessage(`${t(lang, "prefix")} ${text}`);
        } else {
          console.log(`[SecurityCamera] ${text}`);
        }
        return { status: CustomCommandStatus.Success };
      }
    );

    customCommandRegistry.registerCommand(
      {
        name: "security_camera:exit",
        description: "Stop camera monitoring",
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
