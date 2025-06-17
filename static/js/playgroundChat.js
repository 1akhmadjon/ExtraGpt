
document.addEventListener("DOMContentLoaded", function () {
  const chatBtn = document.getElementById("chat-toggle");
  const chatBox = document.getElementById("ai-chatbox");
  const overlay = document.getElementById("ai-chatbox-overlay");
  const closeBtn = document.getElementById("close-chat");
  const input = document.getElementById("chat-input");
  const sendBtn = document.getElementById("send-btn");
  const messagesContainer = document.getElementById("chat-messages");

  // CSRF Token helper
  function getCSRFToken() {
    const cookies = document.cookie.split(";");
    for (let cookie of cookies) {
      const [name, value] = cookie.trim().split("=");
      if (name === "csrftoken") {
        return decodeURIComponent(value);
      }
    }

    const meta = document.querySelector('meta[name="csrf-token"]');
    if (meta) return meta.getAttribute("content");

    const input = document.querySelector('input[name="csrfmiddlewaretoken"]');
    if (input) return input.value;

    console.error("CSRF token not found");
    return null;
  }

  // Open chatbox
  chatBtn?.addEventListener("click", () => {
    chatBox?.classList.add("show");
    if (overlay) {
      overlay.style.display = "block";
      overlay.style.opacity = "1";
    }
  });

  // Close chatbox
  function closeChat() {
    chatBox?.classList.remove("show");
    if (overlay) {
      overlay.style.opacity = "0";
      setTimeout(() => {
        overlay.style.display = "none";
      }, 400);
    }
  }

  closeBtn?.addEventListener("click", closeChat);
  overlay?.addEventListener("click", closeChat);

  // Send message to AI
  function sendMessage() {
    const message = input?.value.trim();
    if (!message) return;

    const prompt =
      document.getElementById("instructions")?.value ||
      document.getElementById("instructions-edit")?.value ||
      "";

    const userMessage = document.createElement("div");
    userMessage.className = "message user";
    userMessage.textContent = message;
    messagesContainer?.appendChild(userMessage);
    input.value = "";
    messagesContainer.scrollTop = messagesContainer.scrollHeight;

    const csrfToken = getCSRFToken();

    fetch("https://extragpt.pythonanywhere.com/api/ai-test/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(csrfToken && { "X-CSRFToken": csrfToken }),
      },
      body: JSON.stringify({
        model: "gpt-4",
        prompt: prompt,
        message: message,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const botMessage = document.createElement("div");
        botMessage.className = "message bot";
        botMessage.textContent = data.reply || "No response from AI.";
        messagesContainer?.appendChild(botMessage);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
      })
      .catch((err) => {
        console.error("Fetch error:", err);
        const errorMessage = document.createElement("div");
        errorMessage.className = "message bot";
        errorMessage.textContent = "Error contacting AI: " + err.message;
        messagesContainer?.appendChild(errorMessage);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
      });
  }

  sendBtn?.addEventListener("click", sendMessage);
  input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendMessage();
    }
  });
});

