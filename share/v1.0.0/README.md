# Security Camera v1.0.0 共有用キット

Minecraft のアドオン共有サイトにアップロードするための一式です。

## ファイル

- `security-camera_v1.0.0.mcaddon` — これをアップロードするのが基本
- `security-camera_v1.0.0_BP.mcpack` — BP 単体
- `security-camera_v1.0.0_RP.mcpack` — RP 単体
- `pack_icon_512.png` — サイトのプロジェクト画像用
- `mcpedl_thumbnail_720x340.png` — MCPEDL 同期用サムネイル（画像タイトルを `MCPEDL` にする）
- `description-ja.txt` / `description-en.txt` — 説明文
- `submission.md` — CurseForge / MCPEDL の投稿手順とコピペ用テキスト
- `screenshots/` — 掲載用スクリーンショット8枚（番号順に並べる）

Minecraft 内で表示されるアドオンアイコンは、パック内の `pack_icon.png` です。
この v1.0.0 には新しいカメラ＋モニターのアイコンが入っています。

## バージョンについて

- 共有サイト用: **v1.0.0**
- GitHub の開発リポジトリ: v1.3.4

共有サイトでは v1.0.0 を初回公開版として扱い、以後 1.0.1、1.1.0 と上げていきます。
GitHub の過去バージョンとは別の公開ラインです。

## おすすめの公開先

1. **MCPEDL** — Bedrock アドオン専門で、初回公開に向いています
2. **CurseForge** — 知名度が高く、プロジェクト審査があります
3. 両方に同じ v1.0.0 を出す

どちらもアカウントと手動アップロードが必要です。

## プロジェクト情報

### タイトル

- 日本語: `Security Camera — 防犯カメラ`
- English: `Security Camera`

### 短い説明

- 日本語: `黒・白の防犯カメラと監視モニター。6方向の向き変更、カメラ名、夜間モード、ホットバーリモコンに対応。`
- English: `Black and white security cameras with a monitor tablet. Six-way aiming, camera names, night vision, and hotbar remote controls.`

### タグ

`Minecraft`, `Bedrock`, `Addon`, `Security Camera`, `Camera`, `Monitor`, `Surveillance`, `Utility`, `Japanese`

### カテゴリ

- MCPEDL: Addons / Utility
- CurseForge: Minecraft Bedrock / Addons / Utility

## スクリーンショット候補

1. 黒カメラと白カメラを並べた外観
2. カメラをクリックして向きが変わる様子
3. モニターのカメラ一覧
4. 監視中の視点
5. ホットバーの4つのリモコン
6. 夜間モードの見え方
7. カメラ名の設定画面

## アップロード手順

### MCPEDL

1. アカウントを作成してログイン
2. Add-on を投稿
3. タイトル・短い説明・説明文（`description-ja.txt` / `description-en.txt`）を貼り付け
4. カテゴリ Addons / Utility、タグを設定
5. バージョン `1.0.0`
6. `security-camera_v1.0.0.mcaddon` をアップロード
7. `pack_icon_512.png` をプロジェクト画像に設定
8. スクリーンショットを追加
9. ライセンスを選択して公開

### CurseForge

1. CurseForge アカウントでプロジェクト作成
2. Game: Minecraft Bedrock、Category: Addons / Utility
3. プロジェクト画像に `pack_icon_512.png`
4. 説明文を登録
5. `security-camera_v1.0.0.mcaddon` を File としてアップロード
6. バージョン `1.0.0`、ゲームバージョン 1.26.70 系
7. 審査に提出

## ライセンス

公開前に決めてください。

- **MIT** — 改造・再配布を許可
- **All Rights Reserved** — 改変・再配布を制限

## 注意

- 画像保存機能はありません。撮影は端末のスクリーンショットを使います
- カメラ視点は60秒で自動終了します
- カメラは最大32台まで

## 古いバージョンからの更新（重要）

「ID 'e5eae03d-...'、バージョン '1.3.2' の依存関係が失われています」と出る場合は、
**古いセキュリティカメラBP（v1.3.2）がワールドに残っている**ことが原因です。

1. ワールド設定 → ビヘイビアパック / リソースパックから古い Security Camera を削除
2. 可能なら Minecraft の Storage から古い Security Camera パックも削除
3. `security-camera_v1.0.0.mcaddon` をインポート
4. ワールド設定で BP と RP の両方が v1.0.0 になっていることを確認
5. Minecraft を再起動

BP だけ古い、RP だけ新しい、という組み合わせでも同じエラーになります。
必ず BP/RP を同じバージョンで揃えてください。
