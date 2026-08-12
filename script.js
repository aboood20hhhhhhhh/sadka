/**
 * ============================================
 * صدقة جارية - جميع الأكواد في ملف واحد
 * عن روح الطفل أحمد أيمن عفيفي
 * ============================================
 */

// ============================================
// 1. STORAGE MODULE
// ============================================
const Storage = {
    get(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(key);
            return value !== null ? JSON.parse(value) : defaultValue;
        } catch { return defaultValue; }
    },
    set(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    },
    remove(key) {
        try { localStorage.removeItem(key); } catch {}
    }
};

// ============================================
// 2. UI MODULE
// ============================================
const UI = {
    toast(message, icon = '✨', duration = 3000) {
        const toast = document.getElementById('toast');
        const msg = document.getElementById('toastMessage');
        if (!toast || !msg) return;
        msg.textContent = message;
        toast.querySelector('.toast-icon').textContent = icon;
        toast.classList.add('show');
        clearTimeout(this._toastTimeout);
        this._toastTimeout = setTimeout(() => toast.classList.remove('show'), duration);
    },

    openModal(id) {
        const modal = document.getElementById(id);
        if (modal) modal.classList.add('active');
    },
    closeModal(id) {
        const modal = document.getElementById(id);
        if (modal) modal.classList.remove('active');
    },
    closeAllModals() {
        document.querySelectorAll('.modal.active').forEach(m => m.classList.remove('active'));
    },

    confirm(title, message) {
        return new Promise((resolve) => {
            const modal = document.getElementById('confirmModal');
            document.getElementById('confirmTitle').textContent = title;
            document.getElementById('confirmMessage').textContent = message;
            modal.classList.add('active');
            
            const yes = document.getElementById('confirmYes');
            const no = document.getElementById('confirmNo');
            
            const cleanup = () => {
                modal.classList.remove('active');
                yes.removeEventListener('click', onYes);
                no.removeEventListener('click', onNo);
            };
            const onYes = () => { cleanup(); resolve(true); };
            const onNo = () => { cleanup(); resolve(false); };
            
            yes.addEventListener('click', onYes);
            no.addEventListener('click', onNo);
        });
    },

    initTheme() {
        const saved = Storage.get('theme');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = saved || (prefersDark ? 'dark' : 'light');
        this.applyTheme(theme);
        
        document.getElementById('themeToggle').addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme');
            this.applyTheme(current === 'dark' ? 'light' : 'dark');
        });
        
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!Storage.get('theme')) {
                this.applyTheme(e.matches ? 'dark' : 'light');
            }
        });
    },
    applyTheme(theme) {
        if (theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            document.getElementById('themeToggle').textContent = '☀️';
        } else {
            document.documentElement.removeAttribute('data-theme');
            document.getElementById('themeToggle').textContent = '🌙';
        }
        Storage.set('theme', theme);
    },

    initNavigation() {
        const navLinks = document.querySelectorAll('.nav-link, .bottom-nav-item');
        const navToggle = document.getElementById('navToggle');
        const navMenu = document.getElementById('navMenu');
        
        navToggle?.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            navToggle.classList.toggle('active');
        });
        
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                if (page) {
                    this.navigateTo(page);
                    navMenu?.classList.remove('active');
                    navToggle?.classList.remove('active');
                }
            });
        });
        
        window.addEventListener('hashchange', () => {
            const hash = window.location.hash.replace('#', '') || 'home';
            this.navigateTo(hash);
        });
        
        const initialHash = window.location.hash.replace('#', '') || 'home';
        this.navigateTo(initialHash);
    },
    navigateTo(pageId) {
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        const target = document.getElementById(pageId);
        if (target) target.classList.add('active');
        
        document.querySelectorAll('.nav-link, .bottom-nav-item').forEach(link => {
            link.classList.toggle('active', link.dataset.page === pageId);
        });
        
        if (window.location.hash !== `#${pageId}`) {
            history.pushState(null, '', `#${pageId}`);
        }
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};

