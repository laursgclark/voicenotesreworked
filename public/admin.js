const loginForm = document.getElementById('admin-login-form')
const loginStatus = document.getElementById('login-status')

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()

  const username = document.getElementById('username').value
  const password = document.getElementById('password').value

  loginStatus.textContent = 'Logging in...'

  try {
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password })
    })

    const data = await response.json()

    if (!response.ok) {
      loginStatus.textContent = data.message || 'Login failed.'
      return
    }

    window.location.href = '/admin-dashboard.html'

  } catch (error) {
    loginStatus.textContent = 'Could not connect to the server.'
  }
})