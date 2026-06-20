// === Hamburger Menu ===
document.addEventListener('DOMContentLoaded', () => {
  const hamburger = document.getElementById('hamburger');
  const navMenu = document.querySelector('.nav-menu');

  if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      navMenu.classList.toggle('active');
    });

    // Close menu when a link is clicked (excluding dropdown toggles)
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        if (link.getAttribute('href') === '#' || link.parentElement.classList.contains('nav-dropdown')) {
          if (window.innerWidth <= 1000) {
            e.preventDefault();
            const dropdownMenu = link.nextElementSibling;
            if (dropdownMenu) {
              dropdownMenu.classList.toggle('mobile-open');
              const arrow = link.querySelector('.nav-dropdown-arrow');
              if (arrow) {
                arrow.style.transform = dropdownMenu.classList.contains('mobile-open') ? 'rotate(180deg)' : 'none';
              }
            }
          }
        } else {
          hamburger.classList.remove('active');
          navMenu.classList.remove('active');
        }
      });
    });

    // Close menu on outside click
    document.addEventListener('click', (e) => {
      if (!navMenu.contains(e.target) && !hamburger.contains(e.target)) {
        hamburger.classList.remove('active');
        navMenu.classList.remove('active');
        // Close any open mobile dropdowns
        document.querySelectorAll('.nav-dropdown-menu').forEach(menu => {
          menu.classList.remove('mobile-open');
        });
        document.querySelectorAll('.nav-dropdown-arrow').forEach(arrow => {
          arrow.style.transform = 'none';
        });
      }
    });
  }



  // === Flash message auto-dismiss ===
  const flashMessages = document.querySelectorAll('.flash-message');
  flashMessages.forEach(msg => {
    setTimeout(() => {
      msg.style.animation = 'slideDown 0.4s ease reverse';
      setTimeout(() => msg.remove(), 400);
    }, 5000);
  });

  // === Fade-in on scroll ===
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  // Animate elements on scroll
  const animateElements = document.querySelectorAll(
    '.reveal, .feature-card, .schedule-card, .age-card, .contact-card, .gallery-item, .checkpoint-card, .dance-card, .glass-card, .section-title, .group-hero, .hero-content'
  );

  animateElements.forEach((el, index) => {
    // If it doesn't already have the reveal class, add it
    if (!el.classList.contains('reveal')) {
       el.classList.add('reveal');
    }
    
    // Add staggering effect based on DOM position
    const delay = (index % 4) * 0.1;
    el.style.transitionDelay = `${delay}s`;
    
    observer.observe(el);
  });

  // === Custom Confirmation and Alert Modal Dialogs ===
  window.showConfirm = function(message) {
    return new Promise((resolve) => {
      const modal = document.getElementById('custom-confirm-modal');
      if (!modal) {
        resolve(confirm(message));
        return;
      }
      
      const messageEl = document.getElementById('custom-confirm-message');
      const okBtn = document.getElementById('custom-confirm-ok');
      const cancelBtn = document.getElementById('custom-confirm-cancel');
      
      messageEl.textContent = message;
      cancelBtn.style.display = ''; // Make sure Cancel is visible
      okBtn.className = 'btn btn-danger';
      okBtn.textContent = 'Потвърди';
      
      modal.classList.add('active');
      
      const handleOk = () => {
        cleanup();
        resolve(true);
      };
      
      const handleCancel = () => {
        cleanup();
        resolve(false);
      };
      
      const cleanup = () => {
        modal.classList.remove('active');
        okBtn.removeEventListener('click', handleOk);
        cancelBtn.removeEventListener('click', handleCancel);
      };
      
      okBtn.addEventListener('click', handleOk);
      cancelBtn.addEventListener('click', handleCancel);
    });
  };

  window.showAlert = function(message) {
    return new Promise((resolve) => {
      const modal = document.getElementById('custom-confirm-modal');
      if (!modal) {
        alert(message);
        resolve();
        return;
      }
      
      const messageEl = document.getElementById('custom-confirm-message');
      const okBtn = document.getElementById('custom-confirm-ok');
      const cancelBtn = document.getElementById('custom-confirm-cancel');
      
      messageEl.textContent = message;
      cancelBtn.style.display = 'none'; // Hide Cancel button
      okBtn.className = 'btn btn-primary';
      okBtn.textContent = 'ОК';
      
      modal.classList.add('active');
      
      const handleOk = () => {
        modal.classList.remove('active');
        okBtn.removeEventListener('click', handleOk);
        resolve();
      };
      
      okBtn.addEventListener('click', handleOk);
    });
  };

  // Intercept native confirm prompts on form submission
  document.addEventListener('submit', function(e) {
    if (e.target.dataset.confirmed === 'true') {
      return;
    }
    
    const onsubmitAttr = e.target.getAttribute('onsubmit');
    if (onsubmitAttr && onsubmitAttr.includes('confirm(')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      
      const match = onsubmitAttr.match(/confirm\(['"](.*)['"]\)/);
      const msg = match ? match[1] : 'Наистина ли искате да извършите това действие?';
      
      window.showConfirm(msg).then((confirmed) => {
        if (confirmed) {
          e.target.dataset.confirmed = 'true';
          e.target.submit();
        }
      });
    }
  });

  // Intercept standard data-confirm forms as well
  document.addEventListener('submit', function(e) {
    if (e.target.dataset.confirmed === 'true') {
      return;
    }
    
    const confirmMsg = e.target.getAttribute('data-confirm');
    if (confirmMsg) {
      e.preventDefault();
      e.stopImmediatePropagation();
      
      window.showConfirm(confirmMsg).then((confirmed) => {
        if (confirmed) {
          e.target.dataset.confirmed = 'true';
          e.target.submit();
        }
      });
    }
  });

  // Override default browser alert
  const nativeAlert = window.alert;
  window.alert = function(message) {
    window.showAlert(message);
  };
});