// ============================================
// 3. TASBEEH MODULE (مع الانتقال التلقائي)
// ============================================
const Tasbeeh = {
    count: 0,
    goal: 33,
    dhikr: 'سبحان الله',
    dhikrIndex: 0,
    isComplete: false,
    isTransitioning: false,
    defaultDhikrs: ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'أستغفر الله', 'اللهم صل وسلم على نبينا محمد ﷺ'],
    
    init() {
        this.count = Storage.get('tasbeeh_count', 0);
        this.goal = Storage.get('tasbeeh_goal', 33);
        this.dhikrIndex = Storage.get('dhikr_index', 0);
        this.isComplete = Storage.get('tasbeeh_complete', false);
        
        const dhikrs = this.getDhikrs();
        if (this.dhikrIndex >= dhikrs.length) this.dhikrIndex = 0;
        this.dhikr = dhikrs[this.dhikrIndex] || this.defaultDhikrs[0];
        
        // إذا كانت الحالة مكتملة، نضبط العداد على الهدف
        if (this.isComplete) {
            this.count = this.goal;
        }
        
        this.updateDisplay();
        this.setupEvents();
        this.setupDhikrOptions();
        this.updateQuickStats();
    },
    
    getDhikrs() {
        return Storage.get('dhikr_list') || this.defaultDhikrs;
    },
    
    nextDhikr() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;
        
        const dhikrs = this.getDhikrs();
        if (dhikrs.length === 0) {
            this.isTransitioning = false;
            return;
        }
        
        // زيادة المؤشر
        this.dhikrIndex = (this.dhikrIndex + 1) % dhikrs.length;
        this.dhikr = dhikrs[this.dhikrIndex];
        this.count = 0;
        this.isComplete = false;
        this.isTransitioning = false;
        
        // حفظ الحالة
        Storage.set('dhikr_index', this.dhikrIndex);
        Storage.set('current_dhikr', this.dhikr);
        Storage.set('tasbeeh_count', this.count);
        Storage.set('tasbeeh_complete', false);
        
        // تحديث الواجهة مع تأثير انتقالي
        this.updateDisplay();
        this.setupDhikrOptions();
        
        // إضافة تأثير على الذكر
        const el = document.getElementById('currentDhikr');
        el.classList.remove('transitioning');
        void el.offsetWidth;
        el.classList.add('transitioning');
        
        // إظهار رسالة
        UI.toast(`🔄 انتقلت إلى "${this.dhikr}"`, '📿');
    },
    
    setupEvents() {
        document.getElementById('tasbeehButton').addEventListener('click', (e) => this.handlePress(e));
        
        document.getElementById('resetCounter').addEventListener('click', () => this.handleReset());
        
        document.getElementById('goalButton').addEventListener('click', () => UI.openModal('goalModal'));
        document.querySelectorAll('.goal-option').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setGoal(parseInt(btn.dataset.goal));
                UI.closeModal('goalModal');
            });
        });
        document.getElementById('setCustomGoal').addEventListener('click', () => {
            const input = document.getElementById('customGoal');
            const val = parseInt(input.value);
            if (val > 0) { this.setGoal(val); UI.closeModal('goalModal'); input.value = ''; }
            else UI.toast('الرجاء إدخال هدف صحيح', '⚠️');
        });
        document.getElementById('closeGoalModal').addEventListener('click', () => UI.closeModal('goalModal'));
        
        document.getElementById('changeDhikrBtn').addEventListener('click', () => UI.openModal('dhikrModal'));
        document.getElementById('closeDhikrModal').addEventListener('click', () => UI.closeModal('dhikrModal'));
    },
    
    handlePress(event) {
        // إذا كان في حالة انتقال، نمنع الضغط
        if (this.isTransitioning) {
            UI.toast('جاري الانتقال إلى الذكر التالي...', '⏳');
            return;
        }
        
        // إذا كان الهدف مكتملاً، ننتقل للذكر التالي
        if (this.isComplete) {
            this.nextDhikr();
            return;
        }
        
        // زيادة العدد
        this.count++;
        
        // التحقق من الوصول للهدف
        if (this.count >= this.goal) {
            this.isComplete = true;
            this.count = this.goal;
            
            // حفظ الحالة أولاً
            Storage.set('tasbeeh_count', this.count);
            Storage.set('tasbeeh_complete', true);
            this.updateDisplay();
            this.updateStats();
            this.animateButton(event);
            this.animateCounter();
            this.vibrate();
            this.updateQuickStats();
            
            // رسالة الإكمال
            UI.toast(`🌟 أتممت "${this.dhikr}" - سيتم الانتقال للذكر التالي`, '🌟');
            
            // إضافة تأثير على الزر
            document.getElementById('tasbeehButton').classList.add('complete');
            
            // الانتقال التلقائي بعد 1.5 ثانية
            setTimeout(() => {
                document.getElementById('tasbeehButton').classList.remove('complete');
                this.nextDhikr();
                this.updateQuickStats();
            }, 1500);
            
            return;
        }
        
        // الحالة العادية (لم يكتمل الهدف)
        Storage.set('tasbeeh_count', this.count);
        Storage.set('tasbeeh_complete', false);
        this.updateDisplay();
        this.updateStats();
        this.animateButton(event);
        this.animateCounter();
        this.vibrate();
        this.updateQuickStats();
    },
    
    animateButton(event) {
        const btn = document.getElementById('tasbeehButton');
        const ripple = document.createElement('span');
        ripple.className = 'ripple';
        const rect = btn.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        let x, y;
        if (event.touches) {
            const t = event.touches[0] || event.changedTouches[0];
            x = t.clientX - rect.left - size/2;
            y = t.clientY - rect.top - size/2;
        } else {
            x = event.clientX - rect.left - size/2;
            y = event.clientY - rect.top - size/2;
        }
        ripple.style.cssText = `position:absolute;border-radius:50%;background:rgba(255,255,255,0.2);width:${size}px;height:${size}px;left:${x}px;top:${y}px;animation:rippleAnim 0.6s ease-out;pointer-events:none;`;
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
    },
    
    animateCounter() {
        const el = document.getElementById('counterDisplay');
        el.classList.remove('pulse');
        void el.offsetWidth;
        el.classList.add('pulse');
    },
    
    vibrate() {
        if (navigator.vibrate) navigator.vibrate(20);
    },
    
    updateDisplay() {
        document.getElementById('counterDisplay').textContent = this.count;
        document.getElementById('currentDhikr').textContent = this.dhikr;
        document.getElementById('goalDisplay').textContent = this.goal;
        
        const statusEl = document.getElementById('counterStatus');
        if (this.isComplete) {
            statusEl.textContent = `✅ مكتمل - جاري الانتقال...`;
            statusEl.className = 'status-complete';
        } else {
            statusEl.textContent = `${this.count} / ${this.goal}`;
            statusEl.className = '';
        }
        
        const progress = this.goal > 0 ? (this.count / this.goal) * 100 : 0;
        document.getElementById('progressBar').style.width = `${Math.min(progress, 100)}%`;
    },
    
    setGoal(goal) {
        this.goal = goal;
        this.isComplete = this.count >= this.goal;
        Storage.set('tasbeeh_goal', this.goal);
        Storage.set('tasbeeh_complete', this.isComplete);
        this.updateDisplay();
        UI.toast(`تم تغيير الهدف إلى ${goal}`, '🎯');
    },
    
    setDhikr(dhikr) {
        const dhikrs = this.getDhikrs();
        const index = dhikrs.indexOf(dhikr);
        if (index !== -1) {
            this.dhikrIndex = index;
            this.dhikr = dhikr;
            this.count = 0;
            this.isComplete = false;
            Storage.set('dhikr_index', this.dhikrIndex);
            Storage.set('current_dhikr', this.dhikr);
            Storage.set('tasbeeh_count', this.count);
            Storage.set('tasbeeh_complete', false);
            this.updateDisplay();
            this.setupDhikrOptions();
            UI.toast(`تم تغيير الذكر إلى "${dhikr}"`, '📿');
            UI.closeModal('dhikrModal');
        }
    },
    
    async handleReset() {
        const confirmed = await UI.confirm('تأكيد إعادة العداد', 'هل أنت متأكد من إعادة العداد إلى الصفر؟');
        if (confirmed) {
            this.count = 0;
            this.isComplete = false;
            Storage.set('tasbeeh_count', this.count);
            Storage.set('tasbeeh_complete', false);
            this.updateDisplay();
            UI.toast('تم إعادة العداد', '🔄');
        }
    },
    
    setupDhikrOptions() {
        const container = document.getElementById('dhikrOptions');
        const dhikrs = this.getDhikrs();
        container.innerHTML = '';
        dhikrs.forEach((d, index) => {
            const btn = document.createElement('button');
            btn.textContent = d;
            btn.className = (this.dhikrIndex === index) ? 'active' : '';
            btn.addEventListener('click', () => this.setDhikr(d));
            container.appendChild(btn);
        });
    },
    
    updateStats() {
        const today = new Date().toDateString();
        const lastDate = Storage.get('last_date');
        if (lastDate !== today) {
            Storage.set('today_count', 1);
            Storage.set('last_date', today);
            Storage.set('active_days', (Storage.get('active_days', 0) + 1));
        } else {
            Storage.set('today_count', (Storage.get('today_count', 0) + 1));
        }
        Storage.set('total_count', (Storage.get('total_count', 0) + 1));
    },
    
    updateQuickStats() {
        const today = new Date().toDateString();
        const lastDate = Storage.get('last_date');
        let todayCount = Storage.get('today_count', 0);
        if (lastDate !== today) todayCount = 0;
        document.getElementById('quickToday').textContent = todayCount;
        document.getElementById('quickTotal').textContent = Storage.get('total_count', 0);
        document.getElementById('quickDays').textContent = Storage.get('active_days', 0);
    }
};

