// static/js/conversations.js
document.addEventListener("DOMContentLoaded", () => {
  // DOM elementlar (har doim tekshiriladi)
  const botSelect = document.getElementById("botSelect");
  const chatList = document.getElementById("chatList");
  const chatMessages = document.getElementById("chatMessages");
  const userHeader = document.getElementById("userHeader");
  const sidebar = document.querySelector(".sidebar-chatlist");
  const toggleBtn = document.querySelector(".sidebar-toggle");

  // Helper: show inline error inside sidebar
  function showSidebarError(message) {
    if (!chatList) return;
    chatList.innerHTML = `<div style="color:#ef4444; padding:12px; text-align:center;">Error: ${message}</div>`;
  }

  // Helper: show global debug in chatMessages
  function showChatError(message) {
    if (!chatMessages) return;
    chatMessages.innerHTML = `<div style="color:#ef4444; padding:12px; text-align:center;">${message}</div>`;
  }

  // Guard: required DOM elements
  if (!botSelect || !chatList || !chatMessages) {
    console.warn("conversations.js: required DOM elements missing. botSelect/chatList/chatMessages must exist.");
    // Try to surface error to page (best effort)
    if (chatList) showSidebarError("UI elements missing. Check template.");
    if (chatMessages) showChatError("UI elements missing. Check template.");
    return;
  }

  // Token
  const token = localStorage.getItem("token");
  if (!token) {
    botSelect.innerHTML = "<option disabled selected>Login required</option>";
    showSidebarError("Login required (no token).");
    showChatError("Please login to view chats.");
    if (userHeader) userHeader.innerHTML = "";
    return;
  }

  // Mobile overlay & sidebar toggle (kept from your original for UX)
  const mobileOverlay = document.createElement("div");
  mobileOverlay.className = "mobile-overlay";
  document.body.appendChild(mobileOverlay);

  function toggleSidebar() {
    if (window.innerWidth <= 768) {
      const isVisible = sidebar.classList.contains("visible");
      if (isVisible) {
        sidebar.classList.remove("visible");
        mobileOverlay.classList.remove("active");
        document.body.style.overflow = "";
      } else {
        sidebar.classList.add("visible");
        mobileOverlay.classList.add("active");
        document.body.style.overflow = "hidden";
      }
    }
  }
  function closeSidebar() {
    if (window.innerWidth <= 768) {
      sidebar.classList.remove("visible");
      mobileOverlay.classList.remove("active");
      document.body.style.overflow = "";
    }
  }
  if (toggleBtn) toggleBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleSidebar(); });
  mobileOverlay.addEventListener("click", closeSidebar);
  document.addEventListener("click", (e) => {
    if (window.innerWidth <= 768) {
      if (!sidebar.contains(e.target) && (!toggleBtn || !toggleBtn.contains(e.target)) && sidebar.classList.contains("visible")) {
        closeSidebar();
      }
    }
  });
  sidebar.addEventListener("click", (e) => e.stopPropagation());
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768) {
      sidebar.classList.remove("visible");
      mobileOverlay.classList.remove("active");
      document.body.style.overflow = "";
    }
  });

  // API URL: try same-origin first; change if you need remote ngrok
  const API_URL = `${window.location.origin}/api/user/bots/chats/`;
  // If you need to use external ngrok, uncomment and set below:
  // const API_URL = "https://www.extra-gpt.com//api/user/bots/chats/";

  async function fetchBots() {
    try {
      const res = await fetch(API_URL, {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json"
        }
      });

      // If not ok -> try to read text to show helpful message
      if (!res.ok) {
        const ct = res.headers.get("content-type") || "";
        const body = await res.text().catch(() => "");
        console.error("Fetch bots failed", { status: res.status, contentType: ct, bodyPreview: body.slice(0, 1000) });
        if (ct.includes("application/json")) {
          // try parse json error
          let errJson = {};
          try { errJson = JSON.parse(body); } catch(e){}
          showSidebarError(errJson.detail || `Server error ${res.status}`);
          showChatError("Failed to load chats: server error.");
        } else {
          // HTML / login page likely returned
          showSidebarError(`Server returned HTML or login page (status ${res.status}). Check token/auth.`);
          showChatError("Server returned HTML (likely login). Please login.");
        }
        return;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        const text = await res.text().catch(() => "");
        console.error("Expected JSON but got:", contentType, text.slice(0,500));
        showSidebarError("Invalid response type from server (expected JSON).");
        showChatError("Invalid response type from server (expected JSON).");
        return;
      }

      const data = await res.json();

      // Basic validation
      if (!Array.isArray(data)) {
        console.warn("Bots API did not return array. Data:", data);
        // maybe the API returns object { bots: [...] } — try common shapes
        if (data.bots && Array.isArray(data.bots)) {
          populateBotOptions(data.bots);
        } else {
          showSidebarError("Unexpected response shape from server.");
          showChatError("Unexpected response shape from server.");
        }
        return;
      }

      // fill UI
      populateBotOptions(data);

    } catch (err) {
      console.error("Network or parse error fetching bots:", err);
      showSidebarError(err.message || "Network error");
      showChatError("Network error while loading chats.");
    }
  }

  function populateBotOptions(botArray) {
    botSelect.innerHTML = "";
    chatList.innerHTML = "";
    chatMessages.innerHTML = "";
    if (userHeader) userHeader.innerHTML = "";
    let activeChat = null;

    if (!botArray.length) {
      botSelect.innerHTML = '<option disabled selected>No bots available</option>';
      chatList.innerHTML = '<p style="color:#9aa0a6; padding: 12px; text-align: center;">No bots found.</p>';
      return;
    }

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select a bot";
    defaultOption.disabled = true;
    defaultOption.selected = true;
    botSelect.appendChild(defaultOption);

    botArray.forEach(bot => {
      const option = document.createElement("option");
      // prefer bot_name; if you have id include it in object
      option.value = bot.bot_name ?? bot.bot_token ?? JSON.stringify(bot);
      option.textContent = bot.bot_name ?? "Unnamed bot";
      // store full bot data on option for convenience
      option._botData = bot;
      botSelect.appendChild(option);
    });

    chatList.innerHTML = '<p style="color:#9aa0a6; padding: 12px; text-align: center;">Select a bot to view chats</p>';
  }

  function renderChatList(chats) {
    chatList.innerHTML = "";
    chatMessages.innerHTML = "<p>Select a chat to view messages</p>";
    if (userHeader) userHeader.innerHTML = "";
    let activeChat = null;

    if (!chats || chats.length === 0) {
      chatList.innerHTML = '<p style="color:#9aa0a6; padding: 12px; text-align: center;">No chats found for this bot.</p>';
      return;
    }

    chats.forEach((chat) => {
      const item = document.createElement("div");
      item.className = "chat-item";
      const displayName = chat.first_name || chat.username || chat.chat_id || "Unknown User";
      const username = chat.username ? `@${chat.username}` : "";

      const nameDiv = document.createElement("div");
      nameDiv.className = "chat-title";
      nameDiv.textContent = displayName;

      item.appendChild(nameDiv);
      if (username) {
        const usernameDiv = document.createElement("div");
        usernameDiv.className = "chat-snippet";
        usernameDiv.textContent = username;
        item.appendChild(usernameDiv);
      }

      item.style.cursor = "pointer";
      item.addEventListener("click", () => {
        document.querySelectorAll(".chat-item").forEach(chatItem => chatItem.classList.remove("active"));
        item.classList.add("active");
        activeChat = chat;
        renderMessages(chat.messages || [], chat);
        if (window.innerWidth <= 768) closeSidebar();
      });

      chatList.appendChild(item);
    });
  }

  function renderMessages(messages, chatInfo) {
    chatMessages.innerHTML = "";
    if (userHeader && chatInfo) {
      const displayName = chatInfo.first_name || chatInfo.username || chatInfo.chat_id;
      const username = chatInfo.username ? `@${chatInfo.username}` : "";
      const profilePic = document.createElement("div");
      profilePic.className = "profile-pic";
      profilePic.textContent = (displayName && displayName[0]) ? displayName[0].toUpperCase() : "?";

      userHeader.innerHTML = "";
      userHeader.appendChild(profilePic);

      const nameContainer = document.createElement("div");
      nameContainer.className = "user-name-text";

      const nameSpan = document.createElement("div");
      nameSpan.className = "header-fullname";
      nameSpan.textContent = displayName;

      const usernameSpan = document.createElement("div");
      usernameSpan.className = "header-username";
      usernameSpan.textContent = username || "Chat";

      nameContainer.appendChild(nameSpan);
      nameContainer.appendChild(usernameSpan);
      userHeader.appendChild(nameContainer);
    }

    if (!messages.length) {
      chatMessages.innerHTML = "<p>No messages in this chat.</p>";
      return;
    }

    messages.forEach((msg, index) => {
      const div = document.createElement("div");
      div.className = `message ${msg.sender === 'user' ? 'user' : 'ai'}`;
      div.textContent = msg.message_text || msg.text || "Message content unavailable";
      setTimeout(() => chatMessages.appendChild(div), index * 30);
    });

    setTimeout(() => chatMessages.scrollTop = chatMessages.scrollHeight, messages.length * 30 + 100);
  }

  // When user picks bot from select, find its data (option._botData) and render chats
  botSelect.addEventListener("change", (e) => {
    const sel = botSelect.selectedOptions[0];
    if (!sel) return;
    const bot = sel._botData || null;
    if (!bot) {
      showSidebarError("Selected bot data unavailable.");
      return;
    }
    // Expect bot.chats array as in your backend
    renderChatList(bot.chats || []);
  });

  // initial fetch
  fetchBots();
});
