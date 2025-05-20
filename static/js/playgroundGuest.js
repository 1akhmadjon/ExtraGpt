  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const chatBox = document.getElementById('chatBox');
  const modelSelect = document.getElementById('modelSelect');
  const aiInstructions = document.getElementById('aiInstructions');

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const message = chatInput.value.trim();
    const model = modelSelect.value;
    const prompt = aiInstructions.value.trim();

    if (!message) return;

    addMessage(message, 'user');
    chatInput.value = '';

    try {
      const response = await fetch('https://d768-213-206-61-228.ngrok-free.app/ai-chat/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          model,
          prompt,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        addMessage(`❌ ${errorData.error || 'Server error.'}`, 'bot');
        return;
      }

      const data = await response.json();
      addMessage(data.reply, 'bot');
    } catch (error) {
      addMessage('⚠️ Network error. Try again.', 'bot');
    }

    chatBox.scrollTop = chatBox.scrollHeight;
  });

  function addMessage(text, sender) {
    const msg = document.createElement('div');
    msg.classList.add('chat-message', sender);
    msg.textContent = text;
    chatBox.appendChild(msg);
    chatBox.scrollTop = chatBox.scrollHeight;
  }
