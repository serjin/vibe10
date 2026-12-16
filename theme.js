// ===== 사이트 컬러 테마 =====
// 로그인한 사람이 좋아하는 색(user metadata의 favorite_color)을 골랐다면
// 그 색을 주컬러로 삼고, 나머지 컬러(호버·서브·포인트·글자색)를 그 색에 맞게 계산해서 바꿈.
// 고른 색이 없거나 로그인하지 않았으면 style.css의 기본 컬러(남색)를 그대로 씀.

const THEME_STORAGE_KEY = "favoriteColor";
const THEME_VARIABLES = ["--primary", "--primary-hover", "--primary-light", "--primary-text", "--on-primary"];

// ---- 색 계산 도구 ----
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return "#" + [f(0), f(8), f(4)]
    .map((x) => Math.round(x * 255).toString(16).padStart(2, "0"))
    .join("");
}

// 밝기(명도 대비 계산용)
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// 두 색의 명도 대비 (1~21, 클수록 잘 읽힘)
function contrast(hex1, hex2) {
  const a = luminance(hex1), b = luminance(hex2);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// ---- 테마 적용 ----
function applyThemeColor(color) {
  const root = document.documentElement.style;

  // 올바른 색 코드가 아니면 기본 컬러로 되돌림
  if (!color || !/^#[0-9a-f]{6}$/i.test(color)) {
    THEME_VARIABLES.forEach((name) => root.removeProperty(name));
    return;
  }

  const [h, s, l] = rgbToHsl(hexToRgb(color));

  // 주컬러 배경 위 글자: 흰색과 진한 글자 중 더 잘 보이는 쪽
  const onPrimary = contrast(color, "#ffffff") >= contrast(color, "#1c1f2a") ? "#ffffff" : "#1c1f2a";

  // 호버: 조금 더 진하게 (아주 어두운 색이면 조금 더 밝게)
  const hover = hslToHex(h, s, l >= 20 ? l - 8 : l + 10);

  // 서브컬러: 같은 색 계열의 아주 연한 색
  const light = hslToHex(h, Math.min(s, 70), 95);

  // 포인트컬러(글자용): 흰 배경에서 충분히 읽힐 때까지 어둡게
  let textL = l;
  let text = color;
  while (contrast(text, "#ffffff") < 4.5 && textL > 0) {
    textL -= 2;
    text = hslToHex(h, s, Math.max(textL, 0));
  }

  root.setProperty("--primary", color);
  root.setProperty("--primary-hover", hover);
  root.setProperty("--primary-light", light);
  root.setProperty("--primary-text", text);
  root.setProperty("--on-primary", onPrimary);
}

// 로그인 정보(session)를 보고 테마를 정함. 각 페이지에서 로그인 확인 후 호출.
function applyUserTheme(session) {
  const color = session && session.user.user_metadata && session.user.user_metadata.favorite_color;
  if (color) {
    localStorage.setItem(THEME_STORAGE_KEY, color);
  } else {
    localStorage.removeItem(THEME_STORAGE_KEY);
  }
  applyThemeColor(color);
}

// 페이지가 그려지기 전에 지난번 색을 먼저 적용해서, 남색이 잠깐 보였다가 바뀌는 걸 막음
applyThemeColor(localStorage.getItem(THEME_STORAGE_KEY));
