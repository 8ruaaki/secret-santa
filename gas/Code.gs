/**
 * =====================================================================
 *  北極通販 〜本当に欲しいものが届く店〜  バックエンド（Google Apps Script）
 * ---------------------------------------------------------------------
 *  【使い方】
 *   1. https://script.google.com で新規プロジェクトを作成し、このファイルの中身を Code.gs に貼り付け
 *   2. 下の TO_EMAIL を自分（配達員）のメールアドレスに書き換えて保存
 *   3. エディタで testSendMail を一度実行 → 権限を承認（テストメールが届けばOK）
 *   4. 「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」
 *        ・次のユーザーとして実行：自分
 *        ・アクセスできるユーザー：全員
 *   5. 発行された「…/exec」のURLを、フロントエンドの config.js の GAS_ENDPOINT_URL に貼り付け
 *   ※ コードを修正したら「デプロイを管理」→ 編集 →「新バージョン」で再デプロイしてください。
 * =====================================================================
 */

// ===================== 設定値（ここだけ書き換え） =====================
/** 極秘・配送伝票の送信先（配達員＝あなたのメールアドレス） */
const TO_EMAIL = 'your-name@example.com';

/** メール本文の日時表示に使うタイムゾーン */
const TIMEZONE = 'Asia/Tokyo';

/** 1注文あたりの最大コイン数 */
const MAX_COINS = 3;
// =====================================================================


/**
 * 商品マスタ（GAS側のみ）
 * ※「元の欲求」と「想定プレゼントの方向性」はフロントには一切渡さない
 */
const MASTER = {
  '01': { desire: '平穏',       title: '不安がすーっと遠のく静寂',             gifts: '重炭酸系入浴剤、ホットアイマスク、ハーブティー' },
  '02': { desire: '好奇心',     title: 'まだ見ぬ世界の小さなカケラ',           gifts: '海外の珍しいお菓子、世界の紅茶・スパイスお試しセット' },
  '03': { desire: '独立',       title: '誰にも干渉されない自分時間',           gifts: '少し良いドリップコーヒー、一人用スープカップ、耳栓' },
  '04': { desire: '承認',       title: '「よく頑張ったね」の肯定セット',       gifts: '少し高級なハンドクリーム、ブランド系ミニタオル' },
  '05': { desire: '秩序',       title: '頭の中まで整うクリア感',               gifts: 'デスク用ミニトレイ、ケーブルクリップ、上質なペン' },
  '06': { desire: '食事',       title: '一口で口角が上がるご褒美感',           gifts: 'デパ地下の焼き菓子・チョコ、高級ふりかけ、クラフトジャム' },
  '07': { desire: '社会的接触', title: '誰かと笑い合える小さなタネ',           gifts: '個包装クッキー缶、話題のご当地スナック' },
  '08': { desire: '身体活動',   title: '体がスッと軽くなる爽快感',             gifts: '柑橘・ミント系ボディシート、頭皮マッサージブラシ' },
  '09': { desire: '節約',       title: 'ムダなく賢く得した気分',               gifts: 'コンパクトなエコバッグ、良質な日用消耗品' },
  '10': { desire: '地位',       title: 'ちょっとだけ誇らしい特別感',           gifts: 'ブランドのミニリップ/ネイルオイル、限定パッケージのお茶' },
  '11': { desire: '理想主義',   title: '誰かや何かの役に立てた心地よさ',       gifts: 'フェアトレードチョコ、オーガニックコットンハンカチ' },
  '12': { desire: '名誉',       title: '自分の流儀を貫ける誇り',               gifts: '木製スプーン/コースター、老舗ブランドの文房具' },
  '13': { desire: '家族',       title: '守られている・寄り添えるぬくもり',     gifts: 'もこもこルームソックス、具だくさんスープセット' },
  '14': { desire: '権力',       title: '今日だけ自分の思い通りにできる魔法',   gifts: 'デジタルギフト、複数フレーバーのティーバッグアソート' },
  '15': { desire: 'ロマンス',   title: '日常がちょっと映画っぽくなる彩り',     gifts: 'フラワー入浴剤、ミニルームミスト、マカロン' },
  '16': { desire: '復讐',       title: '今年のモヤモヤを吹き飛ばす解放感',     gifts: '強炭酸クラフトドリンク、スパイシー系スナック' },
};

