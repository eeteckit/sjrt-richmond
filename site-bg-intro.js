(function () {
    const INTRO_SRC = './Galeria/videos/logo-intro.mp4';
    const LOOP_SRC = './Galeria/videos/bg-loop.mp4';

    function injectStyles() {
        if (document.getElementById('sjrt-bg-intro-styles')) return;
        const style = document.createElement('style');
        style.id = 'sjrt-bg-intro-styles';
        style.textContent = `
            #hero-section {
                position: relative;
                overflow: hidden;
            }

            /* Static inside the Hero section only (does NOT follow scroll or appear on other pages) */
            #siteBgStage {
                position: absolute;
                inset: 0;
                z-index: 0;
                pointer-events: none;
                overflow: hidden;
                background: #fbf7f0;
            }

            .bg-stage-layer {
                position: absolute;
                inset: 0;
                opacity: 0;
                transition: opacity 1.1s ease-in-out;
                will-change: opacity;
            }

            .bg-stage-layer.is-visible {
                opacity: 1;
            }

            /* Stage 1: Logo Intro positioned toward the right side of the Hero */
            #bgIntroLayer {
                background: #05080b;
            }

            #bgIntroVideo {
                position: absolute;
                top: 0;
                right: 0;
                width: 100%;
                height: 100%;
                object-fit: cover;
                object-position: 75% center;
            }

            @media (min-width: 1024px) {
                #bgIntroVideo {
                    width: 68%;
                    right: 0;
                    left: auto;
                    object-position: center center;
                    -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 100%);
                    mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 100%);
                }
            }

            /* Stage 2: Action Loop positioned on the right side of the Hero */
            #bgLoopMainVideo {
                position: absolute;
                top: 0;
                right: 0;
                width: 100%;
                height: 100%;
                object-fit: cover;
                object-position: center 25%;
                opacity: 0.85;
            }

            @media (min-width: 1024px) {
                #bgLoopMainVideo {
                    width: 52%;
                    right: 0;
                    left: auto;
                    object-fit: cover;
                    object-position: center 20%;
                    -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,1) 28%, rgba(0,0,0,1) 100%);
                    mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,1) 28%, rgba(0,0,0,1) 100%);
                }
            }

            /* Warm Veil keeping left-side headline crisp and peaceful */
            #bgStageVeil {
                position: absolute;
                inset: 0;
                background: linear-gradient(
                    90deg,
                    rgba(251, 247, 240, 0.96) 0%,
                    rgba(251, 247, 240, 0.86) 44%,
                    rgba(251, 247, 240, 0.30) 76%,
                    rgba(251, 247, 240, 0.18) 100%
                );
                transition: background 1.1s ease-in-out;
            }

            /* During Logo Intro: keep left side readable while right side shows the intro vividly */
            #hero-section.bg-intro-active #bgStageVeil {
                background: linear-gradient(
                    90deg,
                    rgba(8, 14, 18, 0.92) 0%,
                    rgba(8, 14, 18, 0.68) 42%,
                    rgba(8, 14, 18, 0.16) 72%,
                    rgba(8, 14, 18, 0.08) 100%
                );
            }

            #hero-section.bg-intro-active h1,
            #hero-section.bg-intro-active h1 .text-white {
                color: #fffdf9 !important;
                transition: color 0.8s ease;
            }

            #hero-section.bg-intro-active p {
                color: rgba(251, 247, 240, 0.88) !important;
                transition: color 0.8s ease;
            }

            #hero-section.bg-intro-active .neon-glow-text {
                color: #38e2ee !important;
                text-shadow: 0 0 20px rgba(56, 226, 238, 0.5) !important;
            }

            #hero-section.bg-intro-active #heroRoutinesBtn {
                color: #fffdf9 !important;
                border-color: rgba(56, 226, 238, 0.65) !important;
                background-color: rgba(8, 22, 28, 0.45) !important;
            }

            /* Subtle controls inside Hero bottom-right */
            #bgVideoControls {
                position: absolute;
                right: 1.25rem;
                bottom: 1.25rem;
                z-index: 20;
                display: inline-flex;
                align-items: center;
                gap: 0.35rem;
                padding: 0.35rem 0.55rem;
                border-radius: 9999px;
                background: rgba(251, 247, 240, 0.90);
                border: 1px solid rgba(8, 145, 178, 0.32);
                box-shadow: 0 6px 20px rgba(15, 20, 25, 0.14);
                backdrop-filter: blur(8px);
            }

            #bgVideoControls button {
                display: inline-flex;
                align-items: center;
                gap: 0.25rem;
                padding: 0.25rem 0.55rem;
                border-radius: 9999px;
                font-family: 'Space Grotesk', sans-serif;
                font-size: 10px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.08em;
                color: #0f1419;
                background: transparent;
                border: none;
                cursor: pointer;
                transition: background-color 0.2s ease, color 0.2s ease;
            }

            #bgVideoControls button:hover {
                background: rgba(8, 145, 178, 0.14);
                color: #0891b2;
            }

            #bgVideoControls .material-symbols-outlined {
                font-size: 15px;
            }
        `;
        document.head.appendChild(style);
    }

    function initHeroBackgroundIntro() {
        const hero = document.getElementById('hero-section');
        if (!hero || document.getElementById('siteBgStage')) return;

        const stage = document.createElement('div');
        stage.id = 'siteBgStage';
        stage.setAttribute('aria-hidden', 'true');

        stage.innerHTML = `
            <div id="bgLoopLayer" class="bg-stage-layer">
                <video id="bgLoopMainVideo" muted loop playsinline preload="auto">
                    <source src="${LOOP_SRC}" type="video/mp4">
                </video>
            </div>
            <div id="bgIntroLayer" class="bg-stage-layer">
                <video id="bgIntroVideo" muted playsinline preload="auto">
                    <source src="${INTRO_SRC}" type="video/mp4">
                </video>
            </div>
            <div id="bgStageVeil"></div>
        `;
        hero.insertBefore(stage, hero.firstChild);

        const controls = document.createElement('div');
        controls.id = 'bgVideoControls';
        controls.innerHTML = `
            <button type="button" id="bgReplayIntroBtn" title="Replay Logo Intro">
                <span class="material-symbols-outlined">replay</span>
                <span class="hidden sm:inline">Intro</span>
            </button>
            <button type="button" id="bgTogglePlayBtn" title="Pause / Play Background">
                <span class="material-symbols-outlined" id="bgToggleIcon">pause</span>
            </button>
        `;
        hero.appendChild(controls);

        const introLayer = document.getElementById('bgIntroLayer');
        const loopLayer = document.getElementById('bgLoopLayer');
        const introVideo = document.getElementById('bgIntroVideo');
        const loopMain = document.getElementById('bgLoopMainVideo');
        const replayBtn = document.getElementById('bgReplayIntroBtn');
        const toggleBtn = document.getElementById('bgTogglePlayBtn');
        const toggleIcon = document.getElementById('bgToggleIcon');

        let mode = 'intro';
        let isPaused = false;
        let hasTransitioned = false;

        function transitionToLoop() {
            if (hasTransitioned && mode === 'loop') return;
            hasTransitioned = true;
            mode = 'loop';
            loopLayer.classList.add('is-visible');
            if (!isPaused) {
                loopMain.play().catch(() => {});
            }
            introLayer.classList.remove('is-visible');
            hero.classList.remove('bg-intro-active');
            setTimeout(() => {
                if (mode === 'loop') {
                    introVideo.pause();
                }
            }, 1150);
        }

        function startIntroSequence() {
            hasTransitioned = false;
            mode = 'intro';
            isPaused = false;
            toggleIcon.textContent = 'pause';
            hero.classList.add('bg-intro-active');
            loopLayer.classList.remove('is-visible');
            introLayer.classList.add('is-visible');
            introVideo.currentTime = 0;
            const p = introVideo.play();
            if (p && typeof p.catch === 'function') {
                p.catch(transitionToLoop);
            }
        }

        introVideo.addEventListener('timeupdate', () => {
            if (mode === 'intro' && introVideo.duration && introVideo.currentTime >= introVideo.duration - 0.7) {
                transitionToLoop();
            }
        });
        introVideo.addEventListener('ended', transitionToLoop);
        introVideo.addEventListener('error', transitionToLoop);

        replayBtn.addEventListener('click', startIntroSequence);

        toggleBtn.addEventListener('click', () => {
            isPaused = !isPaused;
            toggleIcon.textContent = isPaused ? 'play_arrow' : 'pause';
            if (isPaused) {
                introVideo.pause();
                loopMain.pause();
            } else if (mode === 'intro') {
                introVideo.play().catch(() => {});
            } else {
                loopMain.play().catch(() => {});
            }
        });

        startIntroSequence();
    }

    injectStyles();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initHeroBackgroundIntro);
    } else {
        initHeroBackgroundIntro();
    }
})();
