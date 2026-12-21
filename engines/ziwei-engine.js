/**
 * Deterministic Zi Wei Dou Shu foundation engine.
 *
 * Convention used in this version:
 * 1) 寅宫起正月，顺数至生月.
 * 2) From the birth-month palace, count 子时; count backward to birth hour
 *    for 命宫 and forward for 身宫.
 * 3) Distribute the twelve palaces backward from 命宫 in the standard
 *    sequence: 命、兄弟、夫妻、子女、财帛、疾厄、迁移、交友、官禄、田宅、福德、父母.
 *
 * No star positions are fabricated. Unsupported calendar environments fail
 * explicitly rather than returning guessed lunar dates.
 */

export const EARTHLY_BRANCHES = Object.freeze([
  "子", "丑", "寅", "卯", "辰", "巳",
  "午", "未", "申", "酉", "戌", "亥"
]);

export const PALACE_NAMES = Object.freeze([
  "命宮", "兄弟宮", "夫妻宮", "子女宮",
  "財帛宮", "疾厄宮", "遷移宮", "交友宮",
  "官祿宮", "田宅宮", "福德宮", "父母宮"
]);

const mod = (n, m) => ((n % m) + m) % m;

const MONTH_NAMES = Object.freeze({
  "first month": 1,
  "second month": 2,
  "third month": 3,
  "fourth month": 4,
  "fifth month": 5,
  "sixth month": 6,
  "seventh month": 7,
  "eighth month": 8,
  "ninth month": 9,
  "tenth month": 10,
  "eleventh month": 11,
  "twelfth month": 12
});

function parseLocalDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d, 12, 0, 0, 0);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export function validateBirthInput(input) {
  const errors = [];
  if (!parseLocalDate(input.birthDate)) errors.push("กรุณาระบุวันเกิดที่ถูกต้อง");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.birthTime || "")) errors.push("กรุณาระบุเวลาเกิดให้ถูกต้อง");
  if (!input.birthPlace?.trim()) errors.push("กรุณาระบุสถานที่เกิด");
  if (!["male", "female", "unknown"].includes(input.birthSex)) errors.push("กรุณาเลือกข้อมูลเพศตามแบบฟอร์ม");
  if (!["exact", "approx", "unknown"].includes(input.timeAccuracy)) errors.push("กรุณาระบุความแม่นยำของเวลาเกิด");
  return { ok: errors.length === 0, errors };
}

/**
 * Convert a local Gregorian calendar date to Chinese-calendar month/day.
 * Uses the browser's ECMA-402 Chinese calendar implementation.
 * The date is evaluated at local noon to avoid midnight/DST boundary effects.
 */
export function gregorianToChineseLunar(value) {
  const date = parseLocalDate(value);
  if (!date) throw new Error("วันเกิดไม่ถูกต้อง");

  if (typeof Intl === "undefined" || !Intl.DateTimeFormat) {
    throw new Error("เบราว์เซอร์นี้ไม่รองรับการแปลงปฏิทินจีน");
  }

  let parts;
  try {
    const formatter = new Intl.DateTimeFormat("en-u-ca-chinese", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
    parts = formatter.formatToParts(date);
  } catch {
    throw new Error("ไม่สามารถเรียกใช้ปฏิทินจีนของเบราว์เซอร์ได้");
  }

  const get = (type) => parts.find(p => p.type === type)?.value;
  const rawMonth = (get("month") || "").toLowerCase().trim();
  const isLeapMonth = /bis|leap/.test(rawMonth);
  const normalizedMonth = rawMonth.replace(/bis|leap/g, "").trim();
  const month = MONTH_NAMES[normalizedMonth];
  const day = Number(get("day"));
  const relatedYear = Number(get("relatedYear") || get("year"));

  if (!month || !Number.isInteger(day) || day < 1 || day > 30) {
    throw new Error("รูปแบบผลปฏิทินจีนของเบราว์เซอร์ไม่รองรับ: " + rawMonth);
  }

  return {
    year: Number.isFinite(relatedYear) ? relatedYear : null,
    month,
    day,
    isLeapMonth,
    monthLabel: `${isLeapMonth ? "อธิกมาส " : ""}เดือน ${month}`,
    source: "Intl.DateTimeFormat(en-u-ca-chinese)"
  };
}

/** 子时 is 23:00–00:59; each following branch spans two civil-clock hours. */
export function getBirthHourBranch(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time || "")) {
    throw new Error("เวลาเกิดไม่ถูกต้อง");
  }
  const hour = Number(time.slice(0, 2));
  const branchIndex = Math.floor(((hour + 1) % 24) / 2);
  return {
    index: branchIndex,
    branch: EARTHLY_BRANCHES[branchIndex],
    label: `${EARTHLY_BRANCHES[branchIndex]}時`
  };
}

