/* ゲーム設定。素材の差し替え・音量・演出時間の調整はこのファイルで行います。 */
window.CONFIG = {
  title: 'ぽにぽにやさかメモリアル♡',
  heroine: '天海やさか',
  player: 'あなた',

  /* ---- 判定（Ver.0.8 確定仕様。変更しないこと） ---- */
  rules: {
    startLove: 30, minLove: 0, maxLove: 100,
    trueLove: 78, trueFun: 7, trueLastChoice: 2, // 最終シーンで3番目（0始まりで2）
    goodLove: 58, normalLove: 35
  },

  /* ---- 初期設定（オプションで変更すると保存されます） ---- */
  defaults: { bgm: 40, se: 55, textSpeed: 6, mute: false, quality: 'auto' },

  /* ---- タイトルの素材 ---- */
  santa: 'assets/title/santa_yasaka.webp',
  logo: 'assets/title/logo.webp',

  /* ---- 背景 ---- */
  backgrounds: {
    title: 'assets/title/title_bg.webp',
    station: 'assets/backgrounds/station.webp',
    cafe: 'assets/backgrounds/cafe.webp',
    gamecenter: 'assets/backgrounds/gamecenter.webp',
    park: 'assets/backgrounds/park.webp',
    illumination: 'assets/backgrounds/illumination.webp',
    restaurant: 'assets/backgrounds/restaurant.webp',
    bar: 'assets/backgrounds/bar.webp',
    hotelFront: 'assets/backgrounds/hotel_front.webp',
    hotelRoom: 'assets/backgrounds/hotel_room.webp',
    home: 'assets/backgrounds/home.webp',
    stationNight: 'assets/backgrounds/station_night.webp',
    homeDark: 'assets/backgrounds/home_dark.webp'
  },
  /* 夜・暗がりのときに使う描き込み済みの背景 */
  toned: { night: { station: 'stationNight' }, dark: { home: 'homeDark' } },
  /* シナリオの場所名 → 背景と空気感（snow / dust / none） */
  places: {
    '駅前': { bg: 'station', air: 'snow' },
    '商店街': { bg: 'station', air: 'snow' },
    'カフェ': { bg: 'cafe', air: 'dust' },
    'ゲームセンター': { bg: 'gamecenter', air: 'dust' },
    '公園': { bg: 'park', air: 'snow' },
    'イルミネーション': { bg: 'illumination', air: 'snow' },
    'レストラン': { bg: 'restaurant', air: 'dust' },
    'バー': { bg: 'bar', air: 'dust' },
    '夜景': { bg: 'hotelFront', air: 'snow' },
    'ホテル前': { bg: 'hotelFront', air: 'snow' },
    'ホテル客室': { bg: 'hotelRoom', air: 'dust' },
    '自宅': { bg: 'home', air: 'none' }
  },

  /* ---- 立ち絵。dx/dy は帯飾りを基準にした位置補正（元画像のpx） ---- */
  faces: [
    { src: 'assets/characters/yasaka_0_normal.webp', dx: 0, dy: 0 },
    { src: 'assets/characters/yasaka_1_displeased.webp', dx: 5.2, dy: -8.1 },
    { src: 'assets/characters/yasaka_2_troubled.webp', dx: -2.4, dy: 2.7 },
    { src: 'assets/characters/yasaka_3_smile.webp', dx: 14.6, dy: -8.5 },
    { src: 'assets/characters/yasaka_4_wink.webp', dx: 7.9, dy: -4.0 }
  ],

  still: 'assets/cg/cg01.webp',
  stillName: '聖夜のひととき',

  /* ---- BGM。gain=曲ごとの音量差の補正、loopAt=この秒数で先頭へクロスフェード ---- */
  bgm: {
    title: { src: 'assets/bgm/title.mp3', gain: 0.33, loopAt: 122.4 },
    day: { src: 'assets/bgm/day.mp3', gain: 0.52, loopAt: 186.4 },
    night: { src: 'assets/bgm/night.mp3', gain: 1.0, loopAt: 166.0 },
    true: { src: 'assets/bgm/true.mp3', gain: 0.8, loopAt: 119.2 }
  },
  nightFromScene: 7, // SCENE 07 から夜のBGM

  /* ---- 効果音 ---- */
  se: {
    cursor: { src: 'assets/se/cursor.mp3', gain: 0.5, gap: 60 },
    decide: { src: 'assets/se/decide.mp3', gain: 0.6, gap: 80 },
    start: { src: 'assets/se/start.mp3', gain: 0.5, gap: 300 },
    advance: { src: 'assets/se/advance.mp3', gain: 0.22, gap: 80 },
    loveUp: { src: 'assets/se/love_up.mp3', gain: 0.6, gap: 200 },
    perfect: { src: 'assets/se/perfect.mp3', gain: 1.0, gap: 200 },
    loveDown: { src: 'assets/se/love_down.mp3', gain: 0.55, gap: 200 },
    door: { src: 'assets/se/door.mp3', gain: 0.8, gap: 200 },
    lightSwitch: { src: 'assets/se/switch.mp3', gain: 1.0, gap: 200 },
    still: { src: 'assets/se/still.mp3', gain: 0.6, gap: 200 },
    endingBright: { src: 'assets/se/still.mp3', gain: 0.6, gap: 200 },
    endingDark: { src: 'assets/se/ending_dark.mp3', gain: 0.6, gap: 200 },
    ink: { src: 'assets/se/ink.mp3', gain: 1.0, gap: 200 }
  },

  /* ---- インク飛沫 ---- */
  ink: 'assets/effects/ink_splatter.webp',
  inkMs: { GOOD: 800, NORMAL: 460, BAD: 240 },

  /* ---- タイトルコール。音量は「SE音量」に連動 ----
     length=声の長さ、delay=タイトルが見えてから始まるまで(ms)、duck=再生中のBGMの割合、
     sweepAt/sweepTime=光の帯が走り始める秒数（「メモリアル♡」の位置）と走る秒数 */
  titleCall: { src: 'assets/voice/title_call.mp3', gain: 1.0, length: 2.7, delay: 1500, duck: 0.4, sweepAt: 1.83, sweepTime: 0.55, glow: 'assets/effects/logo_glow.webp' },

  /* ---- エンディング直前の「白地＋黒インク」 ----
     white=白くなるまで、hold=白のまま、ink=黒インクを見せる時間、fade=エンディング画面へ溶ける時間（ms）
     dark=その前に画面を暗くする時間、se/rate=インク音の大きさと高さ */
  cutImg: 'assets/effects/ink_black.webp',
  cut: {
    GOOD: { dark: 0, white: 260, hold: 60, ink: 280, fade: 950, se: 0.5, rate: 1.15 },
    NORMAL: { dark: 0, white: 90, hold: 70, ink: 260, fade: 560, se: 0.85, rate: 0.92 },
    BAD: { dark: 500, white: 0, hold: 60, ink: 340, fade: 300, se: 1, rate: 0.72 }
  }
};
