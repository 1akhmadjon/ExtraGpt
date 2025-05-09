
const chatIconBtn = document.getElementById('chatIconBtn');
const chatWidget = document.getElementById('chatWidget');
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');

// Toggle the visibility of the chat widget
chatIconBtn.onclick = (e) => {
  e.stopPropagation(); // Prevent the event from propagating to the document click handler
  // Check the current display state of chatWidget and toggle it
  if (chatWidget.style.display === 'none' || chatWidget.style.display === '') {
    chatWidget.style.display = 'flex'; // Show chat widget
  } else {
    chatWidget.style.display = 'none'; // Hide chat widget
  }
};

// Hide chat widget when clicking outside
document.addEventListener('click', (e) => {
  if (!chatWidget.contains(e.target) && e.target !== chatIconBtn) {
    chatWidget.style.display = 'none'; // Hide if clicking outside
  }
});

// Prevent the chat widget from being hidden when clicking inside
chatWidget.addEventListener('click', (e) => {
  e.stopPropagation();
});

const appendMsg = (text, sender) => {
  const bubble = document.createElement('div');
  bubble.className = `chat-bubble ${sender}-msg`;

  const label = document.createElement('div');
  label.className = 'chat-label';
  label.textContent = sender === 'user' ? 'You' : 'AI';

  const content = document.createElement('div');
  content.textContent = text;

  bubble.appendChild(label);
  bubble.appendChild(content);
  chatMessages.appendChild(bubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;
};

const sendMessage = async () => {
  const text = chatInput.value.trim();
  if (!text) return;

  appendMsg(text, 'user');
  chatInput.value = '';
  sendBtn.disabled = true;

  try {
    const res = await fetch('/chat/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text }),
    });

    const data = await res.json();
    appendMsg(data.response || 'No response from AI.', 'bot');
  } catch (e) {
    appendMsg('⚠️ Could not reach AI server.', 'bot');
  }

  sendBtn.disabled = false;
};

sendBtn.onclick = sendMessage;
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage();
});