// ============================================
// 4. DHIKR MODULE
// ============================================
const Dhikr = {
    data: [],
    currentCategory: 'all',
    repeatState: {},
    
    defaultData: [
        { id: 'm1', text: 'أصبحنا وأصبح الملك لله والحمد لله، لا إله إلا الله وحده لا شريك له', category: 'أذكار الصباح', repeat: 1, source: 'حديث صحيح' },
        { id: 'm2', text: 'اللهم بك أصبحنا وبك أمسينا وبك نحيا وبك نموت وإليك النشور', category: 'أذكار الصباح', repeat: 1, source: 'حديث صحيح' },
        { id: 'e1', text: 'أمسينا وأمسى الملك لله والحمد لله، لا إله إلا الله وحده لا شريك له', category: 'أذكار المساء', repeat: 1, source: 'حديث صحيح' },
        { id: 'e2', text: 'اللهم بك أمسينا وبك أصبحنا وبك نحيا وبك نموت وإليك المصير', category: 'أذكار المساء', repeat: 1, source: 'حديث صحيح' },
        { id: 's1', text: 'باسمك اللهم أضع جنبي وبك أرفعه، إن أمسكت نفسي فارحمها', category: 'أذكار النوم', repeat: 1, source: 'حديث صحيح' },
        { id: 'w1', text: 'الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور', category: 'أذكار الاستيقاظ', repeat: 1, source: 'حديث صحيح' },
        { id: 'p1', text: 'أستغفر الله، أستغفر الله، أستغفر الله', category: 'أذكار بعد الصلاة', repeat: 3, source: 'سنة نبوية' },
        { id: 'p2', text: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير', category: 'أذكار بعد الصلاة', repeat: 10, source: 'حديث صحيح' },
        { id: 'f1', text: 'بسم الله', category: 'أذكار الطعام والشراب', repeat: 1, source: 'سنة نبوية' },
        { id: 'h1', text: 'بسم الله توكلت على الله، اللهم إني أعوذ بك من أن أضل أو أضل', category: 'أذكار دخول وخروج المنزل', repeat: 1, source: 'حديث صحيح' },
        { id: 'i1', text: 'أستغفر الله العظيم الذي لا إله إلا هو الحي القيوم وأتوب إليه', category: 'الاستغفار', repeat: 3, source: 'دعاء مأثور' },
        { id: 'salawat1', text: 'اللهم صل وسلم على نبينا محمد', category: 'الصلاة على النبي ﷺ', repeat: 10, source: 'سنة نبوية' },
        { id: 'gen1', text: 'سبحان الله وبحمده عدد خلقه ورضا نفسه وزنة عرشه ومداد كلماته', category: 'أذكار عامة', repeat: 3, source: 'حديث صحيح' },
    ],
    
    init() {
        this.data = Storage.get('dhikr_data') || this.defaultData;
        this.render();
        this.setupEvents();
    },
    
    setupEvents() {
        document.getElementById('dhikrCategories').addEventListener('click', (e) => {
            const btn = e.target.closest('.category-btn');
            if (btn) {
                this.currentCategory = btn.dataset.category;
                this.render();
            }
        });
    },
    
    getCategories() {
        const cats = new Set(this.data.map(d => d.category));
        return ['all', ...Array.from(cats).sort()];
    },
    
    render() {
        const catContainer = document.getElementById('dhikrCategories');
        catContainer.innerHTML = '';
        this.getCategories().forEach(cat => {
            const btn = document.createElement('button');
            btn.className = `category-btn ${this.currentCategory === cat ? 'active' : ''}`;
            btn.dataset.category = cat;
            btn.textContent = cat === 'all' ? 'الكل' : cat;
            catContainer.appendChild(btn);
        });
        
        const list = document.getElementById('dhikrList');
        const filtered = this.currentCategory === 'all' ? this.data : this.data.filter(d => d.category === this.currentCategory);
        if (filtered.length === 0) {
            list.innerHTML = `<div class="empty-state"><p style="text-align:center;color:var(--text-light);">لا توجد أذكار في هذا التصنيف</p></div>`;
            return;
        }
        list.innerHTML = '';
        filtered.forEach((d, i) => {
            const state = this.repeatState[d.id] || { current: 0, total: d.repeat || 1 };
            const complete = state.current >= state.total;
            const card = document.createElement('div');
            card.className = 'dhikr-item';
            card.style.animationDelay = `${i * 0.05}s`;
            let repeatHTML = '';
            if (d.repeat > 1) {
                repeatHTML = `
                    <span class="dhikr-repeat">التكرار: ${d.repeat} مرات</span>
                    ${!complete ? `
                        <div class="repeat-progress">
                            <span>${state.current} / ${state.total}</span>
                            <div class="repeat-bar"><div class="repeat-bar-inner" style="width:${(state.current/state.total)*100}%"></div></div>
                        </div>
                    ` : `<div class="repeat-progress"><span>✅ مكتمل</span></div>`}
                `;
            }
            card.innerHTML = `
                <div class="dhikr-text">${d.text}</div>
                <div class="dhikr-meta">
                    ${d.source ? `<span class="dhikr-source">📚 ${d.source}</span>` : ''}
                    ${repeatHTML}
                </div>
                <div class="dhikr-actions">
                    ${d.repeat > 1 ? `
                        <button class="btn-dhikr-action btn-repeat" data-id="${d.id}">${complete ? '✅ مكتمل' : '🔄 تكرار'}</button>
                    ` : `
                        <button class="btn-dhikr-action btn-repeat" data-id="${d.id}">✅ تم</button>
                    `}
                    <button class="btn-dhikr-action btn-copy" data-id="${d.id}">📋 نسخ</button>
                    <button class="btn-dhikr-action btn-share-dhikr" data-id="${d.id}">📤 مشاركة</button>
                </div>
            `;
            card.querySelectorAll('.btn-dhikr-action').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.handleAction(btn.dataset.action || 'repeat', d, btn);
                });
            });
            list.appendChild(card);
        });
    },
    
    handleAction(action, dhikr, btn) {
        if (action === 'copy') {
            navigator.clipboard?.writeText(dhikr.text).then(() => UI.toast('تم نسخ الذكر', '📋')).catch(() => this.fallbackCopy(dhikr.text));
        } else if (action === 'share') {
            const text = `🤲 ${dhikr.text}`;
            navigator.share ? navigator.share({ title: 'ذكر', text }).catch(() => {}) : this.fallbackCopy(text);
        } else if (action === 'repeat' || action === 'complete') {
            if (!this.repeatState[dhikr.id]) this.repeatState[dhikr.id] = { current: 0, total: dhikr.repeat || 1 };
            const state = this.repeatState[dhikr.id];
            if (state.current >= state.total) { UI.toast('لقد أكملت هذا الذكر', '✅'); return; }
            state.current++;
            if (state.current >= state.total) {
                UI.toast('ما شاء الله، أتممت هذا الذكر', '🌟');
                Storage.set('completed_dhikrs', (Storage.get('completed_dhikrs', 0) + 1));
            } else {
                UI.toast(`${state.current} / ${state.total}`, '📿');
            }
            if (navigator.vibrate) navigator.vibrate(15);
            this.render();
        }
    },
    
    fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); UI.toast('تم النسخ', '📋'); } catch {}
        document.body.removeChild(ta);
    },
    
    add(data) {
        if (!data.text || !data.category) { UI.toast('الرجاء إدخال النص والتصنيف', '⚠️'); return false; }
        this.data.push({ id: `d-${Date.now()}`, ...data, repeat: data.repeat || 1, source: data.source || '' });
        Storage.set('dhikr_data', this.data);
        this.render();
        UI.toast('تم إضافة الذكر', '✅');
        return true;
    },
    delete(id) {
        this.data = this.data.filter(d => d.id !== id);
        Storage.set('dhikr_data', this.data);
        this.render();
        UI.toast('تم حذف الذكر', '🗑️');
    }
};

