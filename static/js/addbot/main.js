
document.addEventListener("DOMContentLoaded", () => {

  if (!window.location.pathname.endsWith("/addbot/")) return;
  const form = document.getElementById("bot-form");
  const responseMessage = document.getElementById("response-message");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const botName = document.getElementById("bot_name").value.trim();
    const botToken = document.getElementById("bot_token").value.trim();
    const instructions = document.getElementById("instructions").value.trim();

    if (!botName || !botToken || !instructions) {
      showMessage("All fields are required.", "red");
      return;
    }

    const jwtToken = localStorage.getItem("token");
    if (!jwtToken) {
      showMessage("User not authenticated. Token missing.", "red");
      return;
    }

    try {
      const response = await fetch("https://extragpt.pythonanywhere.com/api/add-bot/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({
          bot_name: botName,
          bot_token: botToken,
          instructions: instructions,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        showMessage(data.detail || data.error || "Something went wrong.", "red");
      } else {
        showMessage(data.detail || "Bot added successfully!", "green");
        form.reset();
      }
    } catch (error) {
      console.error("Error:", error);
      showMessage("Network error. Please try again.", "red");
    }
  });

  function showMessage(message, color) {
    responseMessage.textContent = message;
    responseMessage.style.color = color;
  }
});

function navigate(sectionId) {
  document.querySelectorAll('.component').forEach(component => {
    component.classList.remove('active');
  });

  const targetSection = document.getElementById(sectionId);
  if (targetSection) {
    targetSection.classList.add('active');
  }
}