/** 注文パターン定義 */
const PATTERNS = {
  FOCUS: {
    name: '一点集中型',
    shape: '3-0-0',
    advice: '1つの気持ちに全ツッパ！迷いのない“直球ど真ん中”のアイテムを選びましょう。' +
            'ヒントに挙げた方向性のなかから、少しだけグレードの高い王道の一品を選ぶと刺さりやすいです。',
  },
  MAIN_SUB: {
    name: '本命＋サブ型',
    shape: '2-1-0',
    advice: '本命の気持ちを軸に、サブの気持ちをひとさじ足す“掛け合わせ”がおすすめ。' +
            '例：本命アイテムをメインに、サブ要素を感じる小物やパッケージ・メッセージを添える／両方の要素を兼ねた一品を探す。',
  },
  BALANCE: {
    name: 'バランス型',
    shape: '1-1-1',
    advice: 'いろいろな気持ちを少しずつ味わいたいタイプ。小さな詰め合わせ・アソート系がおすすめ。' +
            '3つの欲求それぞれから「ミニサイズ」を1つずつ選んで、ひとつの袋にまとめるのも◎。',
  },
};


// =====================================================================
//  エンドポイント
// =====================================================================

/** 注文受付（フロントから text/plain で JSON 文字列が届く） */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('リクエストボディが空です');
    }

    let data;
    try {
      data = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      throw new Error('JSONの形式が不正です');
    }

    const order = normalizeOrder_(data);
    const pattern = detectPattern_(order.lines);
    const subject = '【北極通販】極秘・配送伝票が届きました（' + pattern.name + '）';
    const body = buildMailBody_(order, pattern);

    MailApp.sendEmail({
      to: TO_EMAIL,
      subject: subject,
      body: body,
      name: '北極通販 配送センター',
    });

    return jsonResponse_({ status: 'ok', orderId: order.orderId });
  } catch (err) {
    console.error(err);
    return jsonResponse_({ status: 'error', message: String(err && err.message ? err.message : err) });
  }
}

/** 動作確認用（ブラウザでURLを開くと応答を返す） */
function doGet() {
  return jsonResponse_({ status: 'ok', message: '北極通販 配送センターは稼働中です' });
}


// =====================================================================
//  内部処理
// =====================================================================

/** 受信データの検証と整形 */
function normalizeOrder_(data) {
  if (!data || !Array.isArray(data.items) || data.items.length === 0) {
    throw new Error('注文商品がありません');
  }

  // 同じIDが複数行で来ても合算する
  const qtyById = {};
  data.items.forEach(function (item) {
    const id = String(item.id || '').padStart(2, '0');
    const qty = Math.floor(Number(item.quantity));
    if (!MASTER[id]) throw new Error('不明な商品IDです: ' + item.id);
    if (!(qty > 0)) throw new Error('数量が不正です: ' + item.id);
    qtyById[id] = (qtyById[id] || 0) + qty;
  });

  const lines = Object.keys(qtyById).map(function (id) {
    return {
      id: id,
      quantity: qtyById[id],
      desire: MASTER[id].desire,
      title: MASTER[id].title,
      gifts: MASTER[id].gifts,
    };
  });

  // 数量の多い順（同数ならID順）
  lines.sort(function (a, b) {
    return b.quantity - a.quantity || a.id.localeCompare(b.id);
  });

  const total = lines.reduce(function (s, l) { return s + l.quantity; }, 0);
  if (total > MAX_COINS) throw new Error('コイン数が上限（' + MAX_COINS + '）を超えています');

  const message = String(data.message || '').trim().slice(0, 500);

  return {
    orderId: String(data.orderId || ('NP-' + new Date().getTime())).slice(0, 64),
    createdAt: data.createdAt ? new Date(data.createdAt) : new Date(),
    lines: lines,
    total: total,
    message: message,
  };
}

/**
 * 注文パターンの自動判定
 *   1種類 → 一点集中型（3-0-0）
 *   2種類 → 本命＋サブ型（2-1-0）
 *   3種類 → バランス型（1-1-1）
 * ※ 3コインを使い切らずに注文された場合も、種類数で判定する
 */
function detectPattern_(lines) {
  if (lines.length === 1) return PATTERNS.FOCUS;
  if (lines.length === 2) return PATTERNS.MAIN_SUB;
  return PATTERNS.BALANCE;
}

