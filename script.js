const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-center');
const dropdowns = document.querySelectorAll('.nav-dropdown');
const themeToggle = document.querySelector('.theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');

function updateTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.dataset.theme = theme;
    themeToggle?.setAttribute('aria-pressed', String(isDark));
    themeToggle?.setAttribute('aria-label', `Switch to ${isDark ? 'light' : 'dark'} mode`);

    const label = themeToggle?.querySelector('.theme-toggle-label');
    if (label) label.textContent = `${isDark ? 'Light' : 'Dark'} mode`;

    if (themeColor) themeColor.content = isDark ? '#101725' : '#f6f8fc';
}

if (themeToggle) {
    updateTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

    themeToggle.addEventListener('click', () => {
        const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('motech-theme', nextTheme);
        updateTheme(nextTheme);
    });
}

function closeDropdown() {
    dropdowns.forEach(dropdown => {
        dropdown.classList.remove('is-open');
        dropdown.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded', 'false');
    });
}

function closeMenu() {
    navMenu?.classList.remove('active');
    hamburger?.classList.remove('active');
    hamburger?.setAttribute('aria-expanded', 'false');
    hamburger?.setAttribute('aria-label', 'Open navigation menu');
    closeDropdown();
}

if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('active');
        hamburger.classList.toggle('active', isOpen);
        hamburger.setAttribute('aria-expanded', String(isOpen));
        hamburger.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    });

    navMenu.querySelectorAll('.nav-menu > li > .nav-link:not(.dropdown-toggle), .dropdown-link, .nav-action, .social-link').forEach(link => {
        link.addEventListener('click', closeMenu);
    });
}

dropdowns.forEach(dropdown => {
    const dropdownToggle = dropdown.querySelector('.dropdown-toggle');
    if (!dropdownToggle) return;

    dropdownToggle.addEventListener('click', () => {
        const isOpen = dropdown.classList.contains('is-open');
        closeDropdown();
        if (isOpen) return;

        dropdown.classList.add('is-open');
        dropdownToggle.setAttribute('aria-expanded', 'true');
    });
});

if (dropdowns.length) {
    document.addEventListener('click', event => {
        if (![...dropdowns].some(dropdown => dropdown.contains(event.target))) closeDropdown();
    });
}

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
});

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', event => {
        const href = anchor.getAttribute('href');
        if (!href || href.length < 2) return;

        const target = document.querySelector(href);
        if (!target) return;

        event.preventDefault();
        target.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start'
        });
    });
});

const revealElements = document.querySelectorAll('.reveal');

if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealElements.forEach(element => element.classList.add('in-view'));
} else {
    const revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in-view');
            revealObserver.unobserve(entry.target);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

    revealElements.forEach(element => revealObserver.observe(element));
}

const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');

function setFormStatus(message, type) {
    if (!formStatus) return;
    formStatus.hidden = false;
    formStatus.className = `form-status ${type}`;
    formStatus.textContent = message;
}

if (contactForm) {
    contactForm.addEventListener('submit', async event => {
        event.preventDefault();

        if (!contactForm.reportValidity()) return;

        // Silently drop bot submissions: the honeypot must stay empty.
        const honeypot = contactForm.querySelector('[name="_gotcha"]');
        if (honeypot && honeypot.value) return;

        const submitButton = contactForm.querySelector('button[type="submit"]');
        if (!submitButton) return;

        const originalLabel = submitButton.innerHTML;
        submitButton.disabled = true;
        submitButton.textContent = 'Sending…';

        try {
            const response = await fetch(contactForm.action, {
                method: 'POST',
                headers: { Accept: 'application/json' },
                body: new FormData(contactForm)
            });

            if (!response.ok) {
                setFormStatus('We could not send your inquiry. Please try again shortly.', 'error');
                showToast('We could not send your inquiry. Please try again shortly.', 'error');
                return;
            }

            setFormStatus('Thank you. Your inquiry has been sent, and we will be in touch soon.', 'success');
            showToast('Thanks for reaching out. Your inquiry has been sent.', 'success');
            contactForm.reset();
        } catch {
            setFormStatus('A network error prevented your inquiry from sending. Please try again.', 'error');
            showToast('A network error prevented your inquiry from sending. Please try again.', 'error');
        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = originalLabel;
        }
    });
}

function showToast(message, type) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    document.body.appendChild(toast);

    window.setTimeout(() => {
        toast.classList.add('exit');
        window.setTimeout(() => toast.remove(), 300);
    }, 3600);
}
