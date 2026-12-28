(() => {
    'use strict';

    // =========================================================================
    // CONFIGURACIÓN DEL EVENTO (Editá estos datos con la dirección, hora y WhatsApp)
    // =========================================================================
    const EVENT_CONFIG = {
        childName: "Milo",
        age: 9,
        eventDateISO: "2027-01-09T16:00:00",
        eventEndISO: "2027-01-09T19:00:00",
        dateDisplay: "Sábado 9 de Enero • 2027",
        startTimeDisplay: "16:00 hs",
        endTimeDisplay: "19:00 hs",
        venueName: "Av. Nuestra Señora del Rosario 2165",
        venueAddressLine1: "Avenida Nuestra Señora del Rosario 2165",
        venueAddressLine2: "Rosario, Santa Fe",
        googleMapsUrl: "https://www.google.com/maps/dir/?api=1&destination=Avenida+Nuestra+Se%C3%B1ora+del+Rosario+2165%2C+Rosario%2C+Santa+Fe%2C+Argentina",
        // Formato internacional sin '+' ni espacios (Argentina móvil Rosario)
        phoneWhatsApp: "5493413090405"
    };

    // =========================================================================
    // MOTOR DE AUDIO PROCEDURAL (Web Audio API - 100% offline, sin MP3 externos)
    // =========================================================================
    const GameAudio = (() => {
        let ctx = null;
        let isMuted = false;
        let isMusicPlaying = false;
        let musicTimer = null;
        let stepIndex = 0;

        // Melodía alegre estilo party-game (notas en Hz)
        const melody = [
            523.25, 659.25, 783.99, 659.25,
            880.00, 783.99, 659.25, 587.33,
            523.25, 587.33, 659.25, 783.99,
            659.25, 0, 783.99, 1046.50
        ];
        const bassline = [
            261.63, 0, 196.00, 0,
            220.00, 0, 196.00, 0,
            174.61, 0, 196.00, 0,
            261.63, 0, 196.00, 0
        ];

        function ensureContext() {
            if (!ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) ctx = new AudioCtx();
            }
            if (ctx && ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }
            return ctx;
        }

        function playTone(freq, startOffset, duration, type = 'triangle', volume = 0.08, slideTo = null) {
            if (isMuted) return;
            const c = ensureContext();
            if (!c) return;

            const now = c.currentTime + startOffset;
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (slideTo) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
            }

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(volume, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            osc.connect(gain);
            gain.connect(c.destination);
            osc.start(now);
            osc.stop(now + duration + 0.02);
        }

        function playNoiseBurst(startOffset, duration, volume = 0.2, filterFreq = 800) {
            if (isMuted) return;
            const c = ensureContext();
            if (!c) return;

            const sampleRate = c.sampleRate;
            const length = Math.floor(sampleRate * duration);
            const buffer = c.createBuffer(1, length, sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 1.4);
            }

            const source = c.createBufferSource();
            source.buffer = buffer;

            const filter = c.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(filterFreq, c.currentTime + startOffset);
            filter.frequency.exponentialRampToValueAtTime(140, c.currentTime + startOffset + duration);

            const gain = c.createGain();
            gain.gain.setValueAtTime(volume, c.currentTime + startOffset);
            gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + startOffset + duration);

            source.connect(filter);
            filter.connect(gain);
            gain.connect(c.destination);
            source.start(c.currentTime + startOffset);
        }

        function playOpen() {
            if (isMuted) return;
            playTone(392, 0, 0.12, 'triangle', 0.12);
            playTone(523.25, 0.08, 0.12, 'triangle', 0.12);
            playTone(659.25, 0.16, 0.14, 'triangle', 0.13);
            playTone(783.99, 0.24, 0.28, 'sine', 0.14);
        }

        function playAlertBlip() {
            if (isMuted) return;
            playTone(620, 0, 0.08, 'square', 0.07, 1180);
            playTone(1180, 0.06, 0.08, 'triangle', 0.08, 1480);
        }

        function playExplosion(comboCount = 1) {
            if (isMuted) return;
            // 1. Sub-bass cartoon BOOM
            playTone(170, 0, 0.32, 'sine', 0.28, 36);
            playTone(110, 0, 0.26, 'sawtooth', 0.12, 28);
            // 2. Crunchy explosion & paint splatter noise
            playNoiseBurst(0, 0.34, 0.28, 950);
            playNoiseBurst(0.04, 0.22, 0.16, 2200);
            // 3. Wet paint pop
            playTone(280, 0.05, 0.11, 'sine', 0.14, 720);
            // 4. Rising combo reward chime
            const base = 523.25 * Math.pow(1.06, Math.min(comboCount, 9));
            playTone(base, 0.14, 0.13, 'triangle', 0.11);
            playTone(base * 1.25, 0.22, 0.18, 'triangle', 0.11);
        }

        function playRadar() {
            if (isMuted) return;
            playTone(880, 0, 0.26, 'sine', 0.1, 1320);
            playTone(1320, 0.18, 0.28, 'sine', 0.09, 980);
        }

        function playVictory() {
            if (isMuted) return;
            const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
            const times = [0, 0.1, 0.2, 0.32, 0.46, 0.58];
            const durs = [0.11, 0.11, 0.12, 0.16, 0.12, 0.45];
            notes.forEach((n, i) => {
                playTone(n, times[i], durs[i], 'triangle', 0.14);
                playTone(n / 2, times[i], durs[i], 'sine', 0.08);
            });
        }

        function playPop() {
            if (isMuted) return;
            playTone(460, 0, 0.07, 'sine', 0.08, 720);
        }

        function startMusic() {
            if (isMusicPlaying || isMuted) return;
            ensureContext();
            isMusicPlaying = true;
            updateMusicButtonUI();

            musicTimer = setInterval(() => {
                if (isMuted || !isMusicPlaying) return;
                const m = melody[stepIndex % melody.length];
                const b = bassline[stepIndex % bassline.length];
                if (m > 0) playTone(m, 0, 0.16, 'triangle', 0.032);
                if (b > 0) playTone(b, 0, 0.2, 'sine', 0.028);
                stepIndex++;
            }, 220);
        }

        function stopMusic() {
            isMusicPlaying = false;
            if (musicTimer) {
                clearInterval(musicTimer);
                musicTimer = null;
            }
            updateMusicButtonUI();
        }

        function toggleSound() {
            isMuted = !isMuted;
            if (isMuted) {
                stopMusic();
            } else {
                ensureContext();
                playPop();
                startMusic();
            }
            updateMusicButtonUI();
            return !isMuted;
        }

        function updateMusicButtonUI() {
            const btn = document.getElementById('floating-music-btn');
            const iconOn = document.getElementById('icon-sound-on');
            const iconOff = document.getElementById('icon-sound-off');
            if (!btn) return;

            btn.classList.toggle('muted', isMuted);
            btn.classList.toggle('playing', !isMuted && isMusicPlaying);
            if (iconOn && iconOff) {
                iconOn.classList.toggle('hidden', isMuted);
                iconOff.classList.toggle('hidden', !isMuted);
            }
        }

        return {
            playOpen,
            playAlertBlip,
            playExplosion,
            playRadar,
            playVictory,
            playPop,
            startMusic,
            stopMusic,
            toggleSound,
            updateMusicButtonUI
        };
    })();

    // =========================================================================
    // MOTOR DE EXPLOSIONES ESTILO MECCHA CHAMELEON (#explosion-canvas)
    // =========================================================================
    const ExplosionFX = (() => {
        const canvas = document.getElementById('explosion-canvas');
        if (!canvas) return { trigger: () => {}, fireworks: () => {} };
        const ctx = canvas.getContext('2d');

        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        window.addEventListener('resize', () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        });

        const particles = [];
        const rings = [];
        const flashes = [];
        let animating = false;

        const RAINBOW = ['#22c55e', '#4ade80', '#06b6d4', '#facc15', '#f43f5e', '#8b5cf6', '#ffffff'];

        function startLoop() {
            if (animating) return;
            animating = true;
            requestAnimationFrame(loop);
        }

        function trigger(x, y, primaryColor = '#22c55e', accentColor = '#facc15', includeRagdoll = true) {
            const palette = [primaryColor, accentColor, '#ffffff', '#06b6d4', '#f43f5e', '#facc15'];

            // Flash central de impacto
            flashes.push({ x, y, radius: 18, maxRadius: 88, alpha: 1, color: '#ffffff' });
            flashes.push({ x, y, radius: 12, maxRadius: 64, alpha: 0.9, color: accentColor });

            // Ondas expansivas (shockwaves)
            rings.push({ x, y, radius: 10, maxRadius: 115, lineWidth: 9, alpha: 1, color: '#ffffff' });
            rings.push({ x, y, radius: 6, maxRadius: 155, lineWidth: 6, alpha: 0.95, color: primaryColor });
            rings.push({ x, y, radius: 4, maxRadius: 85, lineWidth: 4, alpha: 0.85, color: accentColor });

            // Gotas de pintura y chispas
            for (let i = 0; i < 42; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 2.8 + Math.random() * 10.5;
                particles.push({
                    kind: Math.random() > 0.35 ? 'paint' : 'star',
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - (1.8 + Math.random() * 3.5),
                    size: 4 + Math.random() * 8.5,
                    color: palette[Math.floor(Math.random() * palette.length)],
                    alpha: 1,
                    decay: 0.015 + Math.random() * 0.016,
                    gravity: 0.24 + Math.random() * 0.14,
                    rotation: Math.random() * Math.PI * 2,
                    rotSpeed: (Math.random() - 0.5) * 0.28
                });
            }

            // Piezas voladoras cómicas del muñeco blanco (cabeza, torso, brazos, piernas)
            if (includeRagdoll) {
                const parts = [
                    { shape: 'head', w: 15, h: 15 },
                    { shape: 'torso', w: 16, h: 22 },
                    { shape: 'limb', w: 7, h: 19 },
                    { shape: 'limb', w: 7, h: 19 },
                    { shape: 'limb', w: 7, h: 17 },
                    { shape: 'limb', w: 7, h: 17 }
                ];
                parts.forEach((part, idx) => {
                    const angle = (-Math.PI * 0.9) + (idx / parts.length) * Math.PI * 1.4 + (Math.random() - 0.5) * 0.4;
                    const speed = 5.5 + Math.random() * 6.5;
                    particles.push({
                        kind: 'mannequin',
                        shape: part.shape,
                        w: part.w,
                        h: part.h,
                        x,
                        y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed - 4.5,
                        color: idx % 2 === 0 ? '#ffffff' : primaryColor,
                        stroke: '#0f172a',
                        alpha: 1,
                        decay: 0.014,
                        gravity: 0.34,
                        rotation: Math.random() * Math.PI * 2,
                        rotSpeed: (Math.random() - 0.5) * 0.42
                    });
                });
            }

            startLoop();
        }

        function fireworks() {
            const bursts = [
                { x: width * 0.25, y: height * 0.3, delay: 0 },
                { x: width * 0.75, y: height * 0.28, delay: 180 },
                { x: width * 0.5, y: height * 0.22, delay: 360 },
                { x: width * 0.32, y: height * 0.52, delay: 560 },
                { x: width * 0.68, y: height * 0.48, delay: 740 }
            ];
            bursts.forEach((b, i) => {
                setTimeout(() => {
                    const c1 = RAINBOW[i % RAINBOW.length];
                    const c2 = RAINBOW[(i + 2) % RAINBOW.length];
                    trigger(b.x, b.y, c1, c2, false);
                }, b.delay);
            });
        }

        function drawStar(cx, cy, r) {
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const rad = i % 2 === 0 ? r : r * 0.45;
                const a = (i * Math.PI) / 4;
                if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
                else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();
        }

        function loop() {
            ctx.clearRect(0, 0, width, height);

            // Flashes
            for (let i = flashes.length - 1; i >= 0; i--) {
                const f = flashes[i];
                f.radius += (f.maxRadius - f.radius) * 0.28;
                f.alpha -= 0.085;
                if (f.alpha <= 0) {
                    flashes.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.globalAlpha = Math.max(0, f.alpha);
                ctx.fillStyle = f.color;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Shockwave rings
            for (let i = rings.length - 1; i >= 0; i--) {
                const r = rings[i];
                r.radius += (r.maxRadius - r.radius) * 0.18;
                r.lineWidth *= 0.92;
                r.alpha -= 0.045;
                if (r.alpha <= 0) {
                    rings.splice(i, 1);
                    continue;
                }
                ctx.save();
                ctx.globalAlpha = Math.max(0, r.alpha);
                ctx.strokeStyle = r.color;
                ctx.lineWidth = r.lineWidth;
                ctx.beginPath();
                ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            // Particles & tumbling mannequin pieces
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.vx *= 0.97;
                p.vy += p.gravity;
                p.x += p.vx;
                p.y += p.vy;
                p.rotation += p.rotSpeed;
                p.alpha -= p.decay;

                if (p.alpha <= 0 || p.y > height + 80) {
                    particles.splice(i, 1);
                    continue;
                }

                ctx.save();
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);

                if (p.kind === 'paint') {
                    ctx.fillStyle = p.color;
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, p.size, p.size * 0.72, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                } else if (p.kind === 'star') {
                    ctx.fillStyle = p.color;
                    drawStar(0, 0, p.size);
                } else if (p.kind === 'mannequin') {
                    ctx.fillStyle = p.color;
                    ctx.strokeStyle = p.stroke;
                    ctx.lineWidth = 2.2;
                    if (p.shape === 'head') {
                        ctx.beginPath();
                        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.stroke();
                    } else {
                        const rw = p.w;
                        const rh = p.h;
                        const rad = Math.min(rw, rh) / 2.2;
                        ctx.beginPath();
                        ctx.roundRect(-rw / 2, -rh / 2, rw, rh, rad);
                        ctx.fill();
                        ctx.stroke();
                    }
                }
                ctx.restore();
            }

            if (particles.length > 0 || rings.length > 0 || flashes.length > 0) {
                requestAnimationFrame(loop);
            } else {
                animating = false;
            }
        }

        return { trigger, fireworks };
    })();

    // =========================================================================
    // PARTÍCULAS DE FONDO AMBIENTALES (#particle-canvas)
    // =========================================================================
    function initAmbientParticles() {
        const canvas = document.getElementById('particle-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        window.addEventListener('resize', () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        });

        const colors = [
            'rgba(34, 197, 94, ',
            'rgba(6, 182, 212, ',
            'rgba(250, 204, 21, ',
            'rgba(244, 63, 94, ',
            'rgba(139, 92, 246, '
        ];

        const count = width < 768 ? 18 : 28;
        const drops = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 3 + Math.random() * 5,
            color: colors[Math.floor(Math.random() * colors.length)],
            alpha: 0.14 + Math.random() * 0.18,
            vy: -(0.18 + Math.random() * 0.3),
            vx: (Math.random() - 0.5) * 0.22,
            phase: Math.random() * Math.PI * 2
        }));

        function render() {
            ctx.clearRect(0, 0, width, height);
            drops.forEach((d) => {
                d.phase += 0.015;
                d.y += d.vy;
                d.x += d.vx + Math.sin(d.phase) * 0.25;

                if (d.y < -16) {
                    d.y = height + 16;
                    d.x = Math.random() * width;
                }
                if (d.x < -16) d.x = width + 16;
                if (d.x > width + 16) d.x = -16;

                ctx.beginPath();
                ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
                ctx.fillStyle = `${d.color}${d.alpha})`;
                ctx.fill();
            });
            requestAnimationFrame(render);
        }

        render();
    }

    // =========================================================================
    // JUEGO INTERACTIVO: 9 CAMALEONES ESCONDIDOS QUE EXPLOTAN AL TOCARLOS
    // =========================================================================
    const ChameleonGame = (() => {
        const chameleons = Array.from(document.querySelectorAll('.hidden-chameleon'));
        const total = chameleons.length;
        const foundSet = new Set();
        let shiverInterval = null;

        const hudFoundEl = document.getElementById('hud-found');
        const hudTotalEl = document.getElementById('hud-total');
        const hudFillEl = document.getElementById('hud-progress-fill');
        const hudCountWrap = document.querySelector('.hud-count');

        if (hudTotalEl) hudTotalEl.textContent = String(total);

        function updateHUD() {
            const count = foundSet.size;
            if (hudFoundEl) hudFoundEl.textContent = String(count);
            if (hudFillEl) {
                hudFillEl.style.width = `${Math.round((count / total) * 100)}%`;
            }
            if (hudCountWrap) {
                hudCountWrap.classList.remove('pop');
                void hudCountWrap.offsetWidth;
                hudCountWrap.classList.add('pop');
            }
        }

        function spawnCallout(x, y, text, color) {
            const el = document.createElement('div');
            el.className = 'boom-callout';
            el.textContent = text;
            el.style.left = `${x}px`;
            el.style.top = `${y}px`;
            el.style.background = color;
            document.body.appendChild(el);
            setTimeout(() => el.remove(), 980);
        }

        function leavePaintSplat(chameleonEl, color) {
            const parent = chameleonEl.offsetParent;
            if (!parent) return;

            const splat = document.createElement('div');
            splat.className = 'paint-splat-mark';
            const leftPct = ((chameleonEl.offsetLeft + chameleonEl.offsetWidth / 2) / Math.max(1, parent.offsetWidth)) * 100;
            const topPct = ((chameleonEl.offsetTop + chameleonEl.offsetHeight / 2) / Math.max(1, parent.offsetHeight)) * 100;
            splat.style.left = `${leftPct}%`;
            splat.style.top = `${topPct}%`;
            splat.innerHTML = `
                <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M40 12C45 12 46 22 52 21C58 20 67 16 68 23C69 30 59 34 61 40C63 46 72 52 65 57C58 62 53 53 47 57C41 61 43 71 36 70C29 69 31 58 25 56C19 54 12 60 11 52C10 44 21 44 21 37C21 30 10 26 16 20C22 14 27 25 33 22C37 20 35 12 40 12Z"
                        fill="${color}" stroke="#0f172a" stroke-width="2.5" />
                    <circle cx="15" cy="14" r="4" fill="${color}" stroke="#0f172a" stroke-width="2" />
                    <circle cx="71" cy="39" r="3.5" fill="${color}" stroke="#0f172a" stroke-width="2" />
                    <circle cx="62" cy="68" r="4.5" fill="${color}" stroke="#0f172a" stroke-width="2" />
                </svg>
            `;
            parent.appendChild(splat);
        }

        function catchChameleon(btn) {
            const id = btn.dataset.chameleonId;
            if (foundSet.has(id) || btn.classList.contains('caught-flash')) return;

            btn.classList.remove('radar-pinged', 'nervous-shiver');
            btn.classList.add('caught-flash');
            GameAudio.playAlertBlip();

            const rect = btn.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const primaryColor = btn.dataset.camoColor || '#22c55e';
            const accentColor = btn.dataset.camoAccent || '#facc15';
            const callouts = (btn.dataset.callouts || '¡BOOM!|¡ATRAPADO!').split('|');
            const label = callouts[Math.floor(Math.random() * callouts.length)];

            // Phase 2: ¡EXPLOSIÓN! tras 155ms de susto estilo juego
            setTimeout(() => {
                foundSet.add(id);
                btn.classList.remove('caught-flash');
                btn.classList.add('exploded');

                // Micro screen shake
                document.body.classList.remove('screen-shake');
                void document.body.offsetWidth;
                document.body.classList.add('screen-shake');

                // Partículas + ragdoll + mancha de pintura + callout + audio
                ExplosionFX.trigger(cx, cy, primaryColor, accentColor, true);
                leavePaintSplat(btn, primaryColor);
                spawnCallout(cx, cy - 18, label, primaryColor === '#facc15' ? '#f43f5e' : primaryColor);
                GameAudio.playExplosion(foundSet.size);
                updateHUD();

                const remaining = total - foundSet.size;
                if (remaining > 0) {
                    showToast(`💥 ¡Atrapaste ${foundSet.size} de ${total}! Faltan ${remaining} escondidos.`);
                } else {
                    setTimeout(() => triggerVictory(), 520);
                }
            }, 155);
        }

        function triggerVictory() {
            GameAudio.playVictory();
            ExplosionFX.fireworks();
            const modal = document.getElementById('modal-victory');
            if (modal) modal.classList.add('open');
        }

        function useRadarHint() {
            const remaining = chameleons.filter((c) => !foundSet.has(c.dataset.chameleonId));
            if (remaining.length === 0) {
                showToast('🏆 ¡Ya encontraste a todos los camaleones! Tocá 🔄 para esconderlos de nuevo.');
                return;
            }

            // Efecto de onda radar
            const wave = document.getElementById('radar-wave');
            if (wave) {
                wave.classList.remove('active');
                void wave.offsetWidth;
                wave.classList.add('active');
            }
            GameAudio.playRadar();

            const target = remaining[Math.floor(Math.random() * remaining.length)];
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });

            setTimeout(() => {
                target.classList.remove('radar-pinged');
                void target.offsetWidth;
                target.classList.add('radar-pinged');
                showToast('📡 ¡Radar detectó un camaleón camuflado por acá!');
                setTimeout(() => target.classList.remove('radar-pinged'), 2400);
            }, 380);
        }

        function resetAll() {
            foundSet.clear();
            document.querySelectorAll('.paint-splat-mark').forEach((m) => m.remove());
            chameleons.forEach((btn) => {
                btn.classList.remove('exploded', 'caught-flash', 'radar-pinged', 'nervous-shiver');
            });
            updateHUD();
            GameAudio.playOpen();
            showToast('🦎 ¡Los 9 camaleones se volvieron a esconder! ¡A buscarlos!');
        }

        function startRandomShivers() {
            if (shiverInterval) clearInterval(shiverInterval);
            shiverInterval = setInterval(() => {
                const remaining = chameleons.filter(
                    (c) => !foundSet.has(c.dataset.chameleonId) && !c.classList.contains('caught-flash')
                );
                if (remaining.length === 0) return;
                const pick = remaining[Math.floor(Math.random() * remaining.length)];
                pick.classList.add('nervous-shiver');
                setTimeout(() => pick.classList.remove('nervous-shiver'), 600);
            }, 5200);
        }

        function init() {
            chameleons.forEach((btn) => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    catchChameleon(btn);
                });
            });

            const radarBtn = document.getElementById('btn-radar');
            if (radarBtn) radarBtn.addEventListener('click', useRadarHint);

            const resetTop = document.getElementById('btn-reset-top');
            if (resetTop) resetTop.addEventListener('click', resetAll);

            const resetFooter = document.getElementById('btn-reset-footer');
            if (resetFooter) {
                resetFooter.addEventListener('click', () => {
                    resetAll();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                });
            }

            updateHUD();
            startRandomShivers();
        }

        return { init, resetAll };
    })();

    // =========================================================================
    // SINCRONIZAR DATOS DE EVENT_CONFIG EN LA PÁGINA
    // =========================================================================
    function applyEventConfig() {
        const setText = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setText('display-date', EVENT_CONFIG.dateDisplay);
        setText('display-hours-top', `${EVENT_CONFIG.startTimeDisplay} a ${EVENT_CONFIG.endTimeDisplay}`);
        setText('display-venue-name', EVENT_CONFIG.venueName);
        setText('display-time-start', EVENT_CONFIG.startTimeDisplay);
        setText('display-time-end', EVENT_CONFIG.endTimeDisplay);

        const addrEl = document.getElementById('display-address');
        if (addrEl) {
            addrEl.innerHTML = `${EVENT_CONFIG.venueAddressLine1}<br>${EVENT_CONFIG.venueAddressLine2}`;
        }

        const mapsBtn = document.getElementById('btn-maps-link');
        if (mapsBtn) mapsBtn.href = EVENT_CONFIG.googleMapsUrl;
    }

    // =========================================================================
    // CUENTA REGRESIVA & GOOGLE CALENDAR
    // =========================================================================
    function initCountdown() {
        const daysEl = document.getElementById('cd-days');
        const hoursEl = document.getElementById('cd-hours');
        const minutesEl = document.getElementById('cd-minutes');
        const secondsEl = document.getElementById('cd-seconds');
        if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

        let targetDate = new Date(EVENT_CONFIG.eventDateISO);
        const now = new Date();
        if (targetDate.getTime() <= now.getTime()) {
            targetDate.setFullYear(now.getFullYear() + 1);
        }
        const targetTime = targetDate.getTime();

        function tick() {
            const diff = targetTime - Date.now();
            if (diff <= 0) {
                daysEl.textContent = '00';
                hoursEl.textContent = '00';
                minutesEl.textContent = '00';
                secondsEl.textContent = '00';
                return;
            }
            const d = Math.floor(diff / (1000 * 60 * 60 * 24));
            const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const m = Math.floor((diff / (1000 * 60)) % 60);
            const s = Math.floor((diff / 1000) % 60);

            daysEl.textContent = String(d).padStart(2, '0');
            hoursEl.textContent = String(h).padStart(2, '0');
            minutesEl.textContent = String(m).padStart(2, '0');
            secondsEl.textContent = String(s).padStart(2, '0');
        }

        tick();
        setInterval(tick, 1000);
    }

    function addToGoogleCalendar() {
        GameAudio.playPop();
        const formatGCal = (iso) => iso.replace(/[-:]/g, '');
        const start = formatGCal(EVENT_CONFIG.eventDateISO);
        const end = formatGCal(EVENT_CONFIG.eventEndISO);
        const title = `Cumple de ${EVENT_CONFIG.childName} (${EVENT_CONFIG.age} años) - Meccha Chameleon`;
        const details = `¡Festejamos los ${EVENT_CONFIG.age} años de ${EVENT_CONFIG.childName}! Horario: ${EVENT_CONFIG.startTimeDisplay} a ${EVENT_CONFIG.endTimeDisplay}.`;
        const location = `${EVENT_CONFIG.venueName}, ${EVENT_CONFIG.venueAddressLine1}`;

        const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${start}/${end}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(location)}`;
        window.open(url, '_blank', 'noopener');
        showToast('📅 Abriendo Google Calendar...');
    }

    // =========================================================================
    // FORMULARIO RSVP MULTI-INVITADO (WHATSAPP)
    // =========================================================================
    function setupRSVPForm() {
        const form = document.getElementById('rsvp-form');
        const container = document.getElementById('guests-container');
        const addBtn = document.getElementById('btn-add-guest');
        if (!form || !container) return;

        let guestCounter = 1;

        function renumberGuests() {
            const blocks = container.querySelectorAll('.guest-card-block');
            blocks.forEach((block, idx) => {
                const badge = block.querySelector('.guest-card-badge');
                if (badge) badge.textContent = `JUGADOR #${idx + 1}`;
            });
        }

        if (addBtn) {
            addBtn.addEventListener('click', () => {
                GameAudio.playPop();
                guestCounter++;
                const idx = guestCounter;
                const card = document.createElement('div');
                card.className = 'guest-card-block';
                card.dataset.guestIndex = String(idx);
                card.innerHTML = `
                    <div class="guest-card-header">
                        <span class="guest-card-badge">JUGADOR #${container.children.length + 1}</span>
                        <button type="button" class="btn-remove-guest">✕ Quitar</button>
                    </div>
                    <div class="form-group attendance-group">
                        <label class="form-label">¿PODÉS VENIR AL CUMPLE DE MILO?</label>
                        <div class="attendance-radios">
                            <div class="radio-pill">
                                <input type="radio" id="guest-${idx}-yes" name="guest-${idx}-attendance" value="SI" checked>
                                <label for="guest-${idx}-yes" class="radio-pill-label">Sí, asistiré</label>
                            </div>
                            <div class="radio-pill">
                                <input type="radio" id="guest-${idx}-no" name="guest-${idx}-attendance" value="NO">
                                <label for="guest-${idx}-no" class="radio-pill-label">No podré ir</label>
                            </div>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="guest-${idx}-name" class="form-label">NOMBRE DEL INVITADO *</label>
                        <input type="text" id="guest-${idx}-name" class="form-input guest-name-input"
                            placeholder="Ej: Sofía Gómez" required>
                    </div>
                    <div class="form-group guest-msg-group">
                        <label for="guest-${idx}-message" class="form-label">MENSAJE PARA MILO (O ALERGIAS / NOTA)</label>
                        <textarea id="guest-${idx}-message" class="form-textarea guest-msg-input"
                            placeholder="Ej: ¡Feliz cumple Milo!"></textarea>
                    </div>
                `;

                const removeBtn = card.querySelector('.btn-remove-guest');
                removeBtn.addEventListener('click', () => {
                    GameAudio.playPop();
                    card.remove();
                    renumberGuests();
                });

                container.appendChild(card);
                renumberGuests();
                const input = card.querySelector('.guest-name-input');
                if (input) input.focus();
            });
        }

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const blocks = container.querySelectorAll('.guest-card-block');
            const guests = [];
            let hasEmpty = false;

            blocks.forEach((block) => {
                const nameInput = block.querySelector('.guest-name-input');
                const name = nameInput ? nameInput.value.trim() : '';
                const yesRadio = block.querySelector('input[type="radio"][value="SI"]');
                const attending = yesRadio ? yesRadio.checked : true;
                const msgInput = block.querySelector('.guest-msg-input');
                const message = msgInput ? msgInput.value.trim() : '';

                if (!name) {
                    hasEmpty = true;
                    if (nameInput) nameInput.focus();
                } else {
                    guests.push({ name, attending, message });
                }
            });

            if (hasEmpty || guests.length === 0) {
                showToast('⚠️ Por favor completá el nombre de todos los invitados.');
                return;
            }

            let text = `*CONFIRMACIÓN - CUMPLE ${EVENT_CONFIG.age} AÑOS DE ${EVENT_CONFIG.childName.toUpperCase()} (MECCHA CHAMELEON)* 🦎💥\n` +
                `----------------------------------------\n`;

            guests.forEach((g, idx) => {
                text += `🎮 *Invitado #${idx + 1}:* ${g.name}\n`;
                text += g.attending
                    ? `✅ *Asistencia:* ¡SÍ, VOY A JUGAR!\n`
                    : `❌ *Asistencia:* NO PODRÉ ASISTIR\n`;
                if (g.message) {
                    text += `💌 *Mensaje:* "${g.message}"\n`;
                }
                text += `----------------------------------------\n`;
            });

            // Explosión festiva al confirmar
            ExplosionFX.fireworks();
            GameAudio.playOpen();

            const waUrl = `https://api.whatsapp.com/send?phone=${EVENT_CONFIG.phoneWhatsApp}&text=${encodeURIComponent(text.trim())}`;
            showToast('📲 ¡Genial! Abriendo WhatsApp para confirmar...');
            setTimeout(() => {
                window.open(waUrl, '_blank', 'noopener');
            }, 650);
        });
    }

    // =========================================================================
    // ENVELOPE, MODALES, SCROLL REVEAL & TOAST
    // =========================================================================
    let toastTimer = null;
    function showToast(message) {
        const toast = document.getElementById('toast-notification');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 3200);
    }

    function setupScrollReveal() {
        const elements = document.querySelectorAll('.reveal-on-scroll');
        if (!('IntersectionObserver' in window)) {
            elements.forEach((el) => el.classList.add('revealed'));
            return;
        }
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('revealed');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.1 }
        );
        elements.forEach((el) => observer.observe(el));
    }

    function setupEnvelopeAndModals() {
        const overlay = document.getElementById('envelope-overlay');
        const openBtn = document.getElementById('btn-open-envelope');
        const hud = document.getElementById('seeker-hud');

        if (openBtn && overlay) {
            openBtn.addEventListener('click', () => {
                const rect = openBtn.getBoundingClientRect();
                ExplosionFX.trigger(rect.left + rect.width / 2, rect.top + rect.height / 2, '#22c55e', '#facc15', false);
                GameAudio.playOpen();
                GameAudio.startMusic();
                overlay.classList.add('opened');
                if (hud) hud.classList.add('visible');
                setTimeout(() => {
                    showToast('👀 ¡Buscá los 9 camaleones escondidos y tocalos para hacerlos explotar!');
                }, 650);
            });
        }

        const victoryModal = document.getElementById('modal-victory');
        const closeVictory = document.getElementById('btn-close-victory');
        const rsvpJump = document.getElementById('btn-victory-rsvp');
        const replayBtn = document.getElementById('btn-victory-replay');

        const closeModal = () => victoryModal && victoryModal.classList.remove('open');
        if (closeVictory) closeVictory.addEventListener('click', closeModal);
        if (victoryModal) {
            victoryModal.addEventListener('click', (e) => {
                if (e.target === victoryModal) closeModal();
            });
        }
        if (rsvpJump) {
            rsvpJump.addEventListener('click', () => {
                closeModal();
                const sec = document.getElementById('sec-rsvp');
                if (sec) sec.scrollIntoView({ behavior: 'smooth' });
            });
        }
        if (replayBtn) {
            replayBtn.addEventListener('click', () => {
                closeModal();
                ChameleonGame.resetAll();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

        const musicBtn = document.getElementById('floating-music-btn');
        if (musicBtn) {
            musicBtn.addEventListener('click', () => {
                const enabled = GameAudio.toggleSound();
                showToast(enabled ? '🔊 Sonido y música activados' : '🔇 Sonido silenciado');
            });
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        applyEventConfig();
        initAmbientParticles();
        initCountdown();
        ChameleonGame.init();
        setupRSVPForm();
        setupScrollReveal();
        setupEnvelopeAndModals();

        const btnGCal = document.getElementById('btn-add-gcal');
        if (btnGCal) btnGCal.addEventListener('click', addToGoogleCalendar);
    });
})();
