function openModal(type) {
      document.getElementById('modalBackdrop').style.display = 'block';
      if (type === 'telegram') {
        document.getElementById('telegramModal').classList.add('show');
      } else if (type === 'instagram') {
        document.getElementById('instagramModal').classList.add('show');
      }
    }

    function closeModal() {
      document.getElementById('modalBackdrop').style.display = 'none';
      document.getElementById('telegramModal').classList.remove('show');
      document.getElementById('instagramModal').classList.remove('show');
    }
