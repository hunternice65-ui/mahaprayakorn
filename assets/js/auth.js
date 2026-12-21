import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const form = document.querySelector("#auth-form");
const loginTab = document.querySelector("#auth-login-tab");
const signupTab = document.querySelector("#auth-signup-tab");
const nameWrap = document.querySelector("#auth-name-wrap");
const nameInput = document.querySelector("#auth-name");
const emailInput = document.querySelector("#auth-email");
const passwordInput = document.querySelector("#auth-password");
const submitButton = document.querySelector("#auth-submit");
const message = document.querySelector("#auth-message");
const signedOut = document.querySelector("#auth-signed-out");
const signedIn = document.querySelector("#auth-signed-in");
const resetButton = document.querySelector("#auth-reset");
let mode = "login";
let busy = false;

function showMessage(text = "", isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}
function setMode(nextMode) {
  mode = nextMode;
  const isSignup = mode === "signup";
  loginTab.classList.toggle("active", !isSignup);
  signupTab.classList.toggle("active", isSignup);
  nameWrap.classList.toggle("hidden", !isSignup);
  passwordInput.autocomplete = isSignup ? "new-password" : "current-password";
  submitButton.innerHTML = isSignup ? "สร้างบัญชี <span>→</span>" : "เข้าสู่ระบบ <span>→</span>";
  showMessage("");
}
function setBusy(value) {
  busy = value;
  submitButton.disabled = value;
  submitButton.textContent = value ? "กำลังดำเนินการ..." : (mode === "signup" ? "สร้างบัญชี" : "เข้าสู่ระบบ");
}
function renderSession(session) {
  signedOut.classList.toggle("hidden", !!session);
  signedIn.classList.toggle("hidden", !session);
  if (session) {
    const user = session.user;
    const displayName = user.user_metadata?.display_name || user.email || "สมาชิก";
    document.querySelector("#auth-user-name").textContent = displayName;
    document.querySelector("#auth-user-email").textContent = user.email || "";
  }
}

loginTab.addEventListener("click", () => setMode("login"));
signupTab.addEventListener("click", () => setMode("signup"));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const email = emailInput.value.trim();
  const password = passwordInput.value;
  setBusy(true);
  showMessage("");
  try {
    if (mode === "signup") {
      const displayName = nameInput.value.trim();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName } }
      });
      if (error) throw error;
      if (data.session) {
        renderSession(data.session);
        showMessage("สมัครสมาชิกสำเร็จและเข้าสู่ระบบแล้ว");
      } else {
        showMessage("ส่งคำขอสมัครสมาชิกแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ");
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      renderSession(data.session);
      showMessage("เข้าสู่ระบบสำเร็จ");
    }
  } catch (error) {
    showMessage(error.message || "เกิดข้อผิดพลาด กรุณาลองใหม่", true);
  } finally {
    setBusy(false);
    submitButton.innerHTML = mode === "signup" ? "สร้างบัญชี <span>→</span>" : "เข้าสู่ระบบ <span>→</span>";
  }
});

resetButton.addEventListener("click", async () => {
  const email = emailInput.value.trim();
  if (!email) {
    showMessage("กรุณากรอกอีเมลก่อนกดลืมรหัสผ่าน", true);
    emailInput.focus();
    return;
  }
  resetButton.disabled = true;
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + window.location.pathname
    });
    if (error) throw error;
    showMessage("ส่งลิงก์ตั้งรหัสผ่านใหม่แล้ว กรุณาตรวจสอบอีเมล");
  } catch (error) {
    showMessage(error.message || "ไม่สามารถส่งอีเมลได้", true);
  } finally {
    resetButton.disabled = false;
  }
});

document.querySelector("#auth-logout").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    showMessage(error.message, true);
    return;
  }
  renderSession(null);
  showMessage("ออกจากระบบแล้ว");
});

supabase.auth.onAuthStateChange((_event, session) => renderSession(session));
const { data: { session }, error } = await supabase.auth.getSession();
if (error) showMessage(error.message, true);
renderSession(session);
