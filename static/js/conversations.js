document.addEventListener("DOMContentLoaded", () => {
  const botSelect = document.getElementById("botSelect");
  const chatList = document.getElementById("chatList");
  const chatMessages = document.getElementById("chatMessages");

  let bots = [];
  let selectedBot = null;

  const token = localStorage.getItem("token");
  if (!token) {
    botSelect.innerHTML = "<option disabled selected>Login required</option>";
    chatList.innerHTML = "";
    chatMessages.innerHTML = "";
    return;
  }

  async function fetchBots() {
    try {
      const res = await fetch("http://127.0.0.1:8000/api/user/bots/chats/", {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) throw new Error("Failed to load bots");

      bots = await res.json();
      populateBotOptions(bots);
    } catch (err) {
      botSelect.innerHTML = `<option disabled>Error: ${err.message}</option>`;
      chatList.innerHTML = "";
      chatMessages.innerHTML = "";
    }
  }

  function populateBotOptions(botArray) {
    botSelect.innerHTML = "";
    chatList.innerHTML = "";
    chatMessages.innerHTML = "";

    if (!botArray.length) {
      botSelect.innerHTML = '<option disabled>No bots available</option>';
      chatList.innerHTML = '<p>No bots found.</p>';
      return;
    }

    botArray.forEach(bot => {
      const option = document.createElement("option");
      // Use bot.id if available, else fallback to bot_token or bot_name (must be unique)
      option.value = bot.id ?? bot.bot_token ?? bot.bot_name;
      option.textContent = bot.bot_name;
      botSelect.appendChild(option);
    });

    selectedBot = botArray[0];
    renderChatList(selectedBot.chats || []);
  }

  function renderChatList(chats) {
    chatList.innerHTML = "";
    chatMessages.innerHTML = "<p>Select a chat to view messages</p>";

    if (!chats || chats.length === 0) {
      chatList.innerHTML = "<p>No chats found.</p>";
      return;
    }

    chats.forEach(chat => {
      const item = document.createElement("div");
      item.className = "chat-item";
      item.textContent = `Chat ${chat.chat_id}`;
      item.style.cursor = "pointer";
      item.addEventListener("click", () => {
        renderMessages(chat.messages || []);
      });
      chatList.appendChild(item);
    });
  }

  function renderMessages(messages) {
    chatMessages.innerHTML = "";

    if (!messages.length) {
      chatMessages.innerHTML = "<p>No messages in this chat.</p>";
      return;
    }

    messages.forEach(msg => {
      const div = document.createElement("div");
      div.className = `message ${msg.sender === 'user' ? 'user' : 'bot'}`;
      div.textContent = msg.message_text;
      chatMessages.appendChild(div);
    });
  }

  botSelect.addEventListener("change", () => {
    const botId = botSelect.value;
    const bot = bots.find(b => (b.id ?? b.bot_token ?? b.bot_name) == botId);
    if (bot) {
      selectedBot = bot;
      renderChatList(bot.chats || []);
      chatMessages.innerHTML = "<p>Select a chat to view messages</p>";
    }
  });

  fetchBots();
});
