/**
 * Sparkles and Magical Dust Particle System
 * Designed for Dance Studio Spark
 * Elegant, lightweight, high-performance, and reactive to mouse movement.
 */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Inject Canvas and Styles dynamically
  const canvas = document.createElement('canvas');
  canvas.id = 'sparkles-canvas';
  document.body.appendChild(canvas);

  const style = document.createElement('style');
  style.textContent = `
    #sparkles-canvas {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      z-index: 9999; /* Float on top of everything for a magical overlay effect */
      pointer-events: none;
      background: transparent;
    }
  `;
  document.head.appendChild(style);

  const ctx = canvas.getContext('2d');
  
  // 2. State configuration
  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;
  const isMobile = window.innerWidth < 768;
  
  const particles = [];
  const mouseSparkles = [];
  const maxParticles = isMobile ? 35 : 75; // Reduced on mobile for performance
  
  let mouse = { x: null, y: null, lastX: null, lastY: null };

  // 3. Classes Definition
  class AmbientSparkle {
    constructor() {
      this.reset();
      // Randomize initial position across the whole height so they don't all spawn at the bottom on start
      this.y = Math.random() * height;
    }

    reset() {
      this.x = Math.random() * width;
      this.y = height + Math.random() * 50;
      this.size = Math.random() * (isMobile ? 3 : 5) + 1.5; // Small, delicate particle sizes
      this.speedX = (Math.random() - 0.5) * 0.3;
      this.speedY = -(Math.random() * 0.4 + 0.15); // Slow upward float
      this.opacity = 0;
      this.maxOpacity = Math.random() * 0.35 + 0.1; // Soft and subtle, maximum 45% opacity
      this.fadeSpeed = 0.003 + Math.random() * 0.004;
      
      // Theme colors: Ballet Pink (#be3455), Gold (#d4af37), or Soft white/cream
      const colors = [
        'rgba(190, 52, 85, ', // Rose Pink
        'rgba(212, 175, 55, ', // Gold
        'rgba(255, 245, 245, ' // Pure Soft White
      ];
      this.colorBase = colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;

      // Gentle fade in
      if (this.opacity < this.maxOpacity && this.y > 100) {
        this.opacity += this.fadeSpeed;
      }
      
      // Gentle fade out near the top of the screen
      if (this.y < 120) {
        this.opacity -= this.fadeSpeed * 2.0;
      }

      // Smooth mouse avoidance (pushing particles away from cursor)
      if (mouse.x !== null && mouse.y !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const repelRadius = 140;

        if (distance < repelRadius) {
          const force = (repelRadius - distance) / repelRadius;
          const angle = Math.atan2(dy, dx);
          // Apply a gentle nudge in the direction away from the mouse
          this.x += Math.cos(angle) * force * 1.8;
          this.y += Math.sin(angle) * force * 1.8;
        }
      }

      // Reset when off screen or fully transparent
      if (this.y < -10 || this.opacity <= 0 || this.x < -10 || this.x > width + 10) {
        this.reset();
      }
    }

    draw() {
      ctx.beginPath();
      // Draw radial gradient for a soft, glowing star-dust look
      const gradient = ctx.createRadialGradient(
        this.x, this.y, 0,
        this.x, this.y, this.size
      );
      gradient.addColorStop(0, this.colorBase + this.opacity + ')');
      gradient.addColorStop(1, this.colorBase + '0)');
      
      ctx.fillStyle = gradient;
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  class ActiveMouseSparkle {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.size = Math.random() * 4 + 2; // Size
      
      // Scatter in all 360 degrees directions
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 2.2 + 0.6;
      this.speedX = Math.cos(angle) * speed;
      this.speedY = Math.sin(angle) * speed;
      
      this.friction = 0.96; // Slows down particles over time
      this.opacity = 1.0;
      // Fades out over ~5 seconds (roughly 300 frames)
      this.fadeSpeed = 0.0022 + Math.random() * 0.001;
      
      const colors = [
        'rgba(190, 52, 85, ', // Pink
        'rgba(212, 175, 55, ', // Gold
        'rgba(255, 235, 235, ' // Sparkling white
      ];
      this.colorBase = colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
      // Apply friction and slight float up
      this.speedX *= this.friction;
      this.speedY *= this.friction;
      this.speedY -= 0.015; // Delicate upward draft
      
      this.x += this.speedX;
      this.y += this.speedY;
      this.opacity -= this.fadeSpeed;
    }

    draw() {
      if (this.opacity <= 0) return;
      ctx.beginPath();
      const gradient = ctx.createRadialGradient(
        this.x, this.y, 0,
        this.x, this.y, this.size
      );
      gradient.addColorStop(0, this.colorBase + this.opacity + ')');
      gradient.addColorStop(1, this.colorBase + '0)');
      
      ctx.fillStyle = gradient;
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Initialize Particle Pool
  for (let i = 0; i < maxParticles; i++) {
    particles.push(new AmbientSparkle());
  }

  // 5. Event Listeners
  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;

    // Detect mouse movement speed to generate a subtle trail
    if (mouse.lastX !== null && mouse.lastY !== null) {
      const dx = mouse.x - mouse.lastX;
      const dy = mouse.y - mouse.lastY;
      const speed = Math.sqrt(dx * dx + dy * dy);
      
      // Spawn trail sparkles only if mouse is moving fast enough
      if (speed > 8) {
        // Spawn particles per fast movement step
        const count = Math.min(Math.floor(speed / 8), 3);
        for (let i = 0; i < count; i++) {
          // If we reached the cap (250), remove the oldest particle to make room for the new one
          if (mouseSparkles.length >= 250) {
            mouseSparkles.shift();
          }
          // Add small offset to trail along the line of motion
          const offsetX = mouse.lastX + (dx * (i / count));
          const offsetY = mouse.lastY + (dy * (i / count));
          mouseSparkles.push(new ActiveMouseSparkle(offsetX, offsetY));
        }
      }
    }

    mouse.lastX = mouse.x;
    mouse.lastY = mouse.y;
  });

  window.addEventListener('mouseleave', () => {
    mouse.x = null;
    mouse.y = null;
    mouse.lastX = null;
    mouse.lastY = null;
  });

  // Touch support for mobile devices
  window.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
      mouse.x = e.touches[0].clientX;
      mouse.y = e.touches[0].clientY;
    }
  });

  window.addEventListener('touchend', () => {
    mouse.x = null;
    mouse.y = null;
  });

  // 6. Animation Loop
  function animate() {
    ctx.clearRect(0, 0, width, height);

    // Update and draw ambient sparkles
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }

    // Update and draw active mouse trail sparkles
    for (let i = mouseSparkles.length - 1; i >= 0; i--) {
      mouseSparkles[i].update();
      if (mouseSparkles[i].opacity <= 0) {
        mouseSparkles.splice(i, 1); // Clean up expired particles
      } else {
        mouseSparkles[i].draw();
      }
    }

    requestAnimationFrame(animate);
  }

  // Start loop
  animate();
});
