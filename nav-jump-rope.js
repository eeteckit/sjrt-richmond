(function () {
    const ANIMATION_TOTAL_MS = 3000;
    const STORAGE_KEY_START = 'sjrt_nav_rope_start';
    const STORAGE_KEY_HREF = 'sjrt_nav_rope_href';

    function injectStyles() {
        if (document.getElementById('sjrt-nav-rope-styles')) return;
        const style = document.createElement('style');
        style.id = 'sjrt-nav-rope-styles';
        style.textContent = `
            :root {
                --rope-color: #f97316;
                --rope-handle-color: #1c1f24;
                --rope-ferrule-color: #94a3b8;
            }

            nav .rope-wrap {
                position: relative;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                vertical-align: middle;
            }

            nav .rope-word {
                position: relative;
                z-index: 2;
                display: inline-block;
                transform-origin: center bottom;
                will-change: transform;
            }

            nav .rope-svg-wrap {
                position: absolute;
                left: -12px;
                right: -12px;
                top: -10px;
                bottom: -10px;
                pointer-events: none;
                opacity: 0;
                z-index: 3;
                transition: opacity 100ms ease;
                overflow: visible;
            }

            nav .rope-svg {
                width: 100%;
                height: 100%;
                overflow: visible;
            }

            nav .rope-arc {
                fill: none;
                stroke: var(--rope-color);
                stroke-width: 2.2;
                stroke-linecap: round;
                transform-box: fill-box;
                transform-origin: center center;
                filter: drop-shadow(0 0 4px var(--rope-color));
            }

            nav .rope-handle-left,
            nav .rope-handle-right {
                transform-box: fill-box;
            }

            nav .rope-handle-left {
                transform-origin: right center;
            }

            nav .rope-handle-right {
                transform-origin: left center;
            }

            nav .rope-shadow {
                position: absolute;
                left: 8%;
                right: 8%;
                bottom: -4px;
                height: 4px;
                border-radius: 9999px;
                background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0) 75%);
                pointer-events: none;
                opacity: 0;
                z-index: 1;
                transform-origin: center center;
                will-change: transform, opacity;
            }

            /* Active Jump Rope Animation ONLY on the selected link (6 jumps x 0.5s = 3000ms) */
            nav a.is-jumping .rope-svg-wrap {
                opacity: 1;
                animation: ropeZFlip 0.5s linear 6;
            }

            nav a.is-jumping .rope-arc {
                animation: ropeSwing 0.5s ease-in-out 6;
            }

            nav a.is-jumping .rope-handle-left {
                animation: handlePivotLeft 0.5s ease-in-out 6;
            }

            nav a.is-jumping .rope-handle-right {
                animation: handlePivotRight 0.5s ease-in-out 6;
            }

            nav a.is-jumping .rope-word {
                animation: wordJumpSquash 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97) 6;
            }

            nav a.is-jumping .rope-shadow {
                animation: shadowBounce 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97) 6;
            }

            @keyframes wordJumpSquash {
                0%   { transform: translateY(0) scaleX(1.07) scaleY(0.91); }
                15%  { transform: translateY(-3px) scaleX(0.96) scaleY(1.05); }
                50%  { transform: translateY(-7px) scaleX(0.95) scaleY(1.07); }
                85%  { transform: translateY(-2px) scaleX(0.97) scaleY(1.03); }
                100% { transform: translateY(0) scaleX(1.07) scaleY(0.91); }
            }

            @keyframes shadowBounce {
                0%   { opacity: 0.78; transform: scaleX(1.1) scaleY(1); }
                50%  { opacity: 0.3; transform: scaleX(0.55) scaleY(0.65); }
                100% { opacity: 0.78; transform: scaleX(1.1) scaleY(1); }
            }

            @keyframes ropeSwing {
                0%   { transform: scaleY(1); }
                25%  { transform: scaleY(0.05); }
                50%  { transform: scaleY(-1); }
                75%  { transform: scaleY(0.05); }
                100% { transform: scaleY(1); }
            }

            @keyframes ropeZFlip {
                0%, 24%   { z-index: 3; }
                25%, 74%  { z-index: 1; }
                75%, 100% { z-index: 3; }
            }

            @keyframes handlePivotLeft {
                0%, 100% { transform: rotate(-8deg); }
                50%      { transform: rotate(8deg); }
            }

            @keyframes handlePivotRight {
                0%, 100% { transform: rotate(8deg); }
                50%      { transform: rotate(-8deg); }
            }
        `;
        document.head.appendChild(style);
    }

    function createRopeSvg() {
        const ns = 'http://www.w3.org/2000/svg';
        const wrap = document.createElement('span');
        wrap.className = 'rope-svg-wrap';
        wrap.setAttribute('aria-hidden', 'true');

        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'rope-svg');
        svg.setAttribute('viewBox', '0 0 120 40');
        svg.setAttribute('preserveAspectRatio', 'none');

        // Tight vertical oval rope centered at y=20
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('class', 'rope-arc');
        path.setAttribute('d', 'M 12 20 Q 60 39 108 20');
        svg.appendChild(path);

        // Compact left handle (matte dark cylinder + subtle metallic ferrule)
        const leftG = document.createElementNS(ns, 'g');
        leftG.setAttribute('class', 'rope-handle-left');
        const leftBody = document.createElementNS(ns, 'rect');
        leftBody.setAttribute('x', '2');
        leftBody.setAttribute('y', '18');
        leftBody.setAttribute('width', '7.2');
        leftBody.setAttribute('height', '4');
        leftBody.setAttribute('rx', '1.6');
        leftBody.setAttribute('fill', 'var(--rope-handle-color)');
        leftBody.setAttribute('stroke', '#334155');
        leftBody.setAttribute('stroke-width', '0.55');
        const leftFerrule = document.createElementNS(ns, 'rect');
        leftFerrule.setAttribute('x', '9.2');
        leftFerrule.setAttribute('y', '18.6');
        leftFerrule.setAttribute('width', '2.8');
        leftFerrule.setAttribute('height', '2.8');
        leftFerrule.setAttribute('rx', '0.6');
        leftFerrule.setAttribute('fill', 'var(--rope-ferrule-color)');
        leftG.appendChild(leftBody);
        leftG.appendChild(leftFerrule);
        svg.appendChild(leftG);

        // Compact right handle (matte dark cylinder + subtle metallic ferrule)
        const rightG = document.createElementNS(ns, 'g');
        rightG.setAttribute('class', 'rope-handle-right');
        const rightFerrule = document.createElementNS(ns, 'rect');
        rightFerrule.setAttribute('x', '108');
        rightFerrule.setAttribute('y', '18.6');
        rightFerrule.setAttribute('width', '2.8');
        rightFerrule.setAttribute('height', '2.8');
        rightFerrule.setAttribute('rx', '0.6');
        rightFerrule.setAttribute('fill', 'var(--rope-ferrule-color)');
        const rightBody = document.createElementNS(ns, 'rect');
        rightBody.setAttribute('x', '110.8');
        rightBody.setAttribute('y', '18');
        rightBody.setAttribute('width', '7.2');
        rightBody.setAttribute('height', '4');
        rightBody.setAttribute('rx', '1.6');
        rightBody.setAttribute('fill', 'var(--rope-handle-color)');
        rightBody.setAttribute('stroke', '#334155');
        rightBody.setAttribute('stroke-width', '0.55');
        rightG.appendChild(rightFerrule);
        rightG.appendChild(rightBody);
        svg.appendChild(rightG);

        wrap.appendChild(svg);
        return wrap;
    }

    function enhanceNav() {
        const nav = document.querySelector('nav');
        if (!nav) return;

        const links = Array.from(nav.querySelectorAll('a')).filter((link) => !link.querySelector('img') && link.textContent.trim() !== '');
        links.forEach((link) => {
            if (link.querySelector('.rope-wrap')) return;
            const text = link.textContent.trim();
            link.textContent = '';

            const ropeWrap = document.createElement('span');
            ropeWrap.className = 'rope-wrap';

            const wordSpan = document.createElement('span');
            wordSpan.className = 'rope-word';
            wordSpan.textContent = text;

            const shadowSpan = document.createElement('span');
            shadowSpan.className = 'rope-shadow';
            shadowSpan.setAttribute('aria-hidden', 'true');

            ropeWrap.appendChild(wordSpan);
            ropeWrap.appendChild(shadowSpan);
            ropeWrap.appendChild(createRopeSvg());
            link.appendChild(ropeWrap);
        });

        let stopTimer = null;

        function triggerJumpOnLink(targetLink, durationMs) {
            if (!targetLink) return;
            if (stopTimer) {
                clearTimeout(stopTimer);
                stopTimer = null;
            }
            links.forEach((l) => l.classList.remove('is-jumping'));
            void targetLink.offsetWidth; // Force reflow for clean restart on rapid clicks
            targetLink.classList.add('is-jumping');

            stopTimer = setTimeout(() => {
                targetLink.classList.remove('is-jumping');
                stopTimer = null;
            }, durationMs);
        }

        links.forEach((link) => {
            link.addEventListener('click', () => {
                try {
                    sessionStorage.setItem(STORAGE_KEY_START, String(Date.now()));
                    sessionStorage.setItem(STORAGE_KEY_HREF, link.getAttribute('href') || '');
                } catch (_) {}
                triggerJumpOnLink(link, ANIMATION_TOTAL_MS);
            });
        });

        // Continue remaining animation on the matching link after cross-page navigation
        try {
            const savedStart = Number(sessionStorage.getItem(STORAGE_KEY_START) || '0');
            const savedHref = sessionStorage.getItem(STORAGE_KEY_HREF) || '';
            if (savedStart > 0) {
                const elapsed = Date.now() - savedStart;
                if (elapsed >= 0 && elapsed < ANIMATION_TOTAL_MS) {
                    const matched = links.find((l) => (l.getAttribute('href') || '') === savedHref);
                    if (matched) {
                        triggerJumpOnLink(matched, ANIMATION_TOTAL_MS - elapsed);
                    }
                } else {
                    sessionStorage.removeItem(STORAGE_KEY_START);
                    sessionStorage.removeItem(STORAGE_KEY_HREF);
                }
            }
        } catch (_) {}
    }

    injectStyles();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enhanceNav);
    } else {
        enhanceNav();
    }
})();
