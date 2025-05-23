
document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('.ud-login-form');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    const email = formData.get('email');
    const password = formData.get('password');

    try {
      const response = await fetch('http://127.0.0.1:8000/api/login/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const text = await response.text();
      
      console.log('Raw response:', text);
      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        console.error('Invalid JSON:', text);
        alert('Server returned an invalid response.');
        return;
      }

      if (response.ok) {

        localStorage.setItem('token', data.token); // Save token here
        alert('Login successful!');
        window.location.href = '/playground/dashboard/';
      } else {
        alert(data.detail || 'Invalid credentials');
      }
    } catch (error) {
      console.error(error);
      alert('Something went wrong. Please try again later.');
    }
  });
});
