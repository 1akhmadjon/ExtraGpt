document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('.ud-login-form');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    const email = formData.get('email');
    const password = formData.get('password');

    try {
      const response = await fetch('https://extragpt.pythonanywhere.com/api/login/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        if (!data.access) {
          alert('Access token not found in response.');
          return;
        }

        localStorage.setItem('token', data.access);
        alert('Login successful!');

        // Redirect based on is_admin
        if (data.is_admin) {
          window.location.href = '/admin/';
        } else {
          window.location.href = '/dashboard/';
        }

      } else {
        alert(data.detail || data.error || 'Invalid credentials'); 
      }
    } catch (error) {
      console.error(error);
      alert('Something went wrong. Please try again later.');
    }
  });
});
