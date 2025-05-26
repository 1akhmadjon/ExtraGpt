document.addEventListener("DOMContentLoaded", function () {
  const chatBtn = document.getElementById("chat-toggle");
  const chatBox = document.getElementById("ai-chatbox");
  const overlay = document.getElementById("ai-chatbox-overlay");
  const closeBtn = document.getElementById("close-chat");
  const input = document.getElementById("chat-input");
  const sendBtn = document.getElementById("send-btn");
  const messagesContainer = document.getElementById("chat-messages");

  // CSRF Token function - FIXED
  function getCSRFToken() {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'csrftoken') {
        return decodeURIComponent(value);
      }
    }
    
    // Alternative: Get from meta tag if cookie doesn't exist
    const csrfMeta = document.querySelector('meta[name="csrf-token"]');
    if (csrfMeta) {
      return csrfMeta.getAttribute('content');
    }
    
    // Alternative: Get from hidden input if exists
    const csrfInput = document.querySelector('input[name="csrfmiddlewaretoken"]');
    if (csrfInput) {
      return csrfInput.value;
    }
    
    console.error('CSRF token not found');
    return null;
  }

  // OPEN CHAT
  chatBtn.addEventListener("click", () => {
    chatBox.classList.add("show");
    overlay.style.display = "block";
    overlay.style.opacity = "1";
  });

  // CLOSE CHAT
  const closeChat = () => {
    chatBox.classList.remove("show");
    overlay.style.opacity = "0";
    setTimeout(() => {
      overlay.style.display = "none";
    }, 400);
  };
  
  closeBtn.addEventListener("click", closeChat);
  overlay.addEventListener("click", closeChat);

  // SEND MESSAGE FUNCTION - FIXED
  function sendMessage() {
    const message = input.value.trim();
    if (message === "") return;

    // User message
    const userMessage = document.createElement("div");
    userMessage.className = "message user";
    userMessage.textContent = message;
    messagesContainer.appendChild(userMessage);
    input.value = "";
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    // Get CSRF token - FIXED (removed 'this.' and moved outside)
    const csrfToken = getCSRFToken();
    
    // Debug logging
    console.log('CSRF Token:', csrfToken);

    // Real API call to backend - FIXED URL
    fetch("http://127.0.0.1:8000/api/ai-chat/", {  // Added missing colon
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(csrfToken && { "X-CSRFToken": csrfToken }), // Only add if token exists
      },
      body: JSON.stringify({ message: message }),
    })
    .then((res) => {
      console.log('Response status:', res.status);
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      return res.json();
    })
    .then((data) => {
      const botMessage = document.createElement("div");
      botMessage.className = "message bot";
      botMessage.textContent = data.reply || "No response from AI.";
      messagesContainer.appendChild(botMessage);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    })
    .catch((err) => {
      console.error('Fetch error:', err);
      const errorMessage = document.createElement("div");
      errorMessage.className = "message bot";
      errorMessage.textContent = "Error contacting AI: " + err.message;
      messagesContainer.appendChild(errorMessage);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    });
  }

  sendBtn.addEventListener("click", sendMessage);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  });
});
