// Wait for the document to be fully loaded before running script
document.addEventListener("DOMContentLoaded", () => {

    // --- Page Elements ---
    const page1 = document.getElementById('page1-login');
    const page2 = document.getElementById('page2-welcome');
    const page3 = document.getElementById('page3-thanks');

    // Page 1 Elements
    const loginForm = document.getElementById('login-form');
    const loginSubmitBtn = document.getElementById('login-submit-btn');
    const loginError = document.getElementById('login-error');
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const codeInput = document.getElementById('invite-code');

    // Page 2 Elements
    const welcomeHeader = document.getElementById('welcome-header');
    const connectGaBtn = document.getElementById('connect-ga');
    const submitQuizBtn = document.getElementById('submit-quiz');
    const quizOptions = document.querySelectorAll('.quiz-option');

    // Page 3 Elements
    const userEmailFinal = document.getElementById('user-email-final');
    const upsellModal = document.getElementById('upsell-modal');
    const upsellCloseBtn = document.getElementById('upsell-close-btn');
    const startTrialBtn = document.getElementById('start-trial-btn');

    // --- Global State (to store user data) ---
    // We use sessionStorage so the data persists between page reloads
    // (like when Google redirects the user back)
    const state = {
        leadId: sessionStorage.getItem('simplyLeadId') || null,
        name: sessionStorage.getItem('simplyUserName') || '',
        email: sessionStorage.getItem('simplyUserEmail') || '',
        priority: sessionStorage.getItem('simplyUserPriority') || ''
    };
    
    // --- Page Navigation ---
    function goToPage(pageToShow) {
        [page1, page2, page3].forEach(page => page.classList.remove('active'));
        pageToShow.classList.add('active');
        window.scrollTo(0, 0); // Scroll to top
    }

    function showLoginError(message) {
        loginError.textContent = message;
        loginError.style.display = 'block';
    }
    
    function clearLoginError() {
        loginError.style.display = 'none';
    }

    // --- Page 1 Logic: Handle Login & Code Verification ---
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearLoginError();
        loginSubmitBtn.disabled = true;
        loginSubmitBtn.textContent = 'Verifying...';

        state.name = nameInput.value;
        state.email = emailInput.value;
        const inviteCode = codeInput.value;

        try {
            const response = await fetch('/api/verify-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    inviteCode: inviteCode,
                    email: state.email,
                    name: state.name
                })
            });

            const data = await response.json();

            if (data.success) {
                // --- Success! ---
                state.leadId = data.leadId;
                sessionStorage.setItem('simplyLeadId', state.leadId);
                sessionStorage.setItem('simplyUserName', state.name);
                sessionStorage.setItem('simplyUserEmail', state.email);

                welcomeHeader.textContent = `Welcome, ${state.name.split(' ')[0]}!`;
                goToPage(page2);
            } else {
                showLoginError(data.message || 'That invite code is not valid.');
            }
        } catch (error) {
            console.error('Error verifying code:', error);
            showLoginError('Could not connect to server. Please try again.');
        }

        loginSubmitBtn.disabled = false;
        loginSubmitBtn.textContent = 'Continue';
    });
    
    // --- Page 2 Logic: Handle GA Connect & Quiz ---
    
    // "Connect Google Analytics" button
    connectGaBtn.addEventListener('click', () => {
        if (!state.leadId) {
            alert('Error: No Lead ID found. Please go back to Step 1.');
            return;
        }
        // This is no longer a fake button.
        // This redirects the user's *entire window* to our backend,
        // which then redirects them to Google.
        window.location.href = `/api/google-auth-start?leadId=${state.leadId}`;
    });

    // Handle quiz selection
    quizOptions.forEach(option => {
        option.addEventListener('click', () => {
            quizOptions.forEach(opt => opt.classList.remove('selected'));
            option.classList.add('selected');
            state.priority = option.dataset.value;
            sessionStorage.setItem('simplyUserPriority', state.priority);
        });
    });
    
    // "Generate My Report" button
    submitQuizBtn.addEventListener('click', async () => {
        if (!state.priority) {
            alert('Please select your #1 priority.');
            return;
        }

        submitQuizBtn.disabled = true;
        submitQuizBtn.textContent = 'Queuing Report...';

        try {
            const response = await fetch('/api/generate-report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    leadId: state.leadId,
                    priority: state.priority
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Success! Clean up session and go to Page 3
                sessionStorage.clear();
                userEmailFinal.textContent = state.email;
                goToPage(page3);
            } else {
                alert(`Error: ${data.message}`);
                submitQuizBtn.disabled = false;
                submitQuizBtn.textContent = 'Generate My Report';
            }
        } catch (error) {
            alert(`Error: ${error.message}`);
            submitQuizBtn.disabled = false;
            submitQuizBtn.textContent = 'Generate My Report';
        }
    });

    // --- Page 3 Logic: Handle Upsell ---
    
    upsellCloseBtn.addEventListener('click', () => {
        upsellModal.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        upsellModal.style.opacity = '0';
        upsellModal.style.transform = 'scale(0.95)';
        setTimeout(() => upsellModal.style.display = 'none', 300);
    });
    
    // The "Start Trial" button (links to Stripe)
    startTrialBtn.addEventListener('click', (e) => {
        // This is a real link now, so we just let it click.
        // You will update the href in index.html with your Stripe link.
        console.log('Redirecting to Stripe...');
    });

    // --- ON PAGE LOAD: Check for Google Redirect ---
    
    // This function runs every time the page loads
    function handlePageLoad() {
        const urlParams = new URLSearchParams(window.location.search);
        
        if (urlParams.has('google_auth') && urlParams.get('google_auth') === 'success') {
            // --- We are back from a SUCCESSFUL Google auth! ---
            if (!state.leadId) {
                // This shouldn't happen, but just in case
                goToPage(page1);
                return;
            }
            
            // Go to Page 2
            welcomeHeader.textContent = `Welcome, ${state.name.split(' ')[0]}!`;
            goToPage(page2);
            
            // Update the GA button to show success
            connectGaBtn.innerHTML = '<svg aria-hidden="true" height="20" viewBox="0 0 24 24" width="20" fill="white"><path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"></path></svg> <span>Connected Successfully</span>';
            connectGaBtn.style.backgroundColor = 'var(--success)';
            connectGaBtn.disabled = true;
            
            // Show the quiz button
            submitQuizBtn.style.display = 'flex';

            // Clean the URL so the user doesn't see the ugly query params
            window.history.replaceState({}, document.title, "/");
            
        } else if (state.leadId) {
            // User is already logged in (e.g., they just refreshed Page 2)
            welcomeHeader.textContent = `Welcome, ${state.name.split(' ')[0]}!`;
            goToPage(page2);
        } else {
            // Default: show Page 1
            goToPage(page1);
        }
    }
    
    handlePageLoad();
});
