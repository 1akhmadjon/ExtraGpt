// <!-- Make sure this HTML includes elements with IDs used below: chatForm, chatInput, chatBox, modelSelect, aiInstructions, etc. -->
  class PlaygroundComponent {
    constructor() {
      this.initializeElements();          
      this.attachEventListeners();
      this.setupMobileHandlers();
    }

    initializeElements() {
      this.chatForm = document.getElementById('chatForm');
      this.chatInput = document.getElementById('chatInput');
      this.chatBox = document.getElementById('chatBox');
      this.modelSelect = document.getElementById('modelSelect');
      this.aiInstructions = document.getElementById('aiInstructions');

      this.settingsBtn = document.querySelector('.settings-btn');
      this.closeBtn = document.querySelector('.close-btn');
      this.instructionsOverlay = document.querySelector('.instructions-overlay');
      this.playgroundLeft = document.querySelector('.playground-left');

      this.createMobileInstructionsOverlay();
    }

    createMobileInstructionsOverlay() {
      if (this.instructionsOverlay) return;

      this.instructionsOverlay = document.createElement('div');
      this.instructionsOverlay.className = 'instructions-overlay';

      const instructionsPanel = document.createElement('div');
      instructionsPanel.className = 'instructions-panel-mobile';

      const leftPanelClone = this.playgroundLeft.cloneNode(true);
      leftPanelClone.style.display = 'flex';
      leftPanelClone.style.width = '100%';
      leftPanelClone.style.height = 'auto';
      leftPanelClone.style.animation = 'none';
      leftPanelClone.style.background = 'transparent';
      leftPanelClone.style.padding = '0';

      this.closeBtn = document.createElement('button');
      this.closeBtn.className = 'close-btn';
      this.closeBtn.innerHTML = '×';
      this.closeBtn.setAttribute('aria-label', 'Close instructions');

      instructionsPanel.appendChild(this.closeBtn);
      instructionsPanel.appendChild(leftPanelClone);
      this.instructionsOverlay.appendChild(instructionsPanel);
      document.body.appendChild(this.instructionsOverlay);

      this.mobileModelSelect = instructionsPanel.querySelector('#modelSelect');
      this.mobileAiInstructions = instructionsPanel.querySelector('#aiInstructions');

      this.syncInstructionsValues();
    }

    attachEventListeners() {
      if (this.chatForm) {
        this.chatForm.addEventListener('submit', (e) => this.handleChatSubmit(e));
      }

      if (this.chatInput) {
        this.chatInput.addEventListener('keypress', (e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this.handleChatSubmit(e);
          }
        });
      }

      if (this.settingsBtn) {
        this.settingsBtn.addEventListener('click', () => this.openInstructions());
      }

      if (this.closeBtn) {
        this.closeBtn.addEventListener('click', () => this.closeInstructions());
      }

      if (this.instructionsOverlay) {
        this.instructionsOverlay.addEventListener('click', (e) => {
          if (e.target === this.instructionsOverlay) {
            this.closeInstructions();
          }
        });
      }

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.instructionsOverlay?.classList.contains('active')) {
          this.closeInstructions();
        }
      });

      if (this.modelSelect && this.mobileModelSelect) {
        this.modelSelect.addEventListener('change', () => this.syncFromDesktop());
        this.mobileModelSelect.addEventListener('change', () => this.syncFromMobile());
      }

      if (this.aiInstructions && this.mobileAiInstructions) {
        this.aiInstructions.addEventListener('input', () => this.syncFromDesktop());
        this.mobileAiInstructions.addEventListener('input', () => this.syncFromMobile());
      }
    }

    setupMobileHandlers() {
      window.addEventListener('resize', () => this.handleResize());
      window.addEventListener('orientationchange', () => {
        setTimeout(() => this.handleResize(), 100);
      });
      this.handleResize();
    }

    handleResize() {
      const isMobile = window.innerWidth <= 768;
      if (!isMobile && this.instructionsOverlay?.classList.contains('active')) {
        this.closeInstructions();
      }
    }

    openInstructions() {
      if (this.instructionsOverlay) {
        this.syncInstructionsValues();
        this.instructionsOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        setTimeout(() => this.mobileModelSelect?.focus(), 300);
      }
    }

    closeInstructions() {
      if (this.instructionsOverlay) {
        this.syncInstructionsValues();
        this.instructionsOverlay.classList.remove('active');
        document.body.style.overflow = '';
        this.settingsBtn?.focus();
      }
    }

    syncInstructionsValues() {
      if (this.modelSelect && this.mobileModelSelect) {
        this.mobileModelSelect.value = this.modelSelect.value;
      }
      if (this.aiInstructions && this.mobileAiInstructions) {
        this.mobileAiInstructions.value = this.aiInstructions.value;
      }
    }

    syncFromDesktop() {
      if (this.modelSelect && this.mobileModelSelect) {
        this.mobileModelSelect.value = this.modelSelect.value;
      }
      if (this.aiInstructions && this.mobileAiInstructions) {
        this.mobileAiInstructions.value = this.aiInstructions.value;
      }
    }

    syncFromMobile() {
      if (this.mobileModelSelect && this.modelSelect) {
        this.modelSelect.value = this.mobileModelSelect.value;
      }
      if (this.mobileAiInstructions && this.aiInstructions) {
        this.aiInstructions.value = this.mobileAiInstructions.value;
      }
    }

    handleChatSubmit(e) {
      e.preventDefault();
      const message = this.chatInput.value.trim();
      const model = this.modelSelect?.value || '';
      const prompt = this.aiInstructions?.value.trim() || '';

      if (!message) return;

      this.addMessage(message, 'user');
      this.chatInput.value = '';
      this.sendAIRequest(message, model, prompt);
    }

    addMessage(content, sender) {
      const messageDiv = document.createElement('div');
      messageDiv.className = `chat-message ${sender}`;
      messageDiv.textContent = content;
      if (this.chatBox) {
        this.chatBox.appendChild(messageDiv);
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
      }
    }

    async sendAIRequest(message, model, prompt) {
      const csrfToken = this.getCSRFToken();

      try {
        const response = await fetch('http://127.0.0.1:8000/api/ai-chat/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfToken,
          },
          credentials: 'include',
          body: JSON.stringify({ message, model, prompt }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          this.addMessage(`❌ ${errorData.error || 'Server error.'}`, 'ai');
          return;
        }

        const data = await response.json();
        this.addMessage(data.reply || 'AI: Javob yo‘q', 'ai');
      } catch (error) {
        this.addMessage('⚠️ Network error. Try again.', 'ai');
      }
    }

    getCSRFToken() {
      const name = 'csrftoken';
      const cookies = document.cookie.split(';');
      for (let cookie of cookies) {
        cookie = cookie.trim();
        if (cookie.startsWith(name + '=')) {
          return decodeURIComponent(cookie.substring(name.length + 1));
        }
      }
      return '';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    new PlaygroundComponent();
  });