export function calculateMingBodyPalaces(lunarMonth, hourBranchIndex) {
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    throw new Error("เดือนจันทรคติต้องอยู่ระหว่าง 1–12");
  }
  if (!Number.isInteger(hourBranchIndex) || hourBranchIndex < 0 || hourBranchIndex > 11) {
    throw new Error("ดัชนียามเกิดไม่ถูกต้อง");
  }

  // 寅 is index 2. Month 1 starts at 寅; count forward by lunar month.
  const monthPalaceIndex = mod(2 + lunarMonth - 1, 12);
  const mingIndex = mod(monthPalaceIndex - hourBranchIndex, 12);
  const bodyIndex = mod(monthPalaceIndex + hourBranchIndex, 12);

  return {
    monthPalaceBranch: EARTHLY_BRANCHES[monthPalaceIndex],
    mingBranch: EARTHLY_BRANCHES[mingIndex],
    bodyBranch: EARTHLY_BRANCHES[bodyIndex],
    mingBranchIndex: mingIndex,
    bodyBranchIndex: bodyIndex
  };
}

export function buildTwelvePalaces(mingBranchIndex) {
  if (!Number.isInteger(mingBranchIndex) || mingBranchIndex < 0 || mingBranchIndex > 11) {
    throw new Error("ตำแหน่ง命宮ไม่ถูกต้อง");
  }
  return PALACE_NAMES.map((name, index) => {
    const branchIndex = mod(mingBranchIndex - index, 12);
    return {
      index,
      name,
      branch: EARTHLY_BRANCHES[branchIndex],
      status: "คำนวณจากกฎการเรียง 12 ภพ รุ่น 0.2.0"
    };
  });
}

export function calculateZiWeiFoundation(input) {
  const validation = validateBirthInput(input);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }

  const lunar = gregorianToChineseLunar(input.birthDate);
  const hour = getBirthHourBranch(input.birthTime);
  const positions = calculateMingBodyPalaces(lunar.month, hour.index);
  const palaces = buildTwelvePalaces(positions.mingBranchIndex);

  return {
    ok: true,
    ruleset: "mahaprayakorn-ziwei-baseline@0.2.0",
    calendarMode: "local-civil-time",
    input: {
      birthDate: input.birthDate,
      birthTime: input.birthTime,
      birthPlace: input.birthPlace,
      birthSex: input.birthSex,
      timeAccuracy: input.timeAccuracy
    },
    lunar,
    hour,
    positions,
    palaces,
    notCalculated: [
      "五行局",
      "紫微星及十四主星",
      "四化",
      "辅曜与杂曜",
      "大限、流年、流月"
    ],
    limitations: [
      "การแปลงปฏิทินจีนอาศัย Intl ของเบราว์เซอร์ จึงต้องตรวจสอบกับปฏิทินอ้างอิงก่อนใช้งานเชิงพาณิชย์",
      "ยังไม่คำนวณดาวหรือคำพยากรณ์ จนกว่าจะผ่านการตรวจสอบสูตรและดวงทดสอบ"
    ]
  };
}
