document.addEventListener("DOMContentLoaded", () => {
  const botSelect = document.getElementById("botSelect");
  const chatList = document.getElementById("chatList");
  const chatMessages = document.getElementById("chatMessages");

  let bots = [];
  let selectedBot = null;

  const token = localStorage.getItem("token");
  if (!token) {
    botSelect.innerHTML = "<option disabled selected>Login required</option>";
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
    }
  }

  function populateBotOptions(botArray) {
    botSelect.innerHTML = "";
    botArray.forEach(bot => {
      const option = document.createElement("option");
      option.value = bot.id;
      option.textContent = bot.bot_name;
      botSelect.appendChild(option);
    });

    selectedBot = botArray[0];
    renderChatList(selectedBot.chats);
  }

  function renderChatList(chats) {
    chatList.innerHTML = "";

    if (!chats || !chats.length) {
      chatList.innerHTML = "<p>No chats found.</p>";
      return;
    }

    chats.forEach(chat => {
      const item = document.createElement("div");
      item.className = "chat-item";
      item.textContent = `Chat ${chat.chat_id}`;
      item.addEventListener("click", () => {
        renderMessages(chat.messages);
      });
      chatList.appendChild(item);
    });
  }

  function renderMessages(messages) {
    chatMessages.innerHTML = "";

    messages.forEach(msg => {
      const div = document.createElement("div");
      div.className = `message ${msg.sender === 'user' ? 'user' : 'bot'}`;
      div.textContent = msg.message_text;
      chatMessages.appendChild(div);
    });
  }

  botSelect.addEventListener("change", () => {
    const botId = botSelect.value;
    const bot = bots.find(b => b.id == botId);
    if (bot) {
      selectedBot = bot;
      renderChatList(bot.chats);
      chatMessages.innerHTML = "<p>Select a chat to view messages</p>";
    }
  });

  fetchBots();
});
