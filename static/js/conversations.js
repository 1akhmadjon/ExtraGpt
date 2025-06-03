document.addEventListener("DOMContentLoaded", () => {
  const botSelect = document.getElementById("botSelect");
  const chatList = document.getElementById("chatList");
  const chatMessages = document.getElementById("chatMessages");
  const userHeader = document.getElementById("userHeader");

  let bots = [];
  let selectedBot = null;

  const token = localStorage.getItem("token");
  if (!token) {
    botSelect.innerHTML = "<option disabled selected>Login required</option>";
    chatList.innerHTML = "";
    chatMessages.innerHTML = "";
    if (userHeader) userHeader.innerHTML = "";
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
      if (userHeader) userHeader.innerHTML = "";
    }
  }

  function populateBotOptions(botArray) {
    botSelect.innerHTML = "";
    chatList.innerHTML = "";
    chatMessages.innerHTML = "";
    if (userHeader) userHeader.innerHTML = "";

    if (!botArray.length) {
      botSelect.innerHTML = '<option disabled>No bots available</option>';
      chatList.innerHTML = '<p>No bots found.</p>';
      return;
    }

    botArray.forEach(bot => {
      const option = document.createElement("option");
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
    if (userHeader) userHeader.innerHTML = "";

    if (!chats || chats.length === 0) {
      chatList.innerHTML = "<p>No chats found.</p>";
      return;
    }

    chats.forEach(chat => {
      const item = document.createElement("div");
      item.className = "chat-item";
      // Show chat ID and user full name in chat list
      const fullName = chat.first_name || "Unknown";
      item.textContent = `${fullName}`;
      item.style.cursor = "pointer";
      item.addEventListener("click", () => {
        renderMessages(chat.messages || [], chat);
      });
      chatList.appendChild(item);
    });
  }

  function renderMessages(messages, chatInfo) {
    chatMessages.innerHTML = "";
    if (userHeader) {
      if (chatInfo) {
        const fullName = chatInfo.first_name || "Unknown";
        const username = chatInfo.username ? `@${chatInfo.username}` : "No username";

        // Create profile picture circle with first letter
        const profilePic = document.createElement("div");
        profilePic.className = "profile-pic";
        profilePic.textContent = fullName.charAt(0).toUpperCase();

        userHeader.innerHTML = ""; // Clear before adding
        userHeader.appendChild(profilePic);

        const nameSpan = document.createElement("span");
        nameSpan.textContent = ` ${fullName} (${username})`;
        nameSpan.className = "user-name-text";
        userHeader.appendChild(nameSpan);
      } else {
        userHeader.textContent = "";
      }
    }

    if (!messages.length) {
      chatMessages.innerHTML = "<p>No messages in this chat.</p>";
      return;
    }

    messages.forEach(msg => {
      const div = document.createElement("div");
      div.className = `message ${msg.sender === 'user' ? 'user' : 'ai'}`;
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
      if (userHeader) userHeader.innerHTML = "";
    }
  });

  fetchBots();
});
