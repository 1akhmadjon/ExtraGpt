document.addEventListener("DOMContentLoaded", () => {
  const botList = document.getElementById("botList");
  const searchInput = document.getElementById("botSearch");
  let bots = [];

  const token = localStorage.getItem("token");
  if (!token) {
    botList.innerHTML = `<p style="color:red;">User not authenticated. Please log in.</p>`;
    return;
  }

  async function fetchBots() {
    try {
      const response = await fetch("/api/my-bots/", {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        botList.innerHTML = `<p style="color:red;">Failed to load bots: ${response.statusText}</p>`;
        return;
      }

      bots = await response.json();
      renderBots(bots);
      localStorage.setItem("mybots", JSON.stringify(bots));

    } catch (error) {
      botList.innerHTML = `<p style="color:red;">Network error: ${error.message}</p>`;
    }
  }

  function renderBots(botArray) {
    const botCountElement = document.getElementById("botCount");

    // Update count in dashboard
    if (botCountElement) {
      botCountElement.textContent = botArray.length;
    }

    // Show message or list
    if (botArray.length === 0) {
      botList.innerHTML = `<p>You have no bots yet. Create one!</p>`;
      return;
    }

    botList.innerHTML = botArray.map(bot => `
      <div class="bot-card" data-id="${bot.bot_id}" style="cursor:pointer;">
        <h3>${escapeHtml(bot.bot_name)}</h3>
        <p><strong>Instructions:</strong> ${escapeHtml(bot.bot_prompt)}</p>
      </div>
    `).join('');

    // Add click handlers to each bot
    document.querySelectorAll('.bot-card').forEach(card => {
      card.addEventListener("click", () => {
        const id = card.getAttribute("data-id");
        window.location.href = `/editbot/${id}/`;
      });
    });
  }

  // Simple HTML escape to avoid XSS
  function escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  // Search filter
  searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase();
    const filtered = bots.filter(bot =>
      bot.bot_name.toLowerCase().includes(query) ||
      bot.bot_prompt.toLowerCase().includes(query)
    );
    renderBots(filtered);
  });

  fetchBots();
});