// ============================================
// 5. PRAYERS MODULE
// ============================================
const Prayers = {
    data: [],
    currentCategory: 'all',
    
    defaultData: [
        { id: 'q1', text: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', category: 'أدعية من القرآن الكريم', source: 'البقرة 201' },
        { id: 'q2', text: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً', category: 'أدعية من القرآن الكريم', source: 'آل عمران 8' },
        { id: 'q3', text: 'رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ', category: 'أدعية من القرآن الكريم', source: 'الحشر 10' },
        { id: 'p1', text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ', category: 'أدعية نبوية صحيحة', source: 'حديث صحيح' },
        { id: 'p2', text: 'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي', category: 'أدعية نبوية صحيحة', source: 'حديث صحيح' },
        { id: 'gen1', text: 'اللَّهُمَّ إِنَّا نَسْأَلُكَ حُبَّكَ وَحُبَّ مَنْ يُحِبُّكَ وَحُبَّ كُلِّ عَمَلٍ يُقَرِّبُنَا إِلَى حُبِّكَ', category: 'أدعية عامة', source: 'دعاء مأثور' },
        { id: 'par1', text: 'رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ', category: 'أدعية للوالدين', source: 'إبراهيم 41' },
        { id: 'par2', text: 'اللَّهُمَّ اغْفِرْ لِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا', category: 'أدعية للوالدين', source: 'دعاء مأثور' },
        { id: 'd1', text: 'اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ، وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ، وَوَسِّعْ مَدْخَلَهُ', category: 'أدعية للمتوفى', source: 'دعاء مأثور' },
        { id: 'd2', text: 'اللَّهُمَّ اجْعَلْهُ فِي مَقْعَدِ صِدْقٍ عِنْدَكَ، وَاغْفِرْ لَهُ وَلَنَا يَا رَبَّ الْعَالَمِينَ', category: 'أدعية للمتوفى', source: 'دعاء مأثور' },
        { id: 'mer1', text: 'رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا', category: 'أدعية للرحمة والمغفرة', source: 'البقرة 286' },
        { id: 'mer2', text: 'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ', category: 'أدعية للرحمة والمغفرة', source: 'الأعراف 23' },
        { id: 'dead1', text: 'اللَّهُمَّ اغْفِرْ لِأَحْمَدَ وَارْحَمْهُ، وَعَافِهِ وَاعْفُ عَنْهُ، وَأَكْرِمْ نُزُلَهُ، وَوَسِّعْ مَدْخَلَهُ', category: 'أدعية للميت', source: 'دعاء مأثور' },
    ],
    
    init() {
        this.data = Storage.get('prayer_data') || this.defaultData;
        this.render();
        this.setupEvents();
    },
    
    setupEvents() {
        document.getElementById('prayersCategories').addEventListener('click', (e) => {
            const btn = e.target.closest('.category-btn');
            if (btn) {
                this.currentCategory = btn.dataset.category;
                this.render();
            }
        });
    },
    
    getCategories() {
        const cats = new Set(this.data.map(d => d.category));
        return ['all', ...Array.from(cats).sort()];
    },
    
    render() {
        const catContainer = document.getElementById('prayersCategories');
        catContainer.innerHTML = '';
        this.getCategories().forEach(cat => {
            const btn = document.createElement('button');
            btn.className = `category-btn ${this.currentCategory === cat ? 'active' : ''}`;
            btn.dataset.category = cat;
            btn.textContent = cat === 'all' ? 'الكل' : cat;
            catContainer.appendChild(btn);
        });
        
        const list = document.getElementById('prayersList');
        const filtered = this.currentCategory === 'all' ? this.data : this.data.filter(d => d.category === this.currentCategory);
        if (filtered.length === 0) {
            list.innerHTML = `<div class="empty-state"><p style="text-align:center;color:var(--text-light);">لا توجد أدعية في هذا التصنيف</p></div>`;
            return;
        }
        list.innerHTML = '';
        filtered.forEach((d, i) => {
            const card = document.createElement('div');
            card.className = 'prayer-item';
            card.style.animationDelay = `${i * 0.05}s`;
            card.innerHTML = `
                <div class="prayer-text">${d.text}</div>
                <div class="prayer-meta">${d.source ? `<span class="prayer-source">📚 ${d.source}</span>` : ''}</div>
                <div class="prayer-actions">
                    <button class="btn-prayer-action btn-copy" data-id="${d.id}">📋 نسخ</button>
                    <button class="btn-prayer-action btn-share-dhikr" data-id="${d.id}">📤 مشاركة</button>
                    <button class="btn-prayer-action btn-repeat" data-id="${d.id}">❤️ قرأت الدعاء</button>
                </div>
            `;
            card.querySelectorAll('.btn-prayer-action').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.textContent.includes('نسخ') ? 'copy' : btn.textContent.includes('مشاركة') ? 'share' : 'read';
                    this.handleAction(action, d);
                });
            });
            list.appendChild(card);
        });
    },
    
    handleAction(action, prayer) {
        if (action === 'copy') {
            navigator.clipboard?.writeText(prayer.text).then(() => UI.toast('تم نسخ الدعاء', '📋')).catch(() => this.fallbackCopy(prayer.text));
        } else if (action === 'share') {
            const text = `❤️ ${prayer.text}`;
            navigator.share ? navigator.share({ title: 'دعاء', text }).catch(() => {}) : this.fallbackCopy(text);
        } else if (action === 'read') {
            Storage.set('read_prayers', (Storage.get('read_prayers', 0) + 1));
            UI.toast('❤️ جزاك الله خيرًا', '🌟');
            if (navigator.vibrate) navigator.vibrate(15);
            this.updateStats();
        }
    },
    
    fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); UI.toast('تم النسخ', '📋'); } catch {}
        document.body.removeChild(ta);
    },
    
    updateStats() {
        document.getElementById('statsPrayers').textContent = Storage.get('read_prayers', 0);
    },
    
    add(data) {
        if (!data.text || !data.category) { UI.toast('الرجاء إدخال النص والتصنيف', '⚠️'); return false; }
        this.data.push({ id: `p-${Date.now()}`, ...data, source: data.source || '' });
        Storage.set('prayer_data', this.data);
        this.render();
        UI.toast('تم إضافة الدعاء', '✅');
        return true;
    },
    delete(id) {
        this.data = this.data.filter(d => d.id !== id);
        Storage.set('prayer_data', this.data);
        this.render();
        UI.toast('تم حذف الدعاء', '🗑️');
    }
};

// ============================================
// 6. STATS MODULE
// ============================================
const Stats = {
    init() {
        this.updateAll();
        this.renderChart();
    },
    
    updateAll() {
        const today = new Date().toDateString();
        const lastDate = Storage.get('last_date');
        let todayCount = Storage.get('today_count', 0);
        if (lastDate !== today) todayCount = 0;
        
        document.getElementById('statsToday').textContent = todayCount;
        document.getElementById('statsTotal').textContent = Storage.get('total_count', 0);
        document.getElementById('statsDhikr').textContent = Storage.get('completed_dhikrs', 0);
        document.getElementById('statsPrayers').textContent = Storage.get('read_prayers', 0);
        document.getElementById('statsDays').textContent = Storage.get('active_days', 0);
    },
    
    renderChart() {
        const container = document.getElementById('chartBars');
        const days = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
        const today = new Date();
        const history = Storage.get('daily_history', {});
        const maxVal = 1;
        
        container.innerHTML = '';
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            const key = d.toDateString();
            const count = history[key] || 0;
            const bar = document.createElement('div');
            bar.className = 'chart-bar';
            const height = Math.max((count / (maxVal || 1)) * 100, 4);
            bar.style.height = `${height}%`;
            if (count > 0) bar.style.background = 'linear-gradient(180deg, var(--accent-gold), var(--accent-green-light))';
            const label = document.createElement('span');
            label.className = 'chart-bar-label';
            label.textContent = days[d.getDay()];
            bar.appendChild(label);
            container.appendChild(bar);
        }
    }
};

