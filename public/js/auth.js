document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const showRegisterBtn = document.getElementById('show-register');
    const showLoginBtn = document.getElementById('show-login');
    const errorBox = document.getElementById('error-box');

    // Check if already logged in, redirect to feed if true
    fetch('/api/auth/me')
        .then(res => {
            if (res.ok) window.location.href = '/feed.html'; // We will create this page next
        });

    // Toggle Forms
    showRegisterBtn.addEventListener('click', () => {
        loginForm.classList.add('hidden');
        registerForm.classList.remove('hidden');
        errorBox.style.display = 'none';
        document.title = "CampusLoop - Register";
    });

    showLoginBtn.addEventListener('click', () => {
        registerForm.classList.add('hidden');
        loginForm.classList.remove('hidden');
        errorBox.style.display = 'none';
        document.title = "CampusLoop - Login";
    });

    function showError(msg) {
        errorBox.textContent = msg;
        errorBox.style.display = 'block';
    }

    // Handle Login
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();

            if (res.ok) {
                window.location.href = '/feed.html';
            } else {
                showError(data.error || 'Login failed');
            }
        } catch (err) {
            showError('Server error, try again later.');
        }
    });

    // Handle Registration
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('reg-username').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;
        const course = document.getElementById('reg-course').value;
        const year = document.getElementById('reg-year').value;

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password, course, year })
            });
            const data = await res.json();

            if (res.ok) {
                window.location.href = '/feed.html';
            } else {
                showError(data.error || 'Registration failed');
            }
        } catch (err) {
            showError('Server error, try again later.');
        }
    });
});