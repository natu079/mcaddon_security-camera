# Security Camera v1.1.0 共有用キット

Minecraft のアドオン共有サイトにアップロードするための一式です。

## v1.1.0 の変更点

- プレイヤーの Minecraft 言語設定に合わせて、ゲーム内の表示・メッセージ・メニューを自動で切り替え
  - 日本語（`ja_*`）: 日本語
  - その他の言語: English
- 監視モニター、監視コントロール、カメラ設定、コマンド結果、アクションバーなどすべてのゲーム内テキストを日英対応化
- `/security_camera:list` の表示とコマンド説明文を英語化・現地語対応
- 言語判定・メッセージ整形の単体テストを追加

## ファイル

- `security-camera_v1.1.0.mcaddon` — これをアップロードするのが基本
- `security-camera_v1.1.0_BP.mcpack` — BP 単体
- `security-camera_v1.1.0_RP.mcpack` — RP 単体
- `pack_icon_512.png` — サイトのプロジェクト画像用
- `mcpedl_thumbnail_720x340.png` — MCPEDL 同期用サムネイル（画像タイトルを `MCPEDL` にする）
- `description-ja.txt` / `description-en.txt` — 説明文
- `screenshots/` — 掲載用スクリーンショット8枚（v1.0.0 のものを同梱）

## アップロード情報

- バージョン: `1.1.0`
- ファイル: `security-camera_v1.1.0.mcaddon`
- Display name: `Security Camera v1.1.0`
- Release type: `Release`
- Game version: `1.26.70` 以降
- Changelog: `Added automatic Japanese/English language support for all in-game text and menus.`
