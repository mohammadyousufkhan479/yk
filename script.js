/**
 * AETHER 3D - Ultra-Premium 3D Filter Login System
 * Interactive 3D Tilt Engine, Real-time SVG Filters, Three.js 3D Scene, and UI logic
 */

(function () {
  'use strict';

  // --- Configuration & State ---
  const state = {
    // 3D Tilt physics
    tiltSensitivity: 18,
    zDepthMultiplier: 1,
    blurAmount: 28,
    chromaticShift: 3.5,
    currentFilter: 'hologram',
    
    // Smooth interpolation targets
    targetRotateX: 0,
    targetRotateY: 0,
    currentRotateX: 0,
    currentRotateY: 0,
    glareX: 50,
    glareY: 50,
    glareOpacity: 0,
    isHovering: false,
    
    // Auth state
    currentTab: 'signin',
    isLoading: false
  };

  // --- DOM Elements ---
  const sceneContainer = document.querySelector('.scene-container');
  const cardWrapper = document.querySelector('.card-3d-wrapper');
  const loginCard = document.querySelector('.login-card');
  const cardGlare = document.querySelector('.card-specular-glare');
  const spatialDecor = document.querySelector('.spatial-decor');
  
  // SVG Filter Elements
  const feRedOffset = document.getElementById('fe-red-offset');
  const feBlueOffset = document.getElementById('fe-blue-offset');
  const fePrismDisplace = document.getElementById('fe-prism-scale');

  // Filter Preset Buttons
  const presetBtns = document.querySelectorAll('.filter-preset-btn');
  const btnToolsToggle = document.querySelector('.btn-tools-toggle');
  const inspectorPanel = document.querySelector('.filter-inspector-panel');
  const inspectorClose = document.querySelector('.inspector-close-btn');
  const resetInspectorBtn = document.querySelector('.btn-reset-inspector');

  // Inspector Sliders
  const sliderTilt = document.getElementById('slider-tilt');
  const sliderDepth = document.getElementById('slider-depth');
  const sliderBlur = document.getElementById('slider-blur');
  const sliderAberration = document.getElementById('slider-aberration');
  
  const valTilt = document.getElementById('val-tilt');
  const valDepth = document.getElementById('val-depth');
  const valBlur = document.getElementById('val-blur');
  const valAberration = document.getElementById('val-aberration');

  // Tabs & Forms
  const tabBtns = document.querySelectorAll('.tab-nav-btn');
  const tabsNav = document.querySelector('.auth-tabs-nav');
  const signinView = document.getElementById('view-signin');
  const signupView = document.getElementById('view-signup');
  const signinForm = document.getElementById('form-signin');
  const signupForm = document.getElementById('form-signup');
  
  // Password fields
  const togglePassBtns = document.querySelectorAll('.password-toggle-btn');
  const signupPassInput = document.getElementById('signup-password');
  const strengthCells = document.querySelectorAll('.strength-bar-cell');
  const strengthLabel = document.getElementById('strength-label');

  // Toasts & Canvas
  const toastShelf = document.getElementById('toast-shelf');
  const confettiCanvas = document.getElementById('confetti-canvas');

  // =========================================================================
  // 1. 3D Card Parallax & Spring Physics Engine
  // =========================================================================
  function init3DTiltEngine() {
    if (!sceneContainer || !cardWrapper) return;

    // Mouse move over viewport or card
    window.addEventListener('mousemove', (e) => {
      const rect = cardWrapper.getBoundingClientRect();
      const cardCenterX = rect.left + rect.width / 2;
      const cardCenterY = rect.top + rect.height / 2;
      
      const distanceX = e.clientX - cardCenterX;
      const distanceY = e.clientY - cardCenterY;
      
      // Calculate normalized tilt (-1 to 1)
      const maxDistance = Math.max(window.innerWidth, window.innerHeight) / 2;
      const normX = Math.max(-1, Math.min(1, distanceX / (rect.width * 0.9)));
      const normY = Math.max(-1, Math.min(1, distanceY / (rect.height * 0.9)));

      // Invert Y for standard natural 3D tilt
      state.targetRotateX = -normY * state.tiltSensitivity;
      state.targetRotateY = normX * state.tiltSensitivity;

      // Glare position calculation
      const glarePercentX = ((e.clientX - rect.left) / rect.width) * 100;
      const glarePercentY = ((e.clientY - rect.top) / rect.height) * 100;
      state.glareX = Math.max(0, Math.min(100, glarePercentX));
      state.glareY = Math.max(0, Math.min(100, glarePercentY));

      const isInside = 
        e.clientX >= rect.left && 
        e.clientX <= rect.right && 
        e.clientY >= rect.top && 
        e.clientY <= rect.bottom;

      state.glareOpacity = isInside ? 0.95 : 0.3;
      state.isHovering = isInside;
    });

    // Reset when mouse leaves the document
    document.addEventListener('mouseleave', () => {
      state.targetRotateX = 0;
      state.targetRotateY = 0;
      state.glareOpacity = 0;
      state.isHovering = false;
    });

    // Device Orientation support for mobile gyroscope
    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', (e) => {
        if (e.beta !== null && e.gamma !== null) {
          // beta: [-180, 180] (pitch), gamma: [-90, 90] (roll)
          const normBeta = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
          const normGamma = Math.max(-1, Math.min(1, e.gamma / 30));
          state.targetRotateX = -normBeta * state.tiltSensitivity;
          state.targetRotateY = normGamma * state.tiltSensitivity;
          state.glareOpacity = 0.5;
        }
      });
    }

    // Animation Render Loop (60fps smooth spring interpolation)
    function render3D() {
      // Lerp factor
      const lerp = 0.1;
      state.currentRotateX += (state.targetRotateX - state.currentRotateX) * lerp;
      state.currentRotateY += (state.targetRotateY - state.currentRotateY) * lerp;

      // Apply 3D transforms to CSS variables
      cardWrapper.style.setProperty('--card-rotate-x', `${state.currentRotateX.toFixed(2)}deg`);
      cardWrapper.style.setProperty('--card-rotate-y', `${state.currentRotateY.toFixed(2)}deg`);
      cardWrapper.style.setProperty('--glare-x', `${state.glareX.toFixed(1)}%`);
      cardWrapper.style.setProperty('--glare-y', `${state.glareY.toFixed(1)}%`);
      cardWrapper.style.setProperty('--glare-opacity', state.glareOpacity);

      // Subtle parallax for spatial decor
      if (spatialDecor) {
        const decorTiltX = state.currentRotateX * 1.3;
        const decorTiltY = state.currentRotateY * 1.3;
        spatialDecor.style.transform = `rotateX(${decorTiltX.toFixed(2)}deg) rotateY(${decorTiltY.toFixed(2)}deg)`;
      }

      // Dynamic real-time update of SVG Chromatic 3D Filter offset
      if (feRedOffset && feBlueOffset) {
        const offsetShift = (state.currentRotateY / state.tiltSensitivity) * state.chromaticShift;
        feRedOffset.setAttribute('dx', (-offsetShift).toFixed(2));
        feRedOffset.setAttribute('dy', (state.currentRotateX * 0.15).toFixed(2));
        feBlueOffset.setAttribute('dx', (offsetShift).toFixed(2));
        feBlueOffset.setAttribute('dy', (-state.currentRotateX * 0.15).toFixed(2));
      }

      // Dynamic refraction scale on prism filter
      if (fePrismDisplace) {
        const tiltIntensity = Math.sqrt(state.currentRotateX ** 2 + state.currentRotateY ** 2);
        const dynamicScale = 8 + (tiltIntensity * 1.2);
        fePrismDisplace.setAttribute('scale', dynamicScale.toFixed(1));
      }

      requestAnimationFrame(render3D);
    }

    render3D();
  }

  // =========================================================================
  // 2. 3D Filter Switcher & Themes
  // =========================================================================
  function initFilterPresets() {
    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const filterName = btn.getAttribute('data-filter');
        setFilterTheme(filterName);
      });
    });

    if (btnToolsToggle && inspectorPanel) {
      btnToolsToggle.addEventListener('click', () => {
        inspectorPanel.classList.toggle('open');
      });
    }

    if (inspectorClose && inspectorPanel) {
      inspectorClose.addEventListener('click', () => {
        inspectorPanel.classList.remove('open');
      });
    }

    // Inspector Sliders handling
    if (sliderTilt) {
      sliderTilt.addEventListener('input', (e) => {
        state.tiltSensitivity = parseFloat(e.target.value);
        valTilt.textContent = `${state.tiltSensitivity}°`;
      });
    }

    if (sliderDepth) {
      sliderDepth.addEventListener('input', (e) => {
        state.zDepthMultiplier = parseFloat(e.target.value);
        valDepth.textContent = `${state.zDepthMultiplier}x`;
        updateLayerDepths(state.zDepthMultiplier);
      });
    }

    if (sliderBlur) {
      sliderBlur.addEventListener('input', (e) => {
        state.blurAmount = parseInt(e.target.value);
        valBlur.textContent = `${state.blurAmount}px`;
        if (loginCard) {
          loginCard.style.backdropFilter = `blur(${state.blurAmount}px) saturate(180%)`;
          loginCard.style.webkitBackdropFilter = `blur(${state.blurAmount}px) saturate(180%)`;
        }
      });
    }

    if (sliderAberration) {
      sliderAberration.addEventListener('input', (e) => {
        state.chromaticShift = parseFloat(e.target.value);
        valAberration.textContent = `${state.chromaticShift}px`;
      });
    }

    if (resetInspectorBtn) {
      resetInspectorBtn.addEventListener('click', () => {
        state.tiltSensitivity = 18;
        state.zDepthMultiplier = 1;
        state.blurAmount = 28;
        state.chromaticShift = 3.5;

        if (sliderTilt) sliderTilt.value = 18;
        if (sliderDepth) sliderDepth.value = 1;
        if (sliderBlur) sliderBlur.value = 28;
        if (sliderAberration) sliderAberration.value = 3.5;

        if (valTilt) valTilt.textContent = '18°';
        if (valDepth) valDepth.textContent = '1.0x';
        if (valBlur) valBlur.textContent = '28px';
        if (valAberration) valAberration.textContent = '3.5px';

        updateLayerDepths(1);
        if (loginCard) {
          loginCard.style.backdropFilter = `blur(28px) saturate(180%)`;
        }
        showToast('Settings reset to optimal 3D presets', 'info');
      });
    }
  }

  function setFilterTheme(themeName) {
    state.currentFilter = themeName;
    
    // Remove existing themes
    cardWrapper.classList.remove(
      'filter-theme-hologram',
      'filter-theme-prism',
      'filter-theme-neon',
      'filter-theme-aurora'
    );

    // Apply active class
    cardWrapper.classList.add(`filter-theme-${themeName}`);

    // Update active preset button
    presetBtns.forEach(btn => {
      if (btn.getAttribute('data-filter') === themeName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    const themeTitles = {
      hologram: 'Holographic 3D Chromatic Aberration',
      prism: 'Prism Glass Dispersion 3D',
      neon: 'Cyber Neon High-Voltage Bloom',
      aurora: 'Cosmic Aurora Spectral Glow'
    };

    showToast(`Filter set to: ${themeTitles[themeName]}`, 'info');
  }

  function updateLayerDepths(multiplier) {
    const depths = {
      '.layer-depth-1': 15 * multiplier,
      '.layer-depth-2': 28 * multiplier,
      '.layer-depth-3': 42 * multiplier,
      '.layer-depth-4': 58 * multiplier,
    };

    for (const [selector, val] of Object.entries(depths)) {
      document.querySelectorAll(selector).forEach(el => {
        el.style.transform = `translateZ(${val}px)`;
      });
    }
  }

  // =========================================================================
  // 3. Three.js Dynamic 3D Background with Canvas Fallback
  // =========================================================================
  function init3DBackground() {
    const canvas = document.getElementById('three-canvas');
    if (!canvas) return;

    // Check if THREE is defined
    if (typeof THREE !== 'undefined') {
      initThreeJS(canvas);
    } else {
      // Fallback pure 2D Canvas dynamic particle mesh
      initCanvasFallback(canvas);
    }
  }

  function initThreeJS(canvas) {
    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
      camera.position.z = 30;

      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

      // 3D Geometry: Floating Cyber Torus Knot
      const geometry = new THREE.TorusKnotGeometry(9, 2.4, 120, 18, 2, 3);
      const wireframeMat = new THREE.MeshBasicMaterial({
        color: 0x00f2fe,
        wireframe: true,
        transparent: true,
        opacity: 0.14
      });
      const torusKnot = new THREE.Mesh(geometry, wireframeMat);
      scene.add(torusKnot);

      // Outer Icosahedron cage
      const cageGeo = new THREE.IcosahedronGeometry(17, 1);
      const cageMat = new THREE.MeshBasicMaterial({
        color: 0x7f00ff,
        wireframe: true,
        transparent: true,
        opacity: 0.08
      });
      const cageMesh = new THREE.Mesh(cageGeo, cageMat);
      scene.add(cageMesh);

      // Star / Particle Dust Field
      const particleCount = 280;
      const particlesGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);

      const colorPalette = [
        new THREE.Color(0x00f2fe),
        new THREE.Color(0x7f00ff),
        new THREE.Color(0x4facfe),
        new THREE.Color(0xff007f)
      ];

      for (let i = 0; i < particleCount * 3; i += 3) {
        positions[i] = (Math.random() - 0.5) * 80;
        positions[i + 1] = (Math.random() - 0.5) * 60;
        positions[i + 2] = (Math.random() - 0.5) * 60;

        const c = colorPalette[Math.floor(Math.random() * colorPalette.length)];
        colors[i] = c.r;
        colors[i + 1] = c.g;
        colors[i + 2] = c.b;
      }

      particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      particlesGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const particleMat = new THREE.PointsMaterial({
        size: 1.2,
        vertexColors: true,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending
      });

      const particlePoints = new THREE.Points(particlesGeo, particleMat);
      scene.add(particlePoints);

      // Resize listener
      window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      });

      // Mouse Parallax for Three.js
      let mouseX = 0, mouseY = 0;
      window.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX - window.innerWidth / 2) * 0.0008;
        mouseY = (e.clientY - window.innerHeight / 2) * 0.0008;
      });

      // Three.js Render Loop
      let clock = new THREE.Clock();
      function animate() {
        requestAnimationFrame(animate);
        const elapsedTime = clock.getElapsedTime();

        torusKnot.rotation.x = elapsedTime * 0.15;
        torusKnot.rotation.y = elapsedTime * 0.2;
        cageMesh.rotation.x = -elapsedTime * 0.08;
        cageMesh.rotation.y = -elapsedTime * 0.12;

        particlePoints.rotation.y = elapsedTime * 0.05;

        // Smooth camera follow mouse
        camera.position.x += (mouseX * 25 - camera.position.x) * 0.05;
        camera.position.y += (-mouseY * 25 - camera.position.y) * 0.05;
        camera.lookAt(scene.position);

        renderer.render(scene, camera);
      }
      animate();

    } catch (err) {
      console.warn('Three.js initialization failed, switching to canvas fallback:', err);
      initCanvasFallback(canvas);
    }
  }

  // Canvas Fallback Particle System
  function initCanvasFallback(canvas) {
    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const particles = Array.from({ length: 65 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      radius: Math.random() * 2 + 1,
      color: Math.random() > 0.5 ? 'rgba(0, 242, 254, 0.4)' : 'rgba(127, 0, 255, 0.4)'
    }));

    function loop() {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        for (let j = idx + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < 110) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(0, 242, 254, ${0.15 * (1 - dist / 110)})`;
            ctx.stroke();
          }
        }
      });

      requestAnimationFrame(loop);
    }
    loop();
  }

  // =========================================================================
  // 4. Authentication Tabs & Form Logic
  // =========================================================================
  function initAuthTabs() {
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.getAttribute('data-tab');
        if (targetTab === state.currentTab) return;

        state.currentTab = targetTab;
        tabsNav.setAttribute('data-active', targetTab);

        tabBtns.forEach(b => b.classList.toggle('active', b === btn));

        if (targetTab === 'signin') {
          signinView.classList.remove('hidden-view');
          signupView.classList.add('hidden-view');
        } else {
          signinView.classList.add('hidden-view');
          signupView.classList.remove('hidden-view');
        }
      });
    });

    // Password visibility togglers
    togglePassBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const inputId = btn.getAttribute('data-target');
        const input = document.getElementById(inputId);
        if (!input) return;

        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';

        // Toggle icon visual
        const eyeIcon = btn.querySelector('.icon-eye');
        const eyeOffIcon = btn.querySelector('.icon-eye-off');
        if (eyeIcon && eyeOffIcon) {
          eyeIcon.style.display = isPassword ? 'none' : 'block';
          eyeOffIcon.style.display = isPassword ? 'block' : 'none';
        }
      });
    });

    // Password strength calculation
    if (signupPassInput) {
      signupPassInput.addEventListener('input', (e) => {
        evaluatePasswordStrength(e.target.value);
      });
    }

    // Input focus glow animations
    document.querySelectorAll('.native-input').forEach(input => {
      const parent = input.closest('.input-control-box');
      if (!parent) return;

      input.addEventListener('focus', () => parent.classList.add('focused'));
      input.addEventListener('blur', () => parent.classList.remove('focused'));
    });

    // Form Submission Handlers
    if (signinForm) {
      signinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleAuthSubmit(signinForm, 'Sign In');
      });
    }

    if (signupForm) {
      signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleAuthSubmit(signupForm, 'Sign Up');
      });
    }

    // Forgot password link
    document.querySelectorAll('.forgot-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('Password recovery token sent to your email inbox.', 'info');
      });
    });

    // Social login buttons
    document.querySelectorAll('.btn-social-tile').forEach(btn => {
      btn.addEventListener('click', () => {
        const provider = btn.getAttribute('data-provider') || 'OAuth';
        showToast(`Connecting via ${provider} 3D Secure SSO...`, 'info');
      });
    });
  }

  function evaluatePasswordStrength(val) {
    if (!strengthCells.length) return;

    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;

    // Color definitions
    const colors = ['#ff3b30', '#ff9500', '#00f2fe', '#00f5a0'];
    const labels = ['Weak', 'Moderate', 'Strong', 'Ultra Secure'];

    strengthCells.forEach((cell, idx) => {
      if (val.length === 0) {
        cell.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
      } else if (idx < score) {
        cell.style.backgroundColor = colors[score - 1] || colors[0];
      } else {
        cell.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
      }
    });

    if (strengthLabel) {
      strengthLabel.textContent = val.length === 0 ? 'Password Strength' : `Strength: ${labels[score - 1] || 'Weak'}`;
      strengthLabel.style.color = val.length === 0 ? 'var(--text-muted)' : (colors[score - 1] || colors[0]);
    }
  }

  function handleAuthSubmit(form, mode) {
    if (state.isLoading) return;

    const emailInput = form.querySelector('input[type="email"]');
    const passInput = form.querySelector('input[type="password"], input[type="text"][data-is-pass]');
    const submitBtn = form.querySelector('.btn-primary-3d');

    if (emailInput && !emailInput.value.includes('@')) {
      showToast('Please enter a valid email address.', 'error');
      emailInput.focus();
      return;
    }

    if (passInput && passInput.value.length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      passInput.focus();
      return;
    }

    // Set loading state
    state.isLoading = true;
    submitBtn.classList.add('loading');

    setTimeout(() => {
      state.isLoading = false;
      submitBtn.classList.remove('loading');

      // Trigger Celebration Confetti
      fireCelebrationConfetti();

      // Show Success Toast
      const actionName = mode === 'Sign In' ? 'Welcome back!' : 'Account initialized!';
      showToast(`${actionName} Holographic access granted.`, 'success');

      // Add temporary 3D bounce to card
      cardWrapper.style.transition = 'transform 0.5s var(--trans-spring)';
      cardWrapper.style.setProperty('--card-translate-z', '35px');
      setTimeout(() => {
        cardWrapper.style.setProperty('--card-translate-z', '0px');
        setTimeout(() => {
          cardWrapper.style.transition = 'transform 0.08s ease-out, filter 0.4s ease';
        }, 500);
      }, 350);

    }, 1200);
  }

  // =========================================================================
  // 5. Toast Notifications
  // =========================================================================
  function showToast(message, type = 'info') {
    if (!toastShelf) return;

    const toast = document.createElement('div');
    toast.className = `toast-item toast-${type}`;

    const iconSvg = type === 'success'
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`
      : type === 'error'
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;

    toast.innerHTML = `
      <div class="toast-icon">${iconSvg}</div>
      <div class="toast-content">
        <div class="toast-title">${type.toUpperCase()}</div>
        <div class="toast-msg">${message}</div>
      </div>
    `;

    toastShelf.appendChild(toast);

    setTimeout(() => {
      toast.style.transition = 'all 0.3s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(15px) scale(0.9)';
      setTimeout(() => toast.remove(), 300);
    }, 3800);
  }

  // =========================================================================
  // 6. Confetti Particle Explosion
  // =========================================================================
  function fireCelebrationConfetti() {
    if (!confettiCanvas) return;
    const ctx = confettiCanvas.getContext('2d');
    const width = confettiCanvas.width = window.innerWidth;
    const height = confettiCanvas.height = window.innerHeight;

    const colors = ['#00f2fe', '#4facfe', '#7f00ff', '#e100ff', '#00f5a0', '#ffffff'];
    const particles = [];
    const count = 90;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: width / 2,
        y: height / 2 + 40,
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 0.8) * 18,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 12,
        gravity: 0.42,
        alpha: 1
      });
    }

    function renderConfetti() {
      ctx.clearRect(0, 0, width, height);
      let alive = false;

      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.rotation += p.rotSpeed;
        p.alpha -= 0.012;

        if (p.alpha > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
          ctx.restore();
        }
      });

      if (alive) {
        requestAnimationFrame(renderConfetti);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    }

    renderConfetti();
  }

  // Initialize all modules on DOM ready
  document.addEventListener('DOMContentLoaded', () => {
    init3DTiltEngine();
    initFilterPresets();
    init3DBackground();
    initAuthTabs();
  });

})();
