// Mobile Responsive Playground Component JavaScript
class PlaygroundComponent {
  constructor() {
    this.initializeElements();
    this.attachEventListeners();
    this.setupMobileHandlers();
  }

  initializeElements() {
    // Main elements
    this.chatForm = document.getElementById('chatForm');
    this.chatInput = document.getElementById('chatInput');
    this.chatBox = document.getElementById('chatBox');
    this.modelSelect = document.getElementById('modelSelect');
    this.aiInstructions = document.getElementById('aiInstructions');
    
    // Mobile-specific elements
    this.settingsBtn = document.querySelector('.settings-btn');
    this.closeBtn = document.querySelector('.close-btn');
    this.instructionsOverlay = document.querySelector('.instructions-overlay');
    this.playgroundLeft = document.querySelector('.playground-left');
    
    // Create mobile instructions overlay if it doesn't exist
    this.createMobileInstructionsOverlay();
  }

  createMobileInstructionsOverlay() {
    // Check if overlay already exists
    if (this.instructionsOverlay) return;
    
    // Create overlay structure
    this.instructionsOverlay = document.createElement('div');
    this.instructionsOverlay.className = 'instructions-overlay';
    
    const instructionsPanel = document.createElement('div');
    instructionsPanel.className = 'instructions-panel-mobile';
    
    // Clone the instructions content for mobile
    const leftPanelClone = this.playgroundLeft.cloneNode(true);
    leftPanelClone.style.display = 'flex';
    leftPanelClone.style.width = '100%';
    leftPanelClone.style.height = 'auto';
    leftPanelClone.style.animation = 'none';
    leftPanelClone.style.background = 'transparent';
    leftPanelClone.style.padding = '0';
    
    // Create close button
    this.closeBtn = document.createElement('button');
    this.closeBtn.className = 'close-btn';
    this.closeBtn.innerHTML = '×';
    this.closeBtn.setAttribute('aria-label', 'Close instructions');
    
    // Assemble overlay
    instructionsPanel.appendChild(this.closeBtn);
    instructionsPanel.appendChild(leftPanelClone);
    this.instructionsOverlay.appendChild(instructionsPanel);
    
    // Add to document
    document.body.appendChild(this.instructionsOverlay);
    
    // Update references to cloned elements
    this.mobileModelSelect = instructionsPanel.querySelector('#modelSelect');
    this.mobileAiInstructions = instructionsPanel.querySelector('#aiInstructions');
    
    // Sync values between desktop and mobile versions
    this.syncInstructionsValues();
  }

  attachEventListeners() {
    // Chat form submission
    if (this.chatForm) {
      this.chatForm.addEventListener('submit', (e) => this.handleChatSubmit(e));
    }

    // Enter key in chat input
    if (this.chatInput) {
      this.chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.handleChatSubmit(e);
        }
      });
    }

    // Settings button (mobile)
    if (this.settingsBtn) {
      this.settingsBtn.addEventListener('click', () => this.openInstructions());
    }

    // Close button (mobile)
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.closeInstructions());
    }

    // Overlay click to close
    if (this.instructionsOverlay) {
      this.instructionsOverlay.addEventListener('click', (e) => {
        if (e.target === this.instructionsOverlay) {
          this.closeInstructions();
        }
      });
    }

    // Escape key to close instructions
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.instructionsOverlay && this.instructionsOverlay.classList.contains('active')) {
        this.closeInstructions();
      }
    });

    // Sync model select and AI instructions between desktop and mobile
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
    // Handle window resize
    window.addEventListener('resize', () => this.handleResize());
    
    // Handle orientation change
    window.addEventListener('orientationchange', () => {
      setTimeout(() => this.handleResize(), 100);
    });
    
    // Initial check
    this.handleResize();
  }

  handleResize() {
    const isMobile = window.innerWidth <= 768;
    
    if (!isMobile && this.instructionsOverlay && this.instructionsOverlay.classList.contains('active')) {
      this.closeInstructions();
    }
  }

  openInstructions() {
    if (this.instructionsOverlay) {
      // Sync values before opening
      this.syncInstructionsValues();
      
      // Show overlay
      this.instructionsOverlay.classList.add('active');
      
      // Prevent body scroll
      document.body.style.overflow = 'hidden';
      
      // Focus on first input for accessibility
      setTimeout(() => {
        if (this.mobileModelSelect) {
          this.mobileModelSelect.focus();
        }
      }, 300);
    }
  }

  closeInstructions() {
    if (this.instructionsOverlay) {
      // Sync values before closing
      this.syncInstructionsValues();
      
      // Hide overlay
      this.instructionsOverlay.classList.remove('active');
      
      // Restore body scroll
      document.body.style.overflow = '';
      
      // Return focus to settings button
      if (this.settingsBtn) {
        this.settingsBtn.focus();
      }
    }
  }

  syncInstructionsValues() {
    // Sync from desktop to mobile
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
    if (!message) return;
    
    // Add user message
    this.addMessage(message, 'user');
    
    // Clear input
    this.chatInput.value = '';
    
    // Simulate AI response (replace with actual API call)
    setTimeout(() => {
      this.simulateAIResponse(message);
    }, 1000);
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

  simulateAIResponse(userMessage) {
    // Get current model and instructions
    const model = this.modelSelect ? this.modelSelect.value : 'gpt-4';
    const instructions = this.aiInstructions ? this.aiInstructions.value : '';
    
    // Simple response simulation
    let response = `I'm a ${model} assistant. `;
    
    if (instructions.toLowerCase().includes('friendly')) {
      response += "I'm happy to help you in a friendly way! ";
    } else if (instructions.toLowerCase().includes('professional')) {
      response += "I'll assist you professionally. ";
    } else if (instructions.toLowerCase().includes('funny')) {
      response += "Let me add some humor to my response! 😄 ";
    }
    
    response += `You said: "${userMessage}". How can I help you further?`;
    
    this.addMessage(response, 'bot');
  }

  // Public method to get current settings
  getSettings() {
    return {
      model: this.modelSelect ? this.modelSelect.value : null,
      instructions: this.aiInstructions ? this.aiInstructions.value : null
    };
  }

  // Public method to set settings
  setSettings(settings) {
    if (settings.model && this.modelSelect) {
      this.modelSelect.value = settings.model;
    }
    
    if (settings.instructions && this.aiInstructions) {
      this.aiInstructions.value = settings.instructions;
    }
    
    // Sync to mobile if it exists
    this.syncInstructionsValues();
  }
}

// Auto-initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.playgroundComponent = new PlaygroundComponent();
});

// Also initialize if script is loaded after DOM
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.playgroundComponent = new PlaygroundComponent();
  });
} else {
  window.playgroundComponent = new PlaygroundComponent();
}
