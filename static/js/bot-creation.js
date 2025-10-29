let instagramData = null;

// Handle Instagram connection
function handleInstagramConnect() {
    // Open Instagram auth in a popup
    const popup = window.open('/login/instagram', 'Instagram Login', 
        'width=600,height=700,left=200,top=100');
    
    // Listen for messages from the popup
    window.addEventListener('message', function(event) {
        if (event.data.type === 'INSTAGRAM_AUTH_SUCCESS') {
            instagramData = event.data;
            updateInstagramStatus(true, event.data.username);
            
            // Store the Instagram data in hidden fields
            document.getElementById('instagram_token').value = event.data.access_token;
            document.getElementById('instagram_user_id').value = event.data.user_id;
        }
    }, false);
}

// Update the Instagram connection status
function updateInstagramStatus(connected, username = '') {
    const section = document.querySelector('.platform-section:nth-child(2)');
    const status = document.getElementById('insta-status');
    const button = document.getElementById('connect-instagram');
    
    if (connected) {
        section.classList.add('connected');
        status.textContent = `Connected as @${username}`;
        button.textContent = '✓ Connected';
    } else {
        section.classList.remove('connected');
        status.textContent = 'Not connected';
        button.textContent = '🔗 Connect Instagram';
    }
}

// Handle form submission
document.getElementById('bot-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const data = {
        bot_name: formData.get('bot_name'),
        instructions: formData.get('instructions'),
        telegram_token: formData.get('bot_token'),
        instagram_token: formData.get('instagram_token'),
        instagram_user_id: formData.get('instagram_user_id')
    };
    
    try {
        const response = await fetch('/api/bots/add/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            const result = await response.json();
            window.location.href = '/mybots';
        } else {
            const error = await response.json();
            showError(error.message || 'Failed to create bot');
        }
    } catch (error) {
        showError('Network error occurred');
    }
});

// Show error message
function showError(message) {
    const messageElement = document.getElementById('response-message');
    messageElement.textContent = message;
    messageElement.style.color = '#ff4444';
    messageElement.style.display = 'block';
    
    setTimeout(() => {
        messageElement.style.display = 'none';
    }, 5000);
}