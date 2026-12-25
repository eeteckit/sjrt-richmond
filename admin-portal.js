(function () {
    const TOKEN_KEY = 'sjrt_gallery_token';
    const USER_KEY = 'sjrt_gallery_user';
    const CONTENT_STORAGE_KEY = 'sjrt_site_content_local';

    let authToken = localStorage.getItem(TOKEN_KEY) || '';
    let authUser = localStorage.getItem(USER_KEY) || '';
    let apiAvailable = false;
    let siteContent = { photos: [], videos: [], events: [] };
    let activeTab = 'photos';

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function sortPhotosDesc(photos) {
        return [...(photos || [])].sort((a, b) => {
            const dc = String(b.date || '').localeCompare(String(a.date || ''));
            if (dc !== 0) return dc;
            return (b.createdAt || 0) - (a.createdAt || 0);
        });
    }

    async function loadContent() {
        try {
            const res = await fetch('/api/content', { cache: 'no-store' });
            if (res.ok) {
                siteContent = await res.json();
                apiAvailable = true;
                applyDynamicContent();
                return;
            }
        } catch (_) {}

        apiAvailable = false;
        const saved = localStorage.getItem(CONTENT_STORAGE_KEY);
        if (saved) {
            try {
                siteContent = JSON.parse(saved);
                applyDynamicContent();
                return;
            } catch (_) {}
        }

        for (const path of ['./site-content.json', '/files/theme/assets/site-content.json']) {
            try {
                const res = await fetch(path, { cache: 'no-store' });
                if (res.ok) {
                    siteContent = await res.json();
                    break;
                }
            } catch (_) {}
        }
        applyDynamicContent();
    }

    function saveLocalContent() {
        try {
            localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(siteContent));
        } catch (_) {}
    }

    function applyDynamicContent() {
        siteContent.photos = sortPhotosDesc(siteContent.photos || []);
        siteContent.videos = siteContent.videos || [];
        siteContent.events = siteContent.events || [];

        // 1. Update Gallery if on gallery.html
        if (window.sjrtGallery && typeof window.sjrtGallery.setPhotos === 'function') {
            window.sjrtGallery.setPhotos(siteContent.photos, Boolean(authToken));
        }

        // 2. Update Performance Videos playlist (#playlist-container) on all pages
        const playlist = document.getElementById('playlist-container');
        const routineVideo = document.getElementById('routineVideo');
        if (playlist && siteContent.videos.length > 0) {
            const label = '<span class="text-primary font-headline font-black text-xs uppercase tracking-widest mr-2">Playlist:</span>';
            const buttons = siteContent.videos.map((v) => {
                const safeSrc = escapeHtml(v.src);
                const safeTitle = escapeHtml(v.title || 'Video');
                return `
                    <button onclick="changeVideo('${safeSrc}')" class="flex-shrink-0 w-32 h-20 bg-surface-variant rounded border-2 border-primary/50 hover:border-primary overflow-hidden relative group transition-all">
                        <div class="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-primary/20 transition-all">
                            <span class="material-symbols-outlined text-white drop-shadow-md">play_arrow</span>
                        </div>
                        <span class="absolute bottom-1.5 left-1.5 text-[10px] text-white font-bold bg-black/80 px-1.5 py-0.5 rounded tracking-widest uppercase font-headline truncate max-w-[110px]" title="${safeTitle}">${safeTitle}</span>
                    </button>
                `;
            }).join('');
            playlist.innerHTML = label + buttons;
            if (routineVideo && siteContent.videos[0] && !routineVideo.dataset.initialized) {
                routineVideo.src = siteContent.videos[0].src;
                routineVideo.dataset.initialized = '1';
            }
        }

        // 3. Update Events list on events.html
        const eventsList = document.getElementById('eventsList');
        if (eventsList) {
            if (siteContent.events.length === 0) {
                eventsList.innerHTML = '<div class="text-center py-12 text-on-surface-variant font-headline text-sm uppercase tracking-widest border border-dashed border-primary/20 rounded-xl">No upcoming events scheduled.</div>';
            } else {
                eventsList.innerHTML = siteContent.events.map((ev) => `
                    <div class="bg-[#0b1622] border border-primary/15 hover:border-primary/40 transition-all p-6 rounded-lg flex flex-col md:flex-row gap-6 items-center group">
                        <div class="w-24 h-24 bg-[#050b11] rounded-md flex flex-col items-center justify-center border border-primary/30 shrink-0 sports-skew group-hover:border-primary">
                            <span class="text-primary font-headline font-black text-3xl sports-skew-inner">${escapeHtml(ev.day)}</span>
                            <span class="text-on-surface-variant text-[10px] uppercase tracking-widest font-black sports-skew-inner">${escapeHtml(ev.month)}</span>
                        </div>
                        <div class="flex-grow text-center md:text-left">
                            <span class="inline-block px-2.5 py-0.5 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-wider mb-2 border border-primary/30">${escapeHtml(ev.category)}</span>
                            <h3 class="text-xl font-headline font-black italic text-white mb-1">${escapeHtml(ev.title)}</h3>
                            <p class="text-on-surface-variant flex items-center justify-center md:justify-start gap-2 text-sm">
                                <span class="material-symbols-outlined text-sm text-primary">location_on</span> ${escapeHtml(ev.location)}
                            </p>
                        </div>
                        <div class="flex flex-col items-center md:items-end shrink-0">
                            <span class="text-white/70 text-xs font-mono">${escapeHtml(ev.time)}</span>
                        </div>
                    </div>
                `).join('');
            }
        }

        renderAdminLists();
    }

    function injectAdminUI() {
        if (document.getElementById('sjrtAdminLoginModal')) return;

        // Discreet footer lock icon (only subtle access, zero public clutter)
        const footerLinks = document.querySelector('footer .flex.gap-8');
        if (footerLinks && !document.getElementById('sjrtFooterAdminTrigger')) {
            const lockBtn = document.createElement('button');
            lockBtn.type = 'button';
            lockBtn.id = 'sjrtFooterAdminTrigger';
            lockBtn.title = 'Member Login';
            lockBtn.className = 'text-on-surface-variant/40 hover:text-primary transition-colors opacity-50 hover:opacity-100 flex items-center';
            lockBtn.innerHTML = '<span class="material-symbols-outlined text-base">lock</span>';
            lockBtn.addEventListener('click', openLoginOrStudio);
            footerLinks.appendChild(lockBtn);
        }

        // Floating pill visible ONLY when logged in
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.id = 'sjrtLoggedAdminPill';
        pill.className = 'hidden fixed left-4 bottom-4 z-[90] kinetic-gradient text-on-primary font-headline font-black text-xs uppercase tracking-wider px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 hover:scale-105 transition-all';
        pill.innerHTML = '<span class="material-symbols-outlined text-base">tune</span> <span>Admin Panel (3 Tabs)</span>';
        pill.addEventListener('click', () => showModal(studioModal));
        document.body.appendChild(pill);

        // Private Login Modal
        const loginWrap = document.createElement('div');
        loginWrap.innerHTML = `
            <div id="sjrtAdminLoginModal" class="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 backdrop-blur-sm hidden opacity-0 transition-opacity duration-300 p-4">
                <div class="relative w-full max-w-sm bg-[#fffdf9] rounded-xl border border-primary/30 shadow-2xl p-8">
                    <button type="button" id="sjrtCloseLoginBtn" class="absolute top-4 right-4 text-on-surface-variant hover:text-primary">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                    <div class="text-center mb-6">
                        <span class="material-symbols-outlined text-primary text-3xl mb-1">admin_panel_settings</span>
                        <h3 class="font-headline font-black italic text-2xl text-white uppercase tracking-tighter">ADMIN LOGIN</h3>
                        <p class="text-on-surface-variant text-xs mt-1">Sign in to manage photos, videos &amp; events.</p>
                    </div>
                    <form id="sjrtAdminLoginForm" class="space-y-4">
                        <div>
                            <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Username</label>
                            <input type="text" id="sjrtLoginUser" required autocomplete="username" class="w-full px-4 py-3 rounded border" placeholder="admin">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Password</label>
                            <input type="password" id="sjrtLoginPass" required autocomplete="current-password" class="w-full px-4 py-3 rounded border" placeholder="••••••••">
                        </div>
                        <p id="sjrtLoginError" class="text-error text-xs hidden"></p>
                        <button type="submit" class="w-full kinetic-gradient text-on-primary font-headline font-black uppercase tracking-wider px-6 py-3.5 rounded-sm sports-skew">
                            <span class="sports-skew-inner block">SIGN IN</span>
                        </button>
                    </form>
                </div>
            </div>

            <div id="sjrtAdminStudioModal" class="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 backdrop-blur-sm hidden opacity-0 transition-opacity duration-300 p-4">
                <div class="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#fffdf9] rounded-2xl border border-primary/30 shadow-2xl overflow-hidden">
                    <div class="flex items-center justify-between px-6 py-4 border-b border-primary/20">
                        <div class="flex items-center gap-2">
                            <span class="material-symbols-outlined text-primary">verified_user</span>
                            <h3 class="font-headline font-black italic text-xl text-white uppercase tracking-tight">SITE CONTENT MANAGER</h3>
                        </div>
                        <button type="button" id="sjrtCloseStudioBtn" class="text-on-surface-variant hover:text-primary">
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </div>

                    <!-- 3 Tabs Bar -->
                    <div class="flex border-b border-primary/20 px-6 gap-2 bg-[#f5efe4]">
                        <button type="button" data-admin-tab="photos" class="sjrt-tab-btn px-4 py-3 font-headline text-xs font-black uppercase tracking-wider border-b-2 border-primary text-primary">1. Fotos</button>
                        <button type="button" data-admin-tab="videos" class="sjrt-tab-btn px-4 py-3 font-headline text-xs font-black uppercase tracking-wider border-b-2 border-transparent text-on-surface-variant">2. Videos Performance</button>
                        <button type="button" data-admin-tab="events" class="sjrt-tab-btn px-4 py-3 font-headline text-xs font-black uppercase tracking-wider border-b-2 border-transparent text-on-surface-variant">3. Eventos</button>
                    </div>

                    <div class="p-6 overflow-y-auto flex-1 space-y-6">
                        <!-- Tab 1: Photos -->
                        <div id="sjrtTabPhotos" class="sjrt-tab-panel space-y-6">
                            <form id="sjrtTabPhotoForm" class="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl border border-primary/20 bg-[#f8f3ea]">
                                <div>
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Photo File</label>
                                    <input type="file" id="sjrtPhotoFile" accept="image/*" required class="w-full text-xs">
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Title</label>
                                    <input type="text" id="sjrtPhotoTitle" required class="w-full px-3 py-2 rounded border text-sm" placeholder="e.g. Regional Showcase">
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Album</label>
                                    <input type="text" id="sjrtPhotoAlbum" required class="w-full px-3 py-2 rounded border text-sm" placeholder="e.g. 2026 Performances">
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Date</label>
                                    <input type="date" id="sjrtPhotoDate" required class="w-full px-3 py-2 rounded border text-sm">
                                </div>
                                <div class="md:col-span-2 flex justify-end">
                                    <button type="submit" class="kinetic-gradient text-on-primary font-headline font-black text-xs uppercase tracking-wider px-6 py-2.5 rounded-sm">+ Add Photo</button>
                                </div>
                            </form>
                            <div id="sjrtAdminPhotosList" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"></div>
                        </div>

                        <!-- Tab 2: Performance Videos -->
                        <div id="sjrtTabVideos" class="sjrt-tab-panel hidden space-y-6">
                            <form id="sjrtTabVideoForm" class="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl border border-primary/20 bg-[#f8f3ea]">
                                <div>
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Video Title</label>
                                    <input type="text" id="sjrtVideoTitle" required class="w-full px-3 py-2 rounded border text-sm" placeholder="e.g. Speed Relay Final">
                                </div>
                                <div class="md:col-span-2">
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Video URL / Path (MP4)</label>
                                    <input type="text" id="sjrtVideoSrc" required class="w-full px-3 py-2 rounded border text-sm" placeholder="./Galeria/videos/1.mp4 or /files/theme/assets/1.mp4">
                                </div>
                                <div class="md:col-span-3 flex justify-end">
                                    <button type="submit" class="kinetic-gradient text-on-primary font-headline font-black text-xs uppercase tracking-wider px-6 py-2.5 rounded-sm">+ Add Performance Video</button>
                                </div>
                            </form>
                            <div id="sjrtAdminVideosList" class="space-y-2"></div>
                        </div>

                        <!-- Tab 3: Events -->
                        <div id="sjrtTabEvents" class="sjrt-tab-panel hidden space-y-6">
                            <form id="sjrtTabEventForm" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 p-4 rounded-xl border border-primary/20 bg-[#f8f3ea]">
                                <div>
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Day</label>
                                    <input type="text" id="sjrtEvtDay" required class="w-full px-3 py-2 rounded border text-sm" placeholder="15">
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Month</label>
                                    <input type="text" id="sjrtEvtMonth" required class="w-full px-3 py-2 rounded border text-sm" placeholder="NOV">
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Category</label>
                                    <input type="text" id="sjrtEvtCat" required class="w-full px-3 py-2 rounded border text-sm" placeholder="WORKSHOP DIVISION">
                                </div>
                                <div class="sm:col-span-2">
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Event Title</label>
                                    <input type="text" id="sjrtEvtTitle" required class="w-full px-3 py-2 rounded border text-sm" placeholder="RVA Jump Clinic">
                                </div>
                                <div>
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Time</label>
                                    <input type="text" id="sjrtEvtTime" required class="w-full px-3 py-2 rounded border text-sm" placeholder="10:00 AM - 2:00 PM">
                                </div>
                                <div class="sm:col-span-2 md:col-span-3">
                                    <label class="block text-xs font-bold text-primary uppercase tracking-widest mb-1">Location</label>
                                    <input type="text" id="sjrtEvtLoc" required class="w-full px-3 py-2 rounded border text-sm" placeholder="Richmond, VA">
                                </div>
                                <div class="sm:col-span-2 md:col-span-3 flex justify-end">
                                    <button type="submit" class="kinetic-gradient text-on-primary font-headline font-black text-xs uppercase tracking-wider px-6 py-2.5 rounded-sm">+ Add Event</button>
                                </div>
                            </form>
                            <div id="sjrtAdminEventsList" class="space-y-2"></div>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-primary/20 bg-[#f5efe4]">
                        <button type="button" id="sjrtExportContentBtn" class="border border-primary/40 text-primary px-4 py-2 rounded-sm font-headline font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-primary/10">
                            <span class="material-symbols-outlined text-base">download</span> Export site-content.json (Weebly)
                        </button>
                        <button type="button" id="sjrtAdminLogoutBtn" class="text-xs font-headline font-bold uppercase tracking-wider text-error hover:underline">Logout</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(loginWrap);
    }

    let loginModal, studioModal, loggedPill;

    function showModal(el) {
        if (!el) return;
        el.classList.remove('hidden');
        setTimeout(() => el.classList.remove('opacity-0'), 10);
    }

    function hideModal(el) {
        if (!el) return;
        el.classList.add('opacity-0');
        setTimeout(() => el.classList.add('hidden'), 250);
    }

    function openLoginOrStudio() {
        if (authToken) {
            renderAdminLists();
            showModal(studioModal);
        } else {
            showModal(loginModal);
        }
    }

    function updateAuthState() {
        if (!loggedPill) return;
        if (authToken) {
            loggedPill.classList.remove('hidden');
        } else {
            loggedPill.classList.add('hidden');
        }
        if (window.sjrtGallery && typeof window.sjrtGallery.setPhotos === 'function') {
            window.sjrtGallery.setPhotos(siteContent.photos || [], Boolean(authToken));
        }
    }

    function switchTab(tabName) {
        activeTab = tabName;
        document.querySelectorAll('.sjrt-tab-btn').forEach((btn) => {
            const active = btn.dataset.adminTab === tabName;
            btn.classList.toggle('border-primary', active);
            btn.classList.toggle('text-primary', active);
            btn.classList.toggle('border-transparent', !active);
            btn.classList.toggle('text-on-surface-variant', !active);
        });
        document.getElementById('sjrtTabPhotos').classList.toggle('hidden', tabName !== 'photos');
        document.getElementById('sjrtTabVideos').classList.toggle('hidden', tabName !== 'videos');
        document.getElementById('sjrtTabEvents').classList.toggle('hidden', tabName !== 'events');
    }

    function renderAdminLists() {
        const pList = document.getElementById('sjrtAdminPhotosList');
        const vList = document.getElementById('sjrtAdminVideosList');
        const eList = document.getElementById('sjrtAdminEventsList');
        if (!pList || !vList || !eList) return;

        pList.innerHTML = (siteContent.photos || []).map((p) => `
            <div class="relative rounded-lg overflow-hidden border border-primary/20 bg-white">
                <img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.title)}" class="w-full aspect-[4/3] object-cover object-top">
                <div class="p-2">
                    <div class="text-[11px] font-bold truncate">${escapeHtml(p.title)}</div>
                    <div class="text-[10px] text-on-surface-variant truncate">${escapeHtml(p.album)} • ${escapeHtml(p.date)}</div>
                </div>
                <button type="button" data-del-photo="${escapeHtml(p.id)}" class="absolute top-1.5 right-1.5 bg-error text-white p-1 rounded-full shadow">
                    <span class="material-symbols-outlined text-sm block">delete</span>
                </button>
            </div>
        `).join('');

        vList.innerHTML = (siteContent.videos || []).map((v) => `
            <div class="flex items-center justify-between gap-3 p-3 rounded-lg border border-primary/20 bg-white">
                <div class="min-w-0">
                    <div class="text-sm font-bold truncate">${escapeHtml(v.title)}</div>
                    <div class="text-xs text-on-surface-variant truncate">${escapeHtml(v.src)}</div>
                </div>
                <button type="button" data-del-video="${escapeHtml(v.id)}" class="text-error hover:bg-error/10 p-1.5 rounded">
                    <span class="material-symbols-outlined text-base block">delete</span>
                </button>
            </div>
        `).join('');

        eList.innerHTML = (siteContent.events || []).map((ev) => `
            <div class="flex items-center justify-between gap-3 p-3 rounded-lg border border-primary/20 bg-white">
                <div class="min-w-0">
                    <div class="text-sm font-bold truncate">${escapeHtml(ev.day)} ${escapeHtml(ev.month)} — ${escapeHtml(ev.title)}</div>
                    <div class="text-xs text-on-surface-variant truncate">${escapeHtml(ev.category)} • ${escapeHtml(ev.location)}</div>
                </div>
                <button type="button" data-del-event="${escapeHtml(ev.id)}" class="text-error hover:bg-error/10 p-1.5 rounded">
                    <span class="material-symbols-outlined text-base block">delete</span>
                </button>
            </div>
        `).join('');

        pList.querySelectorAll('[data-del-photo]').forEach((btn) => {
            btn.addEventListener('click', () => deleteItem('photo', btn.dataset.delPhoto));
        });
        vList.querySelectorAll('[data-del-video]').forEach((btn) => {
            btn.addEventListener('click', () => deleteItem('video', btn.dataset.delVideo));
        });
        eList.querySelectorAll('[data-del-event]').forEach((btn) => {
            btn.addEventListener('click', () => deleteItem('event', btn.dataset.delEvent));
        });
    }

    async function deleteItem(kind, id) {
        if (apiAvailable) {
            const urlMap = { photo: '/api/gallery/delete', video: '/api/videos/delete', event: '/api/events/delete' };
            const res = await fetch(urlMap[kind], {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
                body: JSON.stringify({ id })
            });
            if (res.ok) {
                const data = await res.json();
                if (data.content) siteContent = data.content;
                applyDynamicContent();
                return;
            }
        }
        if (kind === 'photo') siteContent.photos = siteContent.photos.filter((p) => p.id !== id);
        if (kind === 'video') siteContent.videos = siteContent.videos.filter((v) => v.id !== id);
        if (kind === 'event') siteContent.events = siteContent.events.filter((e) => e.id !== id);
        saveLocalContent();
        applyDynamicContent();
    }

    function compressImage(dataUrl) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                let w = img.width, h = img.height;
                if (w > 1200) { h = Math.round((h * 1200) / w); w = 1200; }
                const c = document.createElement('canvas');
                c.width = w; c.height = h;
                c.getContext('2d').drawImage(img, 0, 0, w, h);
                resolve(c.toDataURL('image/jpeg', 0.82));
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
        });
    }

    function wireEvents() {
        loginModal = document.getElementById('sjrtAdminLoginModal');
        studioModal = document.getElementById('sjrtAdminStudioModal');
        loggedPill = document.getElementById('sjrtLoggedAdminPill');

        document.getElementById('sjrtCloseLoginBtn').addEventListener('click', () => hideModal(loginModal));
        document.getElementById('sjrtCloseStudioBtn').addEventListener('click', () => hideModal(studioModal));
        document.querySelectorAll('.sjrt-tab-btn').forEach((btn) => {
            btn.addEventListener('click', () => switchTab(btn.dataset.adminTab));
        });

        document.getElementById('sjrtPhotoDate').value = new Date().toISOString().split('T')[0];

        document.getElementById('sjrtAdminLoginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const err = document.getElementById('sjrtLoginError');
            err.classList.add('hidden');
            const username = document.getElementById('sjrtLoginUser').value.trim();
            const password = document.getElementById('sjrtLoginPass').value;

            if (apiAvailable) {
                const res = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) {
                    err.textContent = data.error || 'Invalid credentials';
                    err.classList.remove('hidden');
                    return;
                }
                authToken = data.token;
                authUser = data.user || username;
            } else {
                if (username === 'admin' && password === 'sjrt2026') {
                    authToken = 'weebly-admin-session';
                    authUser = 'admin';
                } else {
                    err.textContent = 'Invalid credentials';
                    err.classList.remove('hidden');
                    return;
                }
            }

            localStorage.setItem(TOKEN_KEY, authToken);
            localStorage.setItem(USER_KEY, authUser);
            hideModal(loginModal);
            updateAuthState();
            renderAdminLists();
            showModal(studioModal);
        });

        document.getElementById('sjrtAdminLogoutBtn').addEventListener('click', () => {
            authToken = '';
            authUser = '';
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
            hideModal(studioModal);
            updateAuthState();
        });

        document.getElementById('sjrtExportContentBtn').addEventListener('click', () => {
            const blob = new Blob([JSON.stringify(siteContent, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'site-content.json';
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        });

        // Tab 1: Add Photo
        document.getElementById('sjrtTabPhotoForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const file = document.getElementById('sjrtPhotoFile').files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async () => {
                const title = document.getElementById('sjrtPhotoTitle').value.trim();
                const album = document.getElementById('sjrtPhotoAlbum').value.trim();
                const date = document.getElementById('sjrtPhotoDate').value;
                if (apiAvailable) {
                    const res = await fetch('/api/gallery/add', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
                        body: JSON.stringify({ title, album, date, filename: file.name, imageData: reader.result })
                    });
                    if (res.ok) {
                        const data = await res.json();
                        if (data.content) siteContent = data.content;
                        e.target.reset();
                        document.getElementById('sjrtPhotoDate').value = new Date().toISOString().split('T')[0];
                        applyDynamicContent();
                        return;
                    }
                }
                const compressed = await compressImage(reader.result);
                siteContent.photos.unshift({ id: `local-${Date.now()}`, src: compressed, title, album, date, createdAt: Date.now() });
                saveLocalContent();
                e.target.reset();
                applyDynamicContent();
            };
            reader.readAsDataURL(file);
        });

        // Tab 2: Add Video
        document.getElementById('sjrtTabVideoForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('sjrtVideoTitle').value.trim();
            const src = document.getElementById('sjrtVideoSrc').value.trim();
            if (apiAvailable) {
                const res = await fetch('/api/videos/add', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
                    body: JSON.stringify({ title, src })
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.content) siteContent = data.content;
                    e.target.reset();
                    applyDynamicContent();
                    return;
                }
            }
            siteContent.videos.unshift({ id: `vid-${Date.now()}`, title, src });
            saveLocalContent();
            e.target.reset();
            applyDynamicContent();
        });

        // Tab 3: Add Event
        document.getElementById('sjrtTabEventForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const payload = {
                day: document.getElementById('sjrtEvtDay').value.trim(),
                month: document.getElementById('sjrtEvtMonth').value.trim().toUpperCase(),
                category: document.getElementById('sjrtEvtCat').value.trim().toUpperCase(),
                title: document.getElementById('sjrtEvtTitle').value.trim(),
                time: document.getElementById('sjrtEvtTime').value.trim(),
                location: document.getElementById('sjrtEvtLoc').value.trim()
            };
            if (apiAvailable) {
                const res = await fetch('/api/events/add', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
                    body: JSON.stringify(payload)
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data.content) siteContent = data.content;
                    e.target.reset();
                    applyDynamicContent();
                    return;
                }
            }
            siteContent.events.unshift({ id: `evt-${Date.now()}`, ...payload });
            saveLocalContent();
            e.target.reset();
            applyDynamicContent();
        });

        // Shortcut Ctrl+Shift+A or URL ?admin=1 / #admin
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
                e.preventDefault();
                openLoginOrStudio();
            }
        });
        if (window.location.hash === '#admin' || window.location.search.includes('admin=1')) {
            openLoginOrStudio();
        }
    }

    window.sjrtAdmin = {
        deletePhoto: (id) => deleteItem('photo', id),
        openStudio: openLoginOrStudio
    };

    function boot() {
        injectAdminUI();
        wireEvents();
        updateAuthState();
        loadContent();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
