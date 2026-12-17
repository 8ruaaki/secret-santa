/* =====================================================================
 * 北極通販 〜本当に欲しいものが届く店〜  設定ファイル
 * ---------------------------------------------------------------------
 * ここだけ書き換えれば運用できるように、設定値をすべて集約しています。
 *
 * ★ 画像の差し替え方法 ★
 *   images/ フォルダに以下のファイル名で画像を置くだけで自動表示されます。
 *   拡張子は .png / .jpg / .jpeg / .webp のどれでも自動認識します。
 *   （外部URLを使う場合は下の IMAGES / PRODUCTS の imageUrl を1行書き換え）
 *
 *     images/santa_hero.png      … 画面①  サンタのメインビジュアル（1:1 推奨 / 16:9・4:3 も可）
 *     images/item_01.png 〜 16   … 画面②  商品カード＆詳細モーダル（1:1 正方形）
 *     images/order_complete.png  … 画面④  発送準備中のサンタ（1:1 推奨）
 *
 *   画像が無い／読み込めない場合は、🎁＋番号のプレースホルダーが自動表示されます。
 *   どんな比率の画像でも object-fit: cover で枠内にきれいに収まります。
 * ===================================================================== */

/** GAS WebアプリのURL（デプロイ後に発行される「…/exec」のURLを貼り付け） */
const GAS_ENDPOINT_URL = 'https://script.google.com/macros/s/AKfycbwM_4J-3JEWdw0epXy7Ay5HqIramlFa2ZYAIxmbcSj8-HqN4U02T2PKO0Qn-tNJs-ym/exec';

/** セール終了（＝回答期限）日時。カウントダウン表示に使用 */
const SALE_DEADLINE = '2026-12-25T00:00:00+09:00';

/** 初回限定でもらえるコイン数 */
const INITIAL_COINS = 3;

/** 共通画像の一元管理 */
const IMAGES = {
  santaHero: 'images/santa_hero.jpg',
  orderComplete: 'images/order_complete.jpg',
};

/**
 * 商品マスタ（フロント用）
 * ※ネタバレ防止のため「元の欲求」「想定プレゼント」は持たせない（GAS側のみ）
 */
const PRODUCTS = [
  { id: '01', badge: '送料無料', title: '不安がすーっと遠のく静寂', copy: '何も起きない、ただ安心できる夜をお届け', price: 1, imageUrl: 'images/item_01.jpg' },
  { id: '02', badge: '先行予約', title: 'まだ見ぬ世界の小さなカケラ', copy: '「へぇ〜！」と思わず声が出る未知の体験', price: 1, imageUrl: 'images/item_02.jpg' },
  { id: '03', badge: '時間指定可', title: '誰にも干渉されない自分時間', copy: '予定ゼロ・連絡ゼロの自由をそのまま梱包', price: 1, imageUrl: 'images/item_03.jpg' },
  { id: '04', badge: 'のし対応', title: '「よく頑張ったね」の肯定セット', copy: '今年の努力をまるごと認めてもらえる安心感', price: 1, imageUrl: 'images/item_04.jpg' },
  { id: '05', badge: '収納スッキリ', title: '頭の中まで整うクリア感', copy: 'モヤモヤや散らかりがピシッと片付く快感', price: 1, imageUrl: 'images/item_05.jpg' },
  { id: '06', badge: '産地直送', title: '一口で口角が上がるご褒美感', copy: '理屈抜きで「うまい…！」と満たされる瞬間', price: 1, imageUrl: 'images/item_06.jpg' },
  { id: '07', badge: 'おすそ分け可', title: '誰かと笑い合える小さなタネ', copy: '休憩時間にちょっと話したくなる楽しいきっかけ', price: 1, imageUrl: 'images/item_07.jpg' },
  { id: '08', badge: 'エネルギッシュ', title: '体がスッと軽くなる爽快感', copy: 'こもった気分を吹き飛ばす、心地よいリフレッシュ', price: 1, imageUrl: 'images/item_08.jpg' },
  { id: '09', badge: 'コスパ最強', title: 'ムダなく賢く得した気分', copy: '「ちょうどこれが欲しかった」と納得できる実用性', price: 1, imageUrl: 'images/item_09.jpg' },
  { id: '10', badge: '数量限定', title: 'ちょっとだけ誇らしい特別感', copy: '普段よりワンランク上の自分を味わえるひととき', price: 1, imageUrl: 'images/item_10.jpg' },
  { id: '11', badge: 'エシカル', title: '誰かや何かの役に立てた心地よさ', copy: '世界に少しだけ優しくなれた気がする満足感', price: 1, imageUrl: 'images/item_11.jpg' },
  { id: '12', badge: '職人仕上げ', title: '自分の流儀を貫ける誇り', copy: '大切にしているこだわりを、そっと守れる安心感', price: 1, imageUrl: 'images/item_12.jpg' },
  { id: '13', badge: 'あったか便', title: '守られている・寄り添えるぬくもり', copy: '帰りたくなる場所のような、ほっとする温かさ', price: 1, imageUrl: 'images/item_13.jpg' },
  { id: '14', badge: '決定権つき', title: '今日だけ自分の思い通りにできる魔法', copy: '周りに合わせず、主導権を握って進められる爽快感', price: 1, imageUrl: 'images/item_14.jpg' },
  { id: '15', badge: 'ときめき仕様', title: '日常がちょっと映画っぽくなる彩り', copy: '何でもない日に小さなトキメキや美しさを足す演出', price: 1, imageUrl: 'images/item_15.jpg' },
  { id: '16', badge: 'スカッと保証', title: '今年のモヤモヤを吹き飛ばす解放感', copy: '我慢していたストレスを痛快にリセットする一撃', price: 1, imageUrl: 'images/item_16.jpg' },
];
