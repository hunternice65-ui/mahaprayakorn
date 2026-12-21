import { validateBirthInput, buildPalaceFramework } from "../../engines/ziwei-engine.js";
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

  const profile = {
    displayName: data.displayName.trim() || "เจ้าของดวง",
    birthDate: data.birthDate,
    birthTime: data.birthTime,
    birthPlace: data.birthPlace.trim(),
    country: data.country,
    birthSex: data.birthSex,
    timeAccuracy: data.timeAccuracy
  };

  document.querySelector("#result-title").textContent = `ผังดวงเบื้องต้นของ ${profile.displayName}`;
  document.querySelector("#result-meta").textContent =
    `${profile.birthDate} · ${profile.birthTime} · ${profile.birthPlace} · Ruleset ${RULESET.version}`;

  palaceGrid.replaceChildren();
  for (const palace of buildPalaceFramework()) {
    const card = document.createElement("article");
    card.className = "palace";
    const title = document.createElement("b");
    title.textContent = palace.name;
    const note = document.createElement("small");
    note.textContent = palace.status;
    card.append(title, note);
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
