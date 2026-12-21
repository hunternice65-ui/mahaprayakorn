/**
 * Zi Wei Dou Shu calculation engine - foundation release.
 *
 * This release validates birth input and exposes the twelve-palace framework.
 * It intentionally does NOT claim to calculate lunar dates, Ming palace,
 * bureau, Zi Wei star placement, transformations, or decade cycles yet.
 * Those calculations depend on a documented school/rule set and verified
 * reference charts. Never substitute guessed positions.
 */

export const PALACE_NAMES = Object.freeze([
  "命宮", "兄弟宮", "夫妻宮", "子女宮",
  "財帛宮", "疾厄宮", "遷移宮", "交友宮",
  "官祿宮", "田宅宮", "福德宮", "父母宮"
]);

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
};

export function validateBirthInput(input) {
  const errors = [];
  if (!isValidDate(input.birthDate)) errors.push("กรุณาระบุวันเกิดที่ถูกต้อง");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.birthTime || "")) errors.push("กรุณาระบุเวลาเกิดให้ถูกต้อง");
  if (!input.birthPlace?.trim()) errors.push("กรุณาระบุสถานที่เกิด");
  if (!["male", "female", "unknown"].includes(input.birthSex)) errors.push("กรุณาเลือกข้อมูลเพศตามแบบฟอร์ม");
  if (!["exact", "approx", "unknown"].includes(input.timeAccuracy)) errors.push("กรุณาระบุความแม่นยำของเวลาเกิด");
  return { ok: errors.length === 0, errors };
}

export function buildPalaceFramework() {
  return PALACE_NAMES.map((name, index) => ({
    index,
    name,
    status: "รอยืนยันตำแหน่งจากกฎสำนักที่เลือก"
  }));
}