// ============================================
// 7. ADMIN MODULE
// ============================================
const Admin = {
    isLoggedIn: false,
    password: 'admin123',
    currentTab: 'dhikr',
    
    init() {
        document.getElementById('adminLoginBtn').addEventListener('click', () => this.toggleLogin());
        document.getElementById('adminLoginSubmit').addEventListener('click', () => this.handleLogin());
        document.getElementById('adminPassword').addEventListener('keydown', (e) => { if (e.key === 'Enter') this.handleLogin(); });
        
        document.querySelectorAll('.admin-tab').forEach(tab => {
            tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
        });
        
        document.getElementById('addDhikrBtn').addEventListener('click', () => this.showAddForm('dhikr'));
        document.getElementById('addPrayerBtn').addEventListener('click', () => this.showAddForm('prayer'));
        document.getElementById('saveSettings').addEventListener('click', () => this.saveSettings());
        
        this.loadSettings();
    },
    
    toggleLogin() {
        if (this.isLoggedIn) { this.logout(); return; }
        document.getElementById('adminLoginForm').style.display = 'flex';
        document.getElementById('adminDashboard').style.display = 'none';
        document.getElementById('adminLoginBtn').textContent = '🔐 تسجيل الدخول';
    },
    
    handleLogin() {
        const input = document.getElementById('adminPassword');
        if (input.value === this.password) {
            this.isLoggedIn = true;
            input.value = '';
            document.getElementById('adminLoginForm').style.display = 'none';
            document.getElementById('adminDashboard').style.display = 'block';
            document.getElementById('adminLoginBtn').textContent = '🚪 تسجيل الخروج';
            UI.toast('مرحباً بك في لوحة التحكم', '👋');
            this.renderLists();
            Storage.set('admin_logged_in', true);
        } else {
            UI.toast('كلمة المرور غير صحيحة', '❌');
            input.focus();
        }
    },
    
    logout() {
        this.isLoggedIn = false;
        document.getElementById('adminDashboard').style.display = 'none';
        document.getElementById('adminLoginForm').style.display = 'flex';
        document.getElementById('adminLoginBtn').textContent = '🔐 تسجيل الدخول';
        Storage.remove('admin_logged_in');
        UI.toast('تم تسجيل الخروج', '👋');
    },
    
    switchTab(tab) {
        this.currentTab = tab;
        document.querySelectorAll('.admin-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
        document.querySelectorAll('.admin-panel').forEach(p => p.style.display = 'none');
        const map = { dhikr: 'adminDhikr', prayers: 'adminPrayers', settings: 'adminSettings' };
        const panel = document.getElementById(map[tab]);
        if (panel) panel.style.display = 'block';
        if (tab === 'dhikr' || tab === 'prayers') this.renderLists();
        if (tab === 'settings') this.loadSettings();
    },
    
    renderLists() {
        if (this.currentTab === 'dhikr') this.renderDhikrList();
        else if (this.currentTab === 'prayers') this.renderPrayersList();
    },
    
    renderDhikrList() {
        const container = document.getElementById('adminDhikrList');
        container.innerHTML = '';
        if (!Dhikr.data || Dhikr.data.length === 0) {
            container.innerHTML = '<p style="color:var(--text-light);text-align:center;">لا توجد أذكار</p>';
            return;
        }
        Dhikr.data.forEach(d => {
            const item = document.createElement('div');
            item.className = 'admin-item';
            item.innerHTML = `
                <div class="admin-item-text"><strong>${d.text.substring(0, 50)}${d.text.length > 50 ? '...' : ''}</strong><br><small style="color:var(--text-light);">${d.category} | تكرار: ${d.repeat || 1}</small></div>
                <div class="admin-item-actions">
                    <button class="admin-edit" data-id="${d.id}">✏️</button>
                    <button class="admin-delete" data-id="${d.id}">🗑️</button>
                </div>
            `;
            item.querySelector('.admin-edit').addEventListener('click', () => {
                const newText = prompt('تعديل نص الذكر:', d.text);
                if (newText && newText.trim()) {
                    const idx = Dhikr.data.findIndex(x => x.id === d.id);
                    if (idx > -1) { Dhikr.data[idx].text = newText.trim(); Storage.set('dhikr_data', Dhikr.data); Dhikr.render(); this.renderDhikrList(); UI.toast('تم التعديل', '✅'); }
                }
            });
            item.querySelector('.admin-delete').addEventListener('click', async () => {
                if (await UI.confirm('تأكيد الحذف', 'هل أنت متأكد من حذف هذا الذكر؟')) {
                    Dhikr.delete(d.id);
                    this.renderDhikrList();
                }
            });
            container.appendChild(item);
        });
    },
    
    renderPrayersList() {
        const container = document.getElementById('adminPrayersList');
        container.innerHTML = '';
        if (!Prayers.data || Prayers.data.length === 0) {
            container.innerHTML = '<p style="color:var(--text-light);text-align:center;">لا توجد أدعية</p>';
            return;
        }
        Prayers.data.forEach(d => {
            const item = document.createElement('div');
            item.className = 'admin-item';
            item.innerHTML = `
                <div class="admin-item-text"><strong>${d.text.substring(0, 50)}${d.text.length > 50 ? '...' : ''}</strong><br><small style="color:var(--text-light);">${d.category} ${d.source ? `| ${d.source}` : ''}</small></div>
                <div class="admin-item-actions">
                    <button class="admin-edit" data-id="${d.id}">✏️</button>
                    <button class="admin-delete" data-id="${d.id}">🗑️</button>
                </div>
            `;
            item.querySelector('.admin-edit').addEventListener('click', () => {
                const newText = prompt('تعديل نص الدعاء:', d.text);
                if (newText && newText.trim()) {
                    const idx = Prayers.data.findIndex(x => x.id === d.id);
                    if (idx > -1) { Prayers.data[idx].text = newText.trim(); Storage.set('prayer_data', Prayers.data); Prayers.render(); this.renderPrayersList(); UI.toast('تم التعديل', '✅'); }
                }
            });
            item.querySelector('.admin-delete').addEventListener('click', async () => {
                if (await UI.confirm('تأكيد الحذف', 'هل أنت متأكد من حذف هذا الدعاء؟')) {
                    Prayers.delete(d.id);
                    this.renderPrayersList();
                }
            });
            container.appendChild(item);
        });
    },
    
    showAddForm(type) {
        const container = type === 'dhikr' ? document.getElementById('adminDhikrList') : document.getElementById('adminPrayersList');
        const existing = document.querySelector('.admin-form');
        if (existing) existing.remove();
        
        const form = document.createElement('div');
        form.className = 'admin-form';
        form.innerHTML = `
            <h4>${type === 'dhikr' ? 'إضافة ذكر جديد' : 'إضافة دعاء جديد'}</h4>
            <div class="setting-group"><label>النص</label><textarea id="formText" rows="3" placeholder="أدخل النص..."></textarea></div>
            <div class="setting-group"><label>التصنيف</label><input id="formCategory" placeholder="مثال: أذكار الصباح"></div>
            ${type === 'dhikr' ? `<div class="setting-group"><label>عدد التكرار</label><input id="formRepeat" type="number" value="1" min="1"></div>` : ''}
            <div class="setting-group"><label>المصدر (اختياري)</label><input id="formSource" placeholder="مثال: حديث صحيح"></div>
            <div class="admin-form-actions">
                <button class="btn-save-settings" id="formSave">إضافة</button>
                <button class="btn-close-modal" id="formCancel">إلغاء</button>
            </div>
        `;
        container.prepend(form);
        
        document.getElementById('formSave').addEventListener('click', () => {
            const text = document.getElementById('formText').value.trim();
            const category = document.getElementById('formCategory').value.trim();
            const source = document.getElementById('formSource').value.trim();
            if (!text || !category) { UI.toast('الرجاء إدخال النص والتصنيف', '⚠️'); return; }
            if (type === 'dhikr') {
                const repeat = parseInt(document.getElementById('formRepeat').value) || 1;
                Dhikr.add({ text, category, repeat, source });
            } else {
                Prayers.add({ text, category, source });
            }
            form.remove();
            this.renderLists();
        });
        document.getElementById('formCancel').addEventListener('click', () => form.remove());
    },
    
    loadSettings() {
        const settings = Storage.get('settings', {});
        document.getElementById('heroTextSetting').value = settings.heroText || 'اللهم اجعل هذا العمل نورًا له، واجعله صدقة جارية عن روحه، وارفع درجته في المهديين.';
        document.getElementById('memorialTextSetting').value = settings.memorialText || 'اللهم اجعل هذا العمل صدقة جارية عن روح الطفل أحمد أيمن عفيفي، اللهم اجعله نورًا له، وارفع درجته، واغفر له وارحمه، واجمعنا به في جناتك.';
    },
    
    saveSettings() {
        const settings = {
            heroText: document.getElementById('heroTextSetting').value.trim(),
            memorialText: document.getElementById('memorialTextSetting').value.trim()
        };
        Storage.set('settings', settings);
        document.getElementById('heroText').textContent = settings.heroText;
        const memorial = document.getElementById('memorialPrayer');
        memorial.innerHTML = settings.memorialText.split('،').map(p => `<p>${p.trim()}،</p>`).join('');
        UI.toast('تم حفظ الإعدادات', '✅');
    }
};

// ============================================
// 8. SHARE MODULE
// ============================================
const Share = {
    init() {
        document.getElementById('shareButton').addEventListener('click', () => this.handleShare());
    },
    
    handleShare() {
        const url = window.location.href;
        const text = '🤲 صدقة جارية عن روح الطفل أحمد أيمن عفيفي - سبحة وأذكار وأدعية';
        
        if (navigator.share) {
            navigator.share({ title: 'صدقة جارية', text, url }).catch(() => {});
        } else {
            this.showOptions(url, text);
        }
    },
    
    showOptions(url, text) {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.style.cssText = 'display:flex!important;position:fixed;inset:0;background:var(--modal-overlay);z-index:2000;align-items:center;justify-content:center;padding:20px;';
        const content = document.createElement('div');
        content.className = 'modal-content';
        content.innerHTML = `
            <h3 style="text-align:center;margin-bottom:20px;">شارك الأجر</h3>
            <p style="text-align:center;color:var(--text-secondary);margin-bottom:20px;">شارك هذا الموقع، فربما كان سببًا في ذكر الله، ويكون لك أجر من دلّ على الخير بإذن الله.</p>
            <div style="display:grid;gap:10px;">
                <button class="share-option" data-action="copy">📱 نسخ الرابط</button>
                <button class="share-option" data-action="whatsapp">📱 WhatsApp</button>
                <button class="share-option" data-action="telegram">📱 Telegram</button>
                <button class="share-option" data-action="facebook">📱 Facebook</button>
                <button class="btn-close-modal" id="shareClose">إغلاق</button>
            </div>
        `;
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        const encoded = encodeURIComponent(text);
        const encodedUrl = encodeURIComponent(url);
        modal.querySelectorAll('.share-option').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                if (action === 'copy') {
                    navigator.clipboard?.writeText(url).then(() => UI.toast('تم نسخ الرابط', '📋'));
                } else if (action === 'whatsapp') {
                    window.open(`https://wa.me/?text=${encoded}%20${encodedUrl}`, '_blank');
                } else if (action === 'telegram') {
                    window.open(`https://t.me/share/url?url=${encodedUrl}&text=${encoded}`, '_blank');
                } else if (action === 'facebook') {
                    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, '_blank');
                }
                modal.remove();
            });
        });
        document.getElementById('shareClose').addEventListener('click', () => modal.remove());
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    }
};

// ============================================
// 9. APP INIT
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    UI.initTheme();
    UI.initNavigation();
    
    Tasbeeh.init();
    Dhikr.init();
    Prayers.init();
    Stats.init();
    Admin.init();
    Share.init();
    
    setTimeout(() => {
        Stats.updateAll();
        Tasbeeh.updateQuickStats();
    }, 100);
    
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            Stats.updateAll();
            Tasbeeh.updateQuickStats();
        }
    });
    
    console.log('🌙 صدقة جارية - عن روح الطفل أحمد أيمن عفيفي');
    console.log('📿 الموقع جاهز للاستخدام مع الانتقال التلقائي بين الأذكار');
});