class PlaygroundComponent {
  constructor() {
    this.initializeElements();
    this.attachEventListeners();
    this.setupMobileHandlers();
    this.fetchAndPopulateJobs();
  }

  initializeElements() {
    this.chatForm = document.getElementById('chatForm');
    this.chatInput = document.getElementById('chatInput');
    this.chatBox = document.getElementById('chatBox');
    this.jobSelect = document.getElementById('jobSelect');
    this.aiInstructions = document.getElementById('aiInstructions');

    this.settingsBtn = document.querySelector('.settings-btn');
    this.closeBtn = document.querySelector('.close-btn');
    this.instructionsOverlay = document.querySelector('.instructions-overlay');
    this.playgroundLeft = document.querySelector('.playground-left');

    this.createMobileInstructionsOverlay();
  }

  async fetchAndPopulateJobs() {
    try {
      const res = await fetch('https://extragpt.pythonanywhere.com/api/jobs/');
      if (!res.ok) throw new Error('Failed to fetch jobs');
      const data = await res.json();

      data.forEach(job => {
        const option = document.createElement('option');
        option.value = job.instruction;
        option.textContent = job.title;
        this.jobSelect.appendChild(option);
      });

      this.jobSelect.addEventListener('change', () => {
        const inst = this.jobSelect.value;
        this.aiInstructions.value = inst;
        if (this.mobileAiInstructions) {
          this.mobileAiInstructions.value = inst;
        }
      });
    } catch (err) {
      console.error('Job list error', err);
    }
  }

  createMobileInstructionsOverlay() {
    if (this.instructionsOverlay) return;

    this.instructionsOverlay = document.createElement('div');
    this.instructionsOverlay.className = 'instructions-overlay';

    const panel = document.createElement('div');
    panel.className = 'instructions-panel-mobile';

    const clone = this.playgroundLeft.cloneNode(true);
    Object.assign(clone.style, {
      display: 'flex', width: '100%', height: 'auto',
      animation: 'none', background: 'transparent', padding: '0'
    });

    this.closeBtn = document.createElement('button');
    this.closeBtn.className = 'close-btn';
    this.closeBtn.setAttribute('aria-label', 'Close instructions');
    this.closeBtn.textContent = '×';

    panel.append(this.closeBtn, clone);
    this.instructionsOverlay.appendChild(panel);
    document.body.appendChild(this.instructionsOverlay);

    this.mobileJobSelect = clone.querySelector('#jobSelect');
    this.mobileAiInstructions = clone.querySelector('#aiInstructions');
  }

  attachEventListeners() {
    this.chatForm?.addEventListener('submit', e => this.handleChatSubmit(e));
    this.chatInput?.addEventListener('keypress', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.handleChatSubmit(e);
      }
    });
    this.settingsBtn?.addEventListener('click', () => this.openInstructions());
    this.closeBtn?.addEventListener('click', () => this.closeInstructions());
    this.instructionsOverlay?.addEventListener('click', e => {
      if (e.target === this.instructionsOverlay) this.closeInstructions();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && this.instructionsOverlay.classList.contains('active')) {
        this.closeInstructions();
      }
    });
  }

  setupMobileHandlers() {
    window.addEventListener('resize', () => this.handleResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.handleResize(), 100));
    this.handleResize();
  }

  handleResize() {
    const isMobile = window.innerWidth <= 768;
    if (!isMobile && this.instructionsOverlay.classList.contains('active')) {
      this.closeInstructions();
    }
  }

  openInstructions() {
    this.instructionsOverlay.classList.add('active');
    this.syncMobileValues();
    document.body.style.overflow = 'hidden';
  }

  closeInstructions() {
    this.instructionsOverlay.classList.remove('active');
    this.syncMobileValues();
    document.body.style.overflow = '';
  }

  syncMobileValues() {
    if (this.mobileJobSelect) this.mobileJobSelect.value = this.jobSelect.value;
    if (this.mobileAiInstructions) this.mobileAiInstructions.value = this.aiInstructions.value;
    this.mobileJobSelect?.addEventListener('change', () => {
      this.jobSelect.value = this.mobileJobSelect.value;
      this.aiInstructions.value = this.mobileAiInstructions.value;
    });
    this.mobileAiInstructions?.addEventListener('input', () => {
      this.aiInstructions.value = this.mobileAiInstructions.value;
    });
  }

  handleChatSubmit(e) {
    e.preventDefault();
    const message = this.chatInput.value.trim();
    const prompt = this.aiInstructions.value.trim();
    if (!message) return;
    this.addMessage(message, 'user');
    this.chatInput.value = '';
    this.sendAIRequest(message, prompt);
  }

  addMessage(text, sender) {
    const div = document.createElement('div');
    div.className = `chat-message ${sender}`;
    div.textContent = text;
    this.chatBox.appendChild(div);
    this.chatBox.scrollTop = this.chatBox.scrollHeight;
  }

  async sendAIRequest(message, prompt) {
    try {
      const response = await fetch('https://extragpt.pythonanywhere.com/api/ai-test/', {
        method: 'POST',
        headers: {'Content-Type': 'application/json','X-CSRFToken': this.getCSRFToken()},
        credentials: 'include',
        body: JSON.stringify({ message, prompt }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Server error');
      this.addMessage(data.reply, 'ai');
    } catch (err) {
      this.addMessage('⚠️ ' + err.message, 'ai');
    }
  }

  getCSRFToken() {
    return document.cookie
      .split('; ')
      .find(row => row.startsWith('csrftoken='))
      ?.split('=')[1] || '';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new PlaygroundComponent();
});
