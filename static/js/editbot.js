document.addEventListener("DOMContentLoaded", () => {
  // Only run this script on /editbot/<id>/ pages
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  if (pathParts[0] !== "editbot" || isNaN(parseInt(pathParts[1]))) {
    // Not on /editbot/<id>/ — exit early
    return;
  }
  const botId = pathParts[1];
  const botForm = document.getElementById("bot-form-edit");
  const botNameInput = document.getElementById("bot_name-edit");
  const instructionsInput = document.getElementById("instructions-edit");
  const botTokenInput = document.getElementById("bot_token-edit");
  const hiddenIdInput = document.getElementById("bot_id-edit");
  const deleteBtn = document.getElementById("delete-btn");
  
  const botsJSON = localStorage.getItem("mybots");
  let bots = [];
  if (botsJSON) {
    bots = JSON.parse(botsJSON);
  }
  const selectedBot = bots.find(bot => String(bot.bot_id) === botId);
  console.log("Selected bot:", selectedBot);
  if (!selectedBot) {
    alert("Bot not found.");
    return;
  }
  // Pre-fill the form
  hiddenIdInput.value = selectedBot.bot_id;
  botNameInput.value = selectedBot.bot_name;
  instructionsInput.value = selectedBot.bot_prompt;
  botTokenInput.value = selectedBot.bot_token || "";
  
  // Handle form submission (Update)
  botForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const updatedBot = {
      bot_name: botNameInput.value.trim(),
      bot_prompt: instructionsInput.value.trim(),
      bot_token: botTokenInput.value.trim(),
    };
    const jwtToken = localStorage.getItem("token");
    if (!jwtToken) {
      alert("User not authenticated. Token missing.");
      return;
    }
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/user/bots/update/${botId}/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${jwtToken}`,
        },
        body: JSON.stringify(updatedBot),
      });
      const data = await response.json();
      window.location.href = "/mybots/"; 
      if (!response.ok) {
        alert(data.error || "Failed to update bot.");
        return;
      }
      // Update localStorage
      const index = bots.findIndex(b => String(b.bot_id) === botId);
      if (index !== -1) {
        bots[index] = { ...bots[index], ...updatedBot };
        localStorage.setItem("mybots", JSON.stringify(bots));
      }
      alert(data.message || "Bot updated successfully.");
    } catch (error) {
      console.error("Error:", error);
      alert("Network error. Please try again.");
    }
  });

  // Handle delete button click
  deleteBtn.addEventListener("click", async () => {
    // Confirmation dialog
    const confirmDelete = confirm(`Are you sure you want to delete "${selectedBot.bot_name}"? This action cannot be undone.`);
    if (!confirmDelete) {
      return;
    }

    const jwtToken = localStorage.getItem("token");
    if (!jwtToken) {
      alert("User not authenticated. Token missing.");
      return;
    }

    try {
      const response = await fetch(`http://127.0.0.1:8000/api/user/bots/delete/${botId}/`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${jwtToken}`,
        },
      });

      const data = await response.json();
      
      if (!response.ok) {
        alert(data.error || "Failed to delete bot.");
        return;
      }

      // Remove from localStorage
      const updatedBots = bots.filter(b => String(b.bot_id) !== botId);
      localStorage.setItem("mybots", JSON.stringify(updatedBots));

      alert(data.message || "Bot deleted successfully.");
      
      // Redirect to main page or bot list
      window.location.href = "/mybots/"; // Adjust this URL to your main dashboard page
      
    } catch (error) {
      console.error("Error:", error);
      alert("Network error. Please try again.");
    }
  });
});
