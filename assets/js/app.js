import { validateBirthInput, calculateZiWeiFoundation } from "../../engines/ziwei-engine.js";
import { RULESET } from "../../engines/ruleset.js";

const form = document.querySelector("#birth-form");
const results = document.querySelector("#results");
const palaceGrid = document.querySelector("#palace-grid");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  const validation = validateBirthInput(data);
  if (!validation.ok) {
    alert(validation.errors.join("\n"));
    return;
  }

  let chart;
  try {
    chart = calculateZiWeiFoundation(data);
  } catch (error) {
    alert(`ไม่สามารถคำนวณผังดวงได้: ${error.message}`);
    return;
  }

  if (!chart.ok) {
    alert(chart.errors.join("\n"));
    return;
  }

  const displayName = data.displayName.trim() || "เจ้าของดวง";
  document.querySelector("#result-title").textContent = `ผังดวงเบื้องต้นของ ${displayName}`;
  document.querySelector("#result-meta").textContent =
    `${data.birthDate} · ${data.birthTime} · ${data.birthPlace} · Ruleset ${RULESET.version}`;

  document.querySelector("#lunar-summary").textContent =
    `ปฏิทินจีน: ${chart.lunar.year ?? "ไม่ระบุ"} · ${chart.lunar.monthLabel} · วันที่ ${chart.lunar.day}${chart.lunar.isLeapMonth ? " (เดือนอธิกมาส)" : ""}`;
  document.querySelector("#hour-summary").textContent =
    `ยามเกิด: ${chart.hour.label} · 命宮: ${chart.positions.mingBranch} · 身宮: ${chart.positions.bodyBranch}`;
  document.querySelector("#calculation-limitations").textContent =
    chart.limitations.join(" ");

  palaceGrid.replaceChildren();
  for (const palace of chart.palaces) {
    const card = document.createElement("article");
    card.className = "palace";
    const title = document.createElement("b");
    title.textContent = palace.name;
    const branch = document.createElement("strong");
    branch.className = "palace-branch";
    branch.textContent = palace.branch;
    const note = document.createElement("small");
    note.textContent = palace.status;
    card.append(title, branch, note);
    palaceGrid.append(card);
  }

  results.classList.remove("hidden");
  results.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelector("#print-report").addEventListener("click", () => window.print());
document.querySelector("#clear-data").addEventListener("click", () => {
  results.classList.add("hidden");
  form.reset();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
