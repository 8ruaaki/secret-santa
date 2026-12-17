# 北極通販 〜本当に欲しいものが届く店〜

職場のシークレットサンタ用の「気持ちだけを売る」不思議な通販サイトです。
ビルド不要の静的Webアプリ（HTML/CSS/JS）＋ Google Apps Script で動きます。

```
secret-santa/
├─ index.html     … 全4画面（LP / 商品一覧 / カート / 注文完了）
├─ style.css      … デザイン（モバイルファースト）
├─ config.js      … ★設定（GASのURL・期限・商品マスタ・画像パス）
├─ app.js         … アプリ本体
├─ images/        … ★画像置き場（ファイル名は images/README.md 参照）
└─ gas/Code.gs    … ★GASにコピペするバックエンド
```

## セットアップ

1. **GAS を用意**
   - https://script.google.com で新規プロジェクト → `gas/Code.gs` の中身を貼り付け
   - 先頭の `TO_EMAIL` を自分のメールアドレスに変更
   - `testSendMail` を実行して権限を承認（テストの配送伝票メールが届けばOK）
   - 「デプロイ」→「新しいデプロイ」→ ウェブアプリ（実行：自分 / アクセス：全員）
2. **フロントを設定**
   - `config.js` の `GAS_ENDPOINT_URL` に発行された `…/exec` のURLを貼り付け
   - 必要に応じて `SALE_DEADLINE`（カウントダウンの期限）を変更
3. **公開**
   - フォルダごと GitHub Pages / Netlify / Cloudflare Pages などに置けば完成
   - ローカル確認：`index.html` をブラウザで開くだけでも動きます

> `GAS_ENDPOINT_URL` が未設定（`XXXXXXXX` のまま）の場合は **デモモード** になり、送信せずに完了画面へ進みます（内容はブラウザのコンソールに出力）。

## 画像の差し替え

`images/` に `santa_hero.png` / `item_01.png`〜`item_16.png` / `order_complete.png` を置くだけ。
詳しくは [images/README.md](images/README.md)。パスは `config.js` で一元管理しています。

## ネタバレ防止

- フロントには `id, badge, title, copy, price, imageUrl` のみ。
- 「元の欲求（ライスの16の基本欲求）」「想定プレゼント」は `Code.gs` のみに保持し、メールでだけ配達員に届きます。
