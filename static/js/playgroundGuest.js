
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const chatBox = document.getElementById('chatBox');
const left = document.querySelector('.playground-left');
const right = document.querySelector('.playground-right');
const divider = document.getElementById('divider');

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const message = chatInput.value.trim();
  if (!message) return;

  addMessage(message, 'user');
  chatInput.value = '';

  try {
    const response = await fetch('/api/chat/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      addMessage(`Error: ${errorData.error || response.statusText}`, 'bot');
      return;
    }

    const data = await response.json();
    addMessage(data.reply, 'bot');
  } catch (err) {
    addMessage('Network error. Try again.', 'bot');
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
