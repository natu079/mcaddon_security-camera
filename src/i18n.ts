import type { Player } from "@minecraft/server";

export type Lang = "ja" | "en";

export function langOfLocale(locale: string | undefined | null): Lang {
  return typeof locale === "string" && locale.toLowerCase().startsWith("ja") ? "ja" : "en";
}

export function langOfPlayer(player: Player): Lang {
  try {
    return langOfLocale(player.clientSystemInfo.locale);
  } catch {
    return "en";
  }
}

const ja = {
  prefix: "§b[防犯カメラ]§r",
  facing_north: "北",
  facing_south: "南",
  facing_east: "東",
  facing_west: "西",
  facing_up: "上",
  facing_down: "下",
  default_camera_name: "カメラ",
  night_badge: "夜間",
  camera_limit: "§cカメラの上限（{max}台）に達しています。",
  camera_registered: "カメラを登録しました（向き: {facing}）",
  inventory_read_error: "§cインベントリを読み取れません。",
  force_exit_done: "カメラ視点を強制解除しました",
  exit_done: "監視を終了しました",
  hint_hotbar: " / 1:前 2:次 3:夜間 4:終了 5:メニュー",
  hint_monitor: " / モニターの操作画面で切替",
  watching: "監視中: {name}（{facing}向き）",
  switch_failed: "§cカメラを切り替えられませんでした: {error}",
  no_space_notice:
    "§eインベントリの空きが足りないため、ホットバーは変更せず、モニターの操作画面で切り替えます。",
  monitor_title: "監視モニター",
  monitor_body_select: "監視するカメラを選んでください。",
  monitor_body_empty: "このディメンションにカメラがありません。\n防犯カメラを設置してください。",
  list_page_info: "ページ {page}/{pages}（全{total}台）",
  list_prev_page: "前のページ",
  list_next_page: "次のページ",
  close: "閉じる",
  force_exit_button: "§c強制解除（カメラ視点を戻す）",
  control_title: "監視コントロール",
  control_current: "現在: {camera}",
  night_mode_label: "夜間モード: {state}",
  control_prev: "前のカメラ",
  control_next: "次のカメラ",
  control_night_turn_on: "夜間モード: ON にする",
  control_night_turn_off: "夜間モード: OFF にする",
  control_exit: "監視を終了",
  control_force: "§c強制解除",
  settings_title: "カメラ設定",
  settings_name_label: "カメラ名",
  settings_name_placeholder: "例: 玄関",
  settings_night_label: "夜間モード",
  settings_save: "保存",
  settings_saved: "設定を保存しました",
  turned_facing: "{name} の向きを {facing} に変更",
  night_vision_status: "夜間モード: {state}",
  not_monitoring: "監視中ではありません",
  cmd_player_only: "プレイヤーから実行してください",
  cmd_no_camera: "その位置に防犯カメラがありません",
  cmd_no_hotbar: "復元するホットバーはありません",
  cmd_hotbar_restored: "ホットバーを復元しました",
  cmd_list_empty: "なし",
  cmd_list_night_suffix: " 夜間",
} as const;

type MessageKey = keyof typeof ja;

const en: Record<MessageKey, string> = {
  prefix: "§b[Security Camera]§r",
  facing_north: "North",
  facing_south: "South",
  facing_east: "East",
  facing_west: "West",
  facing_up: "Up",
  facing_down: "Down",
  default_camera_name: "Camera",
  night_badge: "Night",
  camera_limit: "§cCamera limit reached ({max} cameras).",
  camera_registered: "Camera registered (facing: {facing})",
  inventory_read_error: "§cCould not read your inventory.",
  force_exit_done: "Camera view force-closed",
  exit_done: "Stopped monitoring",
  hint_hotbar: " / 1:Prev 2:Next 3:Night 4:Exit 5:Menu",
  hint_monitor: " / Switch from the monitor menu",
  watching: "Watching: {name} ({facing})",
  switch_failed: "§cCould not switch camera: {error}",
  no_space_notice:
    "§eNot enough inventory space, so the hotbar was not changed. Use the monitor menu to switch cameras.",
  monitor_title: "Security Monitor",
  monitor_body_select: "Select a camera to monitor.",
  monitor_body_empty: "No cameras in this dimension.\nPlace a security camera first.",
  list_page_info: "Page {page}/{pages} · Total: {total}",
  list_prev_page: "Previous page",
  list_next_page: "Next page",
  close: "Close",
  force_exit_button: "§cForce exit (restore camera view)",
  control_title: "Monitor Controls",
  control_current: "Current: {camera}",
  night_mode_label: "Night vision: {state}",
  control_prev: "Previous camera",
  control_next: "Next camera",
  control_night_turn_on: "Night vision: Turn ON",
  control_night_turn_off: "Night vision: Turn OFF",
  control_exit: "Stop monitoring",
  control_force: "§cForce exit",
  settings_title: "Camera Settings",
  settings_name_label: "Camera name",
  settings_name_placeholder: "e.g. Entrance",
  settings_night_label: "Night Vision",
  settings_save: "Save",
  settings_saved: "Settings saved",
  turned_facing: "Turned {name} to face {facing}",
  night_vision_status: "Night vision: {state}",
  not_monitoring: "Not monitoring",
  cmd_player_only: "Run this command as a player",
  cmd_no_camera: "No security camera at that location",
  cmd_no_hotbar: "No stashed hotbar to restore",
  cmd_hotbar_restored: "Hotbar restored",
  cmd_list_empty: "None",
  cmd_list_night_suffix: " night",
};

const MESSAGES: Record<Lang, Record<MessageKey, string>> = { ja, en };

export function t(
  lang: Lang,
  key: MessageKey,
  params?: Record<string, string | number>
): string {
  const template = MESSAGES[lang][key] ?? MESSAGES.en[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}
