document.addEventListener("DOMContentLoaded", () => {
  const botSelect = document.getElementById("botSelect");
  const chatList = document.getElementById("chatList");
  const chatMessages = document.getElementById("chatMessages");
  const userHeader = document.getElementById("userHeader");
  const sidebar = document.querySelector(".sidebar-chatlist");
  const toggleBtn = document.querySelector(".sidebar-toggle");

  let bots = [];
  let selectedBot = null;
  let activeChat = null;

  const token = localStorage.getItem("token");
  if (!token) {
    botSelect.innerHTML = "<option disabled selected>Login required</option>";
    chatList.innerHTML = "";
    chatMessages.innerHTML = "";
    if (userHeader) userHeader.innerHTML = "";
    return;
  }

  // Create mobile overlay
  const mobileOverlay = document.createElement("div");
  mobileOverlay.className = "mobile-overlay";
  document.body.appendChild(mobileOverlay);

  // Mobile sidebar toggle functionality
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

  // Event listeners for mobile sidebar
  if (toggleBtn) {
    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleSidebar();
    });
  }

  // Close sidebar when clicking overlay
  mobileOverlay.addEventListener("click", closeSidebar);

  // Close sidebar when clicking outside on mobile
  document.addEventListener("click", (e) => {
    if (window.innerWidth <= 768) {
      if (!sidebar.contains(e.target) && 
          !toggleBtn.contains(e.target) && 
          sidebar.classList.contains("visible")) {
        closeSidebar();
      }
    }
  });

  // Handle window resize
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768) {
      // Desktop view - ensure sidebar is visible and overlay is hidden
      sidebar.classList.remove("visible");
      mobileOverlay.classList.remove("active");
      document.body.style.overflow = "";
    }
  });

  // Prevent sidebar content clicks from closing sidebar
  sidebar.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  async function fetchBots() {
    try {
      const res = await fetch("https://extragpt.pythonanywhere.com/api/user/bots/chats/", {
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
      chatList.innerHTML = `<p style="color: #ef4444; padding: 12px; text-align: center;">Error: ${err.message}</p>`;
      chatMessages.innerHTML = "";
      if (userHeader) userHeader.innerHTML = "";
    }
  }

  function populateBotOptions(botArray) {
    botSelect.innerHTML = "";
    chatList.innerHTML = "";
    chatMessages.innerHTML = "";
    if (userHeader) userHeader.innerHTML = "";
    activeChat = null;

    if (!botArray.length) {
      botSelect.innerHTML = '<option disabled selected>No bots available</option>';
      chatList.innerHTML = '<p style="color: #a3a3a3; padding: 12px; text-align: center;">No bots found.</p>';
      return;
    }

    // Add default option
    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select a bot";
    defaultOption.disabled = true;
    defaultOption.selected = true;
    botSelect.appendChild(defaultOption);

    botArray.forEach(bot => {
      const option = document.createElement("option");
      option.value = bot.id ?? bot.bot_token ?? bot.bot_name;
      option.textContent = bot.bot_name;
      botSelect.appendChild(option);
    });

    // Don't auto-select first bot - let user choose
    if (botArray.length > 0) {
      chatList.innerHTML = '<p style="color: #a3a3a3; padding: 12px; text-align: center;">Select a bot to view chats</p>';
    }
  }

  function renderChatList(chats) {
    chatList.innerHTML = "";
    chatMessages.innerHTML = "<p>Select a chat to view messages</p>";
    if (userHeader) userHeader.innerHTML = "";
    activeChat = null;

    if (!chats || chats.length === 0) {
      chatList.innerHTML = '<p style="color: #a3a3a3; padding: 12px; text-align: center;">No chats found for this bot.</p>';
      return;
    }

    chats.forEach((chat, index) => {
      const item = document.createElement("div");
      item.className = "chat-item";
      const fullName = chat.first_name || "Unknown User";
      const username = chat.username ? `@${chat.username}` : "";
      
      // Create chat item content
      const nameDiv = document.createElement("div");
      nameDiv.className = "chat-title";
      nameDiv.textContent = fullName;
      
      if (username) {
        const usernameDiv = document.createElement("div");
        usernameDiv.className = "chat-snippet";
        usernameDiv.textContent = username;
        item.appendChild(nameDiv);
        item.appendChild(usernameDiv);
      } else {
        item.appendChild(nameDiv);
      }

      item.style.cursor = "pointer";
      
      item.addEventListener("click", () => {
        // Remove active class from all items
        document.querySelectorAll(".chat-item").forEach(chatItem => {
          chatItem.classList.remove("active");
        });
        
        // Add active class to clicked item
        item.classList.add("active");
        activeChat = chat;
        
        renderMessages(chat.messages || [], chat);
        
        // Close sidebar on mobile after selecting chat
        if (window.innerWidth <= 768) {
          closeSidebar();
        }
      });
      
      chatList.appendChild(item);
    });
  }

  function renderMessages(messages, chatInfo) {
    chatMessages.innerHTML = "";
    
    if (userHeader && chatInfo) {
      const fullName = chatInfo.first_name || "Unknown User";
      const username = chatInfo.username ? `@${chatInfo.username}` : "No username";

      const profilePic = document.createElement("div");
      profilePic.className = "profile-pic";
      profilePic.textContent = fullName.charAt(0).toUpperCase();

      userHeader.innerHTML = "";
      userHeader.appendChild(profilePic);

      const nameContainer = document.createElement("div");
      nameContainer.className = "user-name-text";
      
      const nameSpan = document.createElement("div");
      nameSpan.className = "header-fullname";
      nameSpan.textContent = fullName;
      
      const usernameSpan = document.createElement("div");
      usernameSpan.className = "header-username";
      usernameSpan.textContent = username;
      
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
      
      // Add slight delay for animation
      setTimeout(() => {
        chatMessages.appendChild(div);
      }, index * 50);
    });

    // Scroll to bottom after messages are loaded
    setTimeout(() => {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }, messages.length * 50 + 100);
  }

  botSelect.addEventListener("change", () => {
    const botId = botSelect.value;
    if (!botId) return;
    
    const bot = bots.find(b => (b.id ?? b.bot_token ?? b.bot_name) == botId);
    if (bot) {
      selectedBot = bot;
      renderChatList(bot.chats || []);
      chatMessages.innerHTML = "<p>Select a chat to view messages</p>";
      if (userHeader) userHeader.innerHTML = "";
    }
  });

  // Handle escape key to close sidebar on mobile
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && window.innerWidth <= 768) {
      closeSidebar();
    }
  });

  // Touch handling for better mobile experience
  let touchStartX = 0;
  let touchStartY = 0;

  document.addEventListener("touchstart", (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  });

  document.addEventListener("touchend", (e) => {
    if (window.innerWidth <= 768) {
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;
      const deltaX = touchEndX - touchStartX;
      const deltaY = touchEndY - touchStartY;

      // Swipe right to open sidebar (only if starting from left edge)
      if (deltaX > 50 && Math.abs(deltaY) < 100 && touchStartX < 50 && !sidebar.classList.contains("visible")) {
        toggleSidebar();
      }
      
      // Swipe left to close sidebar
      if (deltaX < -50 && Math.abs(deltaY) < 100 && sidebar.classList.contains("visible")) {
        closeSidebar();
      }
    }
  });

  // Initialize
  fetchBots();
});