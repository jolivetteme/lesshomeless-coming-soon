const root = document.documentElement;
const toggle = document.getElementById("themeToggle");
const label = document.getElementById("themeLabel");
const icon = document.getElementById("themeIcon");
const phone = document.getElementById("phonePreview");
const form = document.getElementById("signupForm");
const emailInput = document.getElementById("email");
const message = document.getElementById("formMessage");
const submitButton = form.querySelector('button[type="submit"]');
const submittedAt = document.getElementById("submittedAt");

function applyTheme(theme) {
  root.dataset.theme = theme;
  // The app preview intentionally uses the opposite theme from the website.
  phone.dataset.theme = theme === "dark" ? "light" : "dark";
  const next = theme === "dark" ? "light" : "dark";
  label.textContent = `Switch to ${next} mode`;
  icon.textContent = theme === "dark" ? "☀" : "☾";
  toggle.setAttribute("aria-label", `Switch to ${next} mode`);
  try { localStorage.setItem("lesshomeless-theme", theme); } catch (_) {}
}

let initialTheme = "light";
try {
  const saved = localStorage.getItem("lesshomeless-theme");
  if (saved === "light" || saved === "dark") initialTheme = saved;
} catch (_) {}
applyTheme(initialTheme);

toggle.addEventListener("click", () => {
  applyTheme(root.dataset.theme === "dark" ? "light" : "dark");
});

document.getElementById("year").textContent = new Date().getFullYear();
submittedAt.value = String(Date.now());

function setMessage(text, state = "") {
  message.textContent = text;
  message.dataset.state = state;
}

emailInput.addEventListener("input", () => {
  emailInput.setCustomValidity("");
  if (message.dataset.state) setMessage("No spam. Just a launch update.");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  emailInput.value = emailInput.value.trim();
  if (!emailInput.checkValidity()) {
    emailInput.reportValidity();
    setMessage("Please enter a valid email address.", "error");
    return;
  }

  submitButton.disabled = true;
  setMessage("Submitting…", "pending");

  try {
    const response = await fetch("/api/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: emailInput.value,
        website: document.getElementById("website").value,
        submittedAt: submittedAt.value,
      }),
    });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || "Signup failed");

    form.reset();
    setMessage("Thanks! You’re on the list for a launch update.", "success");
  } catch (error) {
    setMessage(
      error instanceof TypeError
        ? "We couldn’t reach the signup service. Please try again."
        : (error.message || "We couldn’t save your signup. Please try again."),
      "error",
    );
  } finally {
    submitButton.disabled = false;
    submittedAt.value = String(Date.now());
  }
});
