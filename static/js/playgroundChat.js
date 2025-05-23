
  document.addEventListener("DOMContentLoaded", function () {
    const chatBtn = document.getElementById("chat-toggle");
    const chatBox = document.getElementById("ai-chatbox");
    const overlay = document.getElementById("ai-chatbox-overlay");
    const closeBtn = document.getElementById("close-chat");
    const input = document.getElementById("chat-input");
    const sendBtn = document.getElementById("send-btn");
    const messagesContainer = document.getElementById("chat-messages");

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

    // SEND MESSAGE FUNCTION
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

      // Simulated bot reply
      setTimeout(() => {
        const botMessage = document.createElement("div");
        botMessage.className = "message bot";
        botMessage.textContent = "AI: Got your message!";
        messagesContainer.appendChild(botMessage);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
      }, 700);
    }

    sendBtn.addEventListener("click", sendMessage);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        sendMessage();
      }
    });
  });
