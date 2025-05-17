document.addEventListener("DOMContentLoaded", function () {
    const chatForm = document.getElementById("chatForm");
    const chatInput = document.getElementById("chatInput");
    const chatBox = document.getElementById("chatBox");

    chatForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const userMessage = chatInput.value.trim();
      if (!userMessage) return;

      // User message
      const userDiv = document.createElement("div");
      userDiv.classList.add("chat-message", "user");
      userDiv.textContent = userMessage;
      chatBox.appendChild(userDiv);
      chatBox.scrollTop = chatBox.scrollHeight;
      chatInput.value = "";

      // Typing indicator
      const typingDiv = document.createElement("div");
      typingDiv.classList.add("chat-message", "bot");
      typingDiv.innerHTML = `<span class="typing"></span>`;
      chatBox.appendChild(typingDiv);
      chatBox.scrollTop = chatBox.scrollHeight;

      // Simulate bot response
      setTimeout(() => {
        typingDiv.remove();

        const botDiv = document.createElement("div");
        botDiv.classList.add("chat-message", "bot");
        botDiv.textContent = generateBotResponse(userMessage);
        chatBox.appendChild(botDiv);
        chatBox.scrollTop = chatBox.scrollHeight;
      }, 1000); // Feel free to adjust delay
    });

    function generateBotResponse(message) {
      return `🤖 I'm just a preview bot. You said: "${message}"`;
    }
  });