/** メール本文の組み立て */
function buildMailBody_(order, pattern) {
  const HR = '━━━━━━━━━━━━━━━━━━━━━━━━';
  const hr = '────────────────────────';
  const created = isNaN(order.createdAt.getTime()) ? new Date() : order.createdAt;
  const coinBar = function (n) { return new Array(n + 1).join('🪙'); };

  const out = [];
  out.push('サンタの使者 殿');
  out.push('');
  out.push('北極通販 配送センターより、新しいご注文の「極秘・配送伝票」をお届けします。');
  out.push('※本伝票の内容はお客様には一切表示されていません。取り扱いにご注意ください。');
  out.push('');
  out.push(HR);
  out.push('　📦 極秘・配送伝票');
  out.push(HR);
  out.push('■ 注文ID　　：' + order.orderId);
  const wd = ['日', '月', '火', '水', '木', '金', '土'][Number(Utilities.formatDate(created, TIMEZONE, 'u')) % 7];
  out.push('■ 注文日時　：' + Utilities.formatDate(created, TIMEZONE, 'yyyy/MM/dd') + '（' + wd + '） ' + Utilities.formatDate(created, TIMEZONE, 'HH:mm'));
  out.push('■ 注文パターン：' + pattern.name + '（' + pattern.shape + '）');
  out.push('■ 使用コイン：' + order.total + ' / ' + MAX_COINS + ' サンタコイン');
  if (order.total < MAX_COINS) {
    out.push('　※' + (MAX_COINS - order.total) + 'コインを残したまま注文されています');
  }
  out.push('');

  out.push(hr);
  out.push('【3コインの内訳】');
  out.push(hr);
  order.lines.forEach(function (l, i) {
    const role = pattern === PATTERNS.MAIN_SUB ? (i === 0 ? '［本命］' : '［サブ］') : '';
    out.push(role + '◆ ' + l.desire + ' × ' + l.quantity + '　' + coinBar(l.quantity));
    out.push('　　商品名：' + l.title + '（No.' + l.id + '）');
  });
  out.push('');

  out.push(hr);
  out.push('【お客様からのひとこと】');
  out.push(hr);
  out.push(order.message ? '「' + order.message + '」' : '（ひとことの記入はありませんでした）');
  out.push('');

  out.push(hr);
  out.push('【プレゼント選びのアドバイス】');
  out.push(hr);
  out.push('▼ ' + pattern.name + 'の方へのおすすめ');
  out.push(pattern.advice);
  if (pattern === PATTERNS.MAIN_SUB) {
    out.push('　→ 今回の掛け合わせ：「' + order.lines[0].desire + '」×「' + order.lines[1].desire + '」');
  }
  if (pattern === PATTERNS.BALANCE) {
    out.push('　→ 詰め合わせの軸：' + order.lines.map(function (l) { return '「' + l.desire + '」'; }).join('＋'));
  }
  out.push('');
  out.push('▼ 各欲求のプレゼント選びのヒント');
  order.lines.forEach(function (l) {
    out.push('・' + l.desire + '（×' + l.quantity + '）');
    out.push('　　方向性：' + l.gifts);
  });
  if (order.message) {
    out.push('');
    out.push('▼ ひとことを活かすコツ');
    out.push('お客様のひとことに触れるメッセージカードを添えると、「ちゃんと見てくれていた」感がぐっと高まります。');
  }
  out.push('');

  out.push(hr);
  out.push('【置き配のご案内】');
  out.push(hr);
  out.push('・お客様には「指定の場所へ置き配でお届けします」とのみ案内しています。');
  out.push('・中身・分類名・診断結果・差出人は一切伝わっていません。シークレットのままお届けください。');
  out.push('・プレゼントには注文ID（' + order.orderId + '）を記したメモやタグを添えると、受け取り時の楽しさが増します。');
  out.push('・指定の場所へ、そっと置き配をお願いします。');
  out.push('');
  out.push(HR);
  out.push('北極通販 配送センター 🎅');
  out.push('Merry Christmas & Happy Delivery!');

  return out.join('\n');
}

/** JSONレスポンス生成 */
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}


// =====================================================================
//  テスト用（エディタから実行して権限承認＆動作確認）
// =====================================================================
function testSendMail() {
  const fakeEvent = {
    postData: {
      contents: JSON.stringify({
        orderId: 'NP-TEST-0001',
        createdAt: new Date().toISOString(),
        items: [
          { id: '01', title: '不安がすーっと遠のく静寂', quantity: 2 },
          { id: '06', title: '一口で口角が上がるご褒美感', quantity: 1 },
        ],
        message: '新しい案件をなんとか乗り切った！',
      }),
    },
  };
  const res = doPost(fakeEvent);
  Logger.log(res.getContent());
}
