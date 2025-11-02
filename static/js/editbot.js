document.addEventListener("DOMContentLoaded", () => {
  /* Only run on /editbot/<id>/ */
  const pathParts = window.location.pathname.split("/").filter(Boolean);
  if (pathParts[0] !== "editbot" || isNaN(+pathParts[1])) return;

  const botId = pathParts[1];
  const botForm = document.getElementById("bot-form-edit");
  const botNameInput = document.getElementById("bot_name-edit");
  const instructionsInp = document.getElementById("instructions-edit");
  const botTokenInput = document.getElementById("bot_token-edit");
  const respDelayInput = document.getElementById("response_delay_seconds-edit");
  const isPausedToggle = document.getElementById("is_paused-edit");
  const instagramIdInput = document.getElementById("instagram_id-edit");
  const hiddenIdInput = document.getElementById("bot_id-edit");
  const deleteBtn = document.getElementById("delete-btn");

  /* Load bots from localStorage */
  const botsJSON = localStorage.getItem("mybots") || "[]";
  const bots = JSON.parse(botsJSON);
  const selected = bots.find((b) => String(b.bot_id) === botId);
  if (!selected) {
    alert("Bot not found.");
    return;
  }

  /* Prefill form */
  hiddenIdInput.value = selected.bot_id;
  botNameInput.value = selected.bot_name;
  instructionsInp.value = selected.bot_prompt;
  botTokenInput.value = selected.bot_token || "";
  respDelayInput.value = selected.response_delay_seconds ?? 0;
  isPausedToggle.checked = !!selected.is_paused;
  instagramIdInput.value = selected.instagram_id || "";
  /* Update bot */
  botForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const updatedBot = {
      bot_name: botNameInput.value.trim(),
      bot_prompt: instructionsInp.value.trim(),
      bot_token: botTokenInput.value.trim(),
      instagram_id: instagramIdInput.value.trim(),
      response_delay_seconds: Number(respDelayInput.value) || 0,
      is_paused: isPausedToggle.checked,
    };

    const jwt = localStorage.getItem("token");
    if (!jwt) {
      alert("User not authenticated.");
      return;
    }

    try {
      const res = await fetch(
        `https://www.extra-gpt.com//api/user/bots/update/${botId}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${jwt}`,
          },
          body: JSON.stringify(updatedBot),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to update bot.");
        return;
      }

      /* Sync localStorage */
      const idx = bots.findIndex((b) => String(b.bot_id) === botId);
      if (idx !== -1) {
        bots[idx] = { ...bots[idx], ...updatedBot };
      }
      localStorage.setItem("mybots", JSON.stringify(bots));

      alert(data.message || "Bot updated successfully.");
      // window.location.href = "/mybots/";
    } catch (err) {
      console.error(err);
      alert("Network error. Please try again.");
    }
  });

  /* Delete bot */
  deleteBtn.addEventListener("click", async () => {
    if (!confirm(`Delete “${selected.bot_name}” permanently?`)) return;

    const jwt = localStorage.getItem("token");
    if (!jwt) {
      alert("User not authenticated.");
      return;
    }

    try {
      const res = await fetch(
        `https://www.extra-gpt.com//api/user/bots/delete/${botId}/`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${jwt}` },
        },
      );
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to delete bot.");
        return;
      }

      localStorage.setItem(
        "mybots",
        JSON.stringify(bots.filter((b) => String(b.bot_id) !== botId)),
      );

      alert(data.message || "Bot deleted successfully.");
      window.location.href = "/mybots/";
    } catch (err) {
      console.error(err);
      alert("Network error. Please try again.");
    }
  });
});
