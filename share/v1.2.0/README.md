# Security Camera v1.2.0 共有用キット

Minecraft のアドオン共有サイトにアップロードするための一式です。

## v1.2.0 の変更点

- カメラ登録上限を **64台** に拡張（以前はモニター一覧の上限が20台までだったため、20台までしか扱えませんでした）
- 監視モニターのカメラ一覧に **ページ切り替え** を追加（1ページ8台、64台で全8ページ）
- ページ表示「ページ 1/8（全64台）」と「前のページ / 次のページ」ボタン
- カメラ視点が稀に戻らない問題への対策として、終了後にカメラ解除を自動再試行するウォッチドッグを追加（リモコンの強制解除も継続）
- 日本語／英語の自動切替対応は継続
- ページ計算の単体テストを追加

## ファイル

- `security-camera_v1.2.0.mcaddon` — これをアップロードするのが基本
- `security-camera_v1.2.0_BP.mcpack` — BP 単体
- `security-camera_v1.2.0_RP.mcpack` — RP 単体
- `pack_icon_512.png` — サイトのプロジェクト画像用
- `mcpedl_thumbnail_720x340.png` — MCPEDL 同期用サムネイル（画像タイトルを `MCPEDL` にする）
- `description-ja.txt` / `description-en.txt` — 説明文
- `screenshots/` — 掲載用スクリーンショット9枚（`09-64-cameras.jpg` は64台・8ページ表示の写真）

## アップロード情報

- バージョン: `1.2.0`
- ファイル: `security-camera_v1.2.0.mcaddon`
- Display name: `Security Camera v1.2.0`
- Release type: `Release`
- Game version: `1.26.70` 以降
- Changelog: `Increased camera capacity to 64 per world (previously 20-camera monitor-list limit), added camera list pagination (8 per page), and improved camera reset reliability.`
