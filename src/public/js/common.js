// Hardened DOM, HTTP, CSRF, Session Carrier, Theme, Multi-Language, Terms Gate, Currency, Paystack Checkout & CSV utilities for SMS
window.SMS = (() => {
  const SESSION_STORAGE_KEY = 'sms_session_token';
  const THEME_STORAGE_KEY = 'sms_theme_pref';
  // Every palette that ships with the app. Dark palettes resolve through `data-theme`
  // directly; `system` follows the operating system's light/dark setting.
  const AVAILABLE_THEMES = ['light', 'dark', 'ocean', 'midnight', 'plum', 'forest', 'sandstone', 'slate', 'gold'];
  const THEME_CHOICES = [...AVAILABLE_THEMES, 'system'];
  const THEME_LABELS = {
    light: 'Light',
    dark: 'Dark',
    ocean: 'Ocean Glass',
    midnight: 'Midnight Indigo',
    plum: 'Royal Plum',
    forest: 'Forest Green',
    sandstone: 'Sandstone',
    slate: 'Slate Grey',
    gold: 'Brown & Gold',
    system: 'System',
  };
  const LANG_STORAGE_KEY = 'sms_lang_pref';
  let csrfToken = '';
  let sessionToken = '';
  let currencySymbol = 'GH₵';
  let currencyCode = 'GHS';
  let currentUser = null;
  let googleAuthEnabled = false;
  let googleAuthMode = 'sandbox';
  let activeThemePref = 'light';
  let activeLangPref = 'en';

  const I18N_DICTIONARY = {
    fr: {
      'Overview': 'Aperçu',
      'Site Analytics': 'Analytique du site',
      'Classes & Subjects': 'Classes et matières',
      'Register Teacher': 'Inscrire un enseignant',
      'Teachers List': 'Liste des enseignants',
      'Assign Class & Subject': 'Affecter classe et matière',
      'Students': 'Élèves',
      'Timetable': 'Emploi du temps',
      'Finance & Paystack': 'Finances et Paystack',
      'Staff Accounts': 'Comptes du personnel',
      'Announcements': 'Annonces',
      'Settings': 'Paramètres',
      'Classwork, Homework, Tests & Exams': 'Devoirs, contrôles et examens',
      'My Classes & Students': 'Mes classes et élèves',
      'Profile': 'Profil',
      'My Scores': 'Mes notes',
      'Fees & Paystack': 'Frais et Paystack',
      'Fees & Billing': 'Frais et facturation',
      'Payments & Receipts': 'Paiements et reçus',
      'Student Balances': 'Soldes des élèves',
      'Sign Out': 'Déconnexion',
      'Hide Menu': 'Masquer le menu',
      'Show Menu': 'Afficher le menu',
      'Menu': 'Menu',
      'Search': 'Rechercher',
      'Clear': 'Effacer',
      'Refresh': 'Actualiser',
      'Print': 'Imprimer',
      'Close': 'Fermer',
      'Shortcuts': 'Raccourcis',
      'Currency': 'Devise',
      'School Currency': 'Devise scolaire',
      'Theme': 'Thème',
      'Language': 'Langue',
      'Terms & Conditions': 'Conditions générales',
      'Academics': 'Scolarité',
      'Administration': 'Administration',
      'Save Settings': 'Enregistrer les paramètres',
      'Search sections or records...': 'Rechercher une section ou un dossier...',
    },
    es: {
      'Overview': 'Resumen',
      'Site Analytics': 'Analítica del sitio',
      'Classes & Subjects': 'Clases y materias',
      'Register Teacher': 'Registrar docente',
      'Teachers List': 'Lista de docentes',
      'Assign Class & Subject': 'Asignar clase y materia',
      'Students': 'Estudiantes',
      'Timetable': 'Horario',
      'Finance & Paystack': 'Finanzas y Paystack',
      'Staff Accounts': 'Cuentas del personal',
      'Announcements': 'Anuncios',
      'Settings': 'Configuración',
      'Classwork, Homework, Tests & Exams': 'Tareas, pruebas y exámenes',
      'My Classes & Students': 'Mis clases y estudiantes',
      'Profile': 'Perfil',
      'My Scores': 'Mis calificaciones',
      'Fees & Paystack': 'Tasas y Paystack',
      'Fees & Billing': 'Tasas y facturación',
      'Payments & Receipts': 'Pagos y recibos',
      'Student Balances': 'Saldos estudiantiles',
      'Sign Out': 'Cerrar sesión',
      'Hide Menu': 'Ocultar menú',
      'Show Menu': 'Mostrar menú',
      'Menu': 'Menú',
      'Search': 'Buscar',
      'Clear': 'Limpiar',
      'Refresh': 'Actualizar',
      'Print': 'Imprimir',
      'Close': 'Cerrar',
      'Shortcuts': 'Accesos rápidos',
      'Currency': 'Moneda',
      'School Currency': 'Moneda escolar',
      'Theme': 'Tema',
      'Language': 'Idioma',
      'Terms & Conditions': 'Términos y condiciones',
      'Academics': 'Académico',
      'Administration': 'Administración',
      'Save Settings': 'Guardar configuración',
      'Search sections or records...': 'Buscar secciones o registros...',
    },
    pt: {
      'Overview': 'Visão geral',
      'Site Analytics': 'Análise do site',
      'Classes & Subjects': 'Turmas e disciplinas',
      'Register Teacher': 'Registar professor',
      'Teachers List': 'Lista de professores',
      'Assign Class & Subject': 'Atribuir turma e disciplina',
      'Students': 'Estudantes',
      'Timetable': 'Horário',
      'Finance & Paystack': 'Finanças e Paystack',
      'Staff Accounts': 'Contas da equipa',
      'Announcements': 'Comunicados',
      'Settings': 'Definições',
      'Classwork, Homework, Tests & Exams': 'Trabalhos, testes e exames',
      'My Classes & Students': 'Minhas turmas e alunos',
      'Profile': 'Perfil',
      'My Scores': 'Minhas notas',
      'Fees & Paystack': 'Propinas e Paystack',
      'Fees & Billing': 'Propinas e faturação',
      'Payments & Receipts': 'Pagamentos e recibos',
      'Student Balances': 'Saldos dos alunos',
      'Sign Out': 'Terminar sessão',
      'Hide Menu': 'Ocultar menu',
      'Show Menu': 'Mostrar menu',
      'Menu': 'Menu',
      'Search': 'Pesquisar',
      'Clear': 'Limpar',
      'Refresh': 'Atualizar',
      'Print': 'Imprimir',
      'Close': 'Fechar',
      'Shortcuts': 'Atalhos',
      'Currency': 'Moeda',
      'School Currency': 'Moeda escolar',
      'Theme': 'Tema',
      'Language': 'Idioma',
      'Terms & Conditions': 'Termos e condições',
      'Academics': 'Académico',
      'Administration': 'Administração',
      'Save Settings': 'Guardar definições',
      'Search sections or records...': 'Pesquisar secções ou registos...',
    },
    tw: {
      'Overview': 'Nsɛm Titiriw',
      'Site Analytics': ' Dwumadi Akontaabu',
      'Classes & Subjects': 'Adesuakuw ne Adesua',
      'Register Teacher': 'Kyerɛw Ɔkyerɛkyerɛfo',
      'Teachers List': 'Akyerɛkyerɛfo Din',
      'Assign Class & Subject': 'Kyɛ Adesuakuw ne Adesua',
      'Students': 'Adesuafo',
      'Timetable': 'Berɛ Nhyehyɛe',
      'Finance & Paystack': 'Sikasɛm ne Paystack',
      'Staff Accounts': 'Adwumayɛfo Akonta',
      'Announcements': 'Nkaebɔ',
      'Settings': 'Nhyehyɛe',
      'Classwork, Homework, Tests & Exams': 'Adesua Dwuma ne Nsɔhwɛ',
      'My Classes & Students': 'Me Adesuakuw ne Adesuafo',
      'Profile': 'Me Ho Nsɛm',
      'My Scores': 'Me Nkontaabu',
      'Fees & Paystack': 'Sukuu Ka ne Paystack',
      'Fees & Billing': 'Sukuu Ka Nhyehyɛe',
      'Payments & Receipts': 'Tua ne Risiti',
      'Student Balances': 'Adesuafo Sika Ka',
      'Sign Out': 'Pue',
      'Hide Menu': 'Fa Menu Sie',
      'Show Menu': 'Kyerɛ Menu',
      'Menu': 'Menu',
      'Search': 'Hwehwɛ',
      'Clear': 'Pepa',
      'Refresh': 'San Yi',
      'Print': 'Tintim',
      'Close': 'To Mu',
      'Shortcuts': ' Kwan Tiawa',
      'Currency': 'Sika Su',
      'School Currency': 'Sukuu Sika Su',
      'Theme': 'Ahosu',
      'Language': 'Kasa',
      'Terms & Conditions': 'Mmara ne Nhyehyɛe',
      'Academics': 'Adesua',
      'Administration': 'Ntotoe',
      'Save Settings': 'Kora Nhyehyɛe',
      'Search sections or records...': 'Hwehwɛ biribi wɔ ha...',
    },
    ar: {
      'Overview': 'نظرة عامة',
      'Site Analytics': 'تحليلات الموقع',
      'Classes & Subjects': 'الفصول والمواد',
      'Register Teacher': 'تسجيل معلم',
      'Teachers List': 'قائمة المعلمين',
      'Assign Class & Subject': 'تعيين فصل ومادة',
      'Students': 'الطلاب',
      'Timetable': 'الجدول الدراسي',
      'Finance & Paystack': 'المالية و Paystack',
      'Staff Accounts': 'حسابات الموظفين',
      'Announcements': 'الإعلانات',
      'Settings': 'الإعدادات',
      'Classwork, Homework, Tests & Exams': 'الواجبات والاختبارات والامتحانات',
      'My Classes & Students': 'فصولي وطلابي',
      'Profile': 'الملف الشخصي',
      'My Scores': 'درجاتي',
      'Fees & Paystack': 'الرسوم و Paystack',
      'Fees & Billing': 'الرسوم والفواتير',
      'Payments & Receipts': 'المدفوعات والإيصالات',
      'Student Balances': 'أرصدة الطلاب',
      'Sign Out': 'تسجيل الخروج',
      'Hide Menu': 'إخفاء القائمة',
      'Show Menu': 'إظهار القائمة',
      'Menu': 'القائمة',
      'Search': 'بحث',
      'Clear': 'مسح',
      'Refresh': 'تحديث',
      'Print': 'طباعة',
      'Close': 'إغلاق',
      'Shortcuts': 'اختصارات',
      'Currency': 'العملة',
      'School Currency': 'عملة المدرسة',
      'Theme': 'المظهر',
      'Language': 'اللغة',
      'Terms & Conditions': 'الشروط والأحكام',
      'Academics': 'الشؤون الأكاديمية',
      'Administration': 'الإدارة',
      'Save Settings': 'حفظ الإعدادات',
      'Search sections or records...': 'ابحث في الأقسام أو السجلات...',
    },
  };

  function resolveEffectiveTheme(pref) {
    const clean = String(pref || 'light').toLowerCase();
    if (clean === 'system') {
      try {
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
      } catch (_) {
        return 'light';
      }
    }
    if (AVAILABLE_THEMES.includes(clean)) return clean;
    return 'light';
  }

  function applyTheme(pref, { persistLocal = true } = {}) {
    const normalized = THEME_CHOICES.includes(String(pref || '').toLowerCase())
      ? String(pref).toLowerCase()
      : 'light';
    activeThemePref = normalized;
    const effective = resolveEffectiveTheme(normalized);
    document.documentElement.setAttribute('data-theme', effective);
    document.documentElement.setAttribute('data-theme-pref', normalized);
    if (persistLocal) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, normalized);
      } catch (_) {
        // ignore storage errors
      }
    }
    const sbTheme = document.getElementById('sb-theme-select');
    if (sbTheme && sbTheme.value !== normalized) sbTheme.value = normalized;
  }

  function translateText(str, lang) {
    const cleanKey = String(str || '').trim();
    if (!cleanKey || lang === 'en') return cleanKey;
    const dict = I18N_DICTIONARY[lang];
    return (dict && dict[cleanKey]?.trim()) || cleanKey;
  }

  function applyLanguage(lang, { persistLocal = true } = {}) {
    const normalized = ['en', 'fr', 'es', 'pt', 'tw', 'ar'].includes(String(lang || '').toLowerCase())
      ? String(lang).toLowerCase()
      : 'en';
    activeLangPref = normalized;
    document.documentElement.setAttribute('lang', normalized);
    document.documentElement.setAttribute('dir', normalized === 'ar' ? 'rtl' : 'ltr');

    if (persistLocal) {
      try {
        localStorage.setItem(LANG_STORAGE_KEY, normalized);
      } catch (_) {
        // ignore storage errors
      }
    }

    const sbLang = document.getElementById('sb-lang-select');
    if (sbLang && sbLang.value !== normalized) sbLang.value = normalized;

    const selectors = [
      '.nav-item-label',
      '.nav-btn',
      '.nav-section-label',
      '.topbar-title',
      '.card-title',
      '.sidebar-control-label',
      '.sidebar-logout-btn',
      '.sidebar-terms-btn',
      '.menu-btn-text',
      'button[data-search-btn]',
      'button[data-search-clear]',
      '#topbar-search-btn',
      '#topbar-search-clear-btn',
      '#stu-filter-btn',
      '#acc-filter-btn',
      '#tch-search-btn',
      '#usr-search-btn',
    ];

    document.querySelectorAll(selectors.join(',')).forEach((el) => {
      if (el.children.length > 0) return;
      if (el.dataset.i18nOrig === undefined) {
        el.dataset.i18nOrig = el.textContent.trim();
      }
      const orig = el.dataset.i18nOrig;
      if (!orig) return;
      el.textContent = normalized === 'en' ? orig : translateText(orig, normalized);
    });

    document.querySelectorAll('input[placeholder]').forEach((inp) => {
      if (inp.dataset.i18nPhOrig === undefined) {
        inp.dataset.i18nPhOrig = inp.getAttribute('placeholder') || '';
      }
      const orig = inp.dataset.i18nPhOrig;
      if (!orig) return;
      inp.setAttribute('placeholder', normalized === 'en' ? orig : translateText(orig, normalized));
    });

    try {
      window.dispatchEvent(new CustomEvent('sms:languagechange', { detail: { lang: normalized } }));
    } catch (_) {
      // ignore
    }
  }

  // Bootstrap saved theme & language before first paint to prevent flash
  (() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme) applyTheme(savedTheme, { persistLocal: false });
      const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang && savedLang !== 'en') {
        document.documentElement.setAttribute('lang', savedLang);
        document.documentElement.setAttribute('dir', savedLang === 'ar' ? 'rtl' : 'ltr');
        activeLangPref = savedLang;
      }
    } catch (_) {
      // ignore storage errors
    }
  })();

  function setSessionToken(tok) {
    sessionToken = String(tok || '').trim();
    try {
      if (sessionToken) {
        sessionStorage.setItem(SESSION_STORAGE_KEY, sessionToken);
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch (_) {
      // ignore storage errors
    }
  }

  function getSessionToken() {
    if (sessionToken) return sessionToken;
    try {
      sessionToken = String(sessionStorage.getItem(SESSION_STORAGE_KEY) || '').trim();
    } catch (_) {
      sessionToken = '';
    }
    return sessionToken;
  }

  function withNavSession(targetUrl, tokenOverride) {
    const urlStr = String(targetUrl || '/');
    if (!urlStr.startsWith('/') || urlStr.startsWith('//')) return urlStr;
    const tok = String(tokenOverride || getSessionToken() || '').trim();
    if (!tok) return urlStr;
    const u = new URL(urlStr, window.location.origin);
    u.searchParams.set('_st', tok);
    return `${u.pathname}${u.search}${u.hash}`;
  }

  function navigateAuthenticated(targetUrl, tokenOverride) {
    if (tokenOverride) setSessionToken(tokenOverride);
    window.location.replace(withNavSession(targetUrl, tokenOverride));
  }

  // Bootstrap fallback session token from URL on navigation & strip immediately from address bar
  (() => {
    try {
      const u = new URL(window.location.href);
      const navTok = u.searchParams.get('_st');
      if (navTok) {
        setSessionToken(navTok);
        u.searchParams.delete('_st');
        window.history.replaceState({}, '', `${u.pathname}${u.search}${u.hash}`);
      } else {
        getSessionToken();
      }
    } catch (_) {
      // ignore
    }
  })();

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(amount, symOverride) {
    const sym = symOverride || currencySymbol || 'GH₵';
    const num = Number(amount || 0);
    const formatted = `${esc(sym)} ${num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
    return `<span class="sensitive-figure">${formatted}</span>`;
  }

  function moneyPlain(amount, symOverride) {
    const sym = symOverride || currencySymbol || 'GH₵';
    const num = Number(amount || 0);
    return `${sym} ${num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  function setCurrency(code, symbol) {
    if (code) currencyCode = code;
    if (symbol) currencySymbol = symbol;
    const sbCur = document.getElementById('sb-currency-display');
    if (sbCur) {
      sbCur.textContent = `${currencyCode} (${currencySymbol})`;
    }
  }

  function getCurrency() {
    return { code: currencyCode, symbol: currencySymbol };
  }

  function toast(message, type = 'info') {
    let box = document.getElementById('toast-container');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toast-container';
      box.className = 'toast-container';
      document.body.appendChild(box);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    box.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  async function api(url, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = {
      Accept: 'application/json',
      ...(options.headers || {}),
    };
    const activeSessionTok = getSessionToken();
    if (activeSessionTok) {
      headers['X-SMS-Session'] = activeSessionTok;
    }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
    let body = options.body;
    if (body && typeof body === 'object' && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }

    const res = await fetch(url, {
      ...options,
      method,
      headers,
      body,
      credentials: 'same-origin',
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    if (data && data.sessionToken) {
      setSessionToken(data.sessionToken);
    }
    if (data && data.csrfToken) {
      csrfToken = data.csrfToken;
    }

    if (res.status === 401 && window.location.pathname.startsWith('/dashboard/')) {
      setSessionToken('');
      window.location.href = '/login?error=session_expired';
      throw new Error('Session expired. Redirecting to sign in...');
    }

    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  async function initSession() {
    const sess = await api('/api/auth/session');
    csrfToken = sess.csrfToken || '';
    currentUser = sess.user || null;
    googleAuthEnabled = Boolean(sess.googleAuthEnabled);
    googleAuthMode = String(sess.googleAuthMode || 'sandbox');
    if (sess.school) {
      setCurrency(sess.school.currency_code, sess.school.currency_symbol);
    }
    if (sess.user) {
      const userTheme = sess.user.themePreference;
      const userLang = sess.user.languagePreference;
      let storedTheme = '';
      let storedLang = '';
      try {
        storedTheme = localStorage.getItem(THEME_STORAGE_KEY) || '';
        storedLang = localStorage.getItem(LANG_STORAGE_KEY) || '';
      } catch (_) {
        // ignore
      }
      applyTheme(storedTheme || userTheme || 'light', { persistLocal: true });
      applyLanguage(storedLang || userLang || 'en', { persistLocal: true });
    } else {
      applyTheme(activeThemePref, { persistLocal: false });
      applyLanguage(activeLangPref, { persistLocal: false });
    }
    try {
      sessionStorage.removeItem('sms_privacy_masked');
      document.body?.classList.remove('privacy-masked');
    } catch (_) {
      // ignore storage errors
    }
    enhancePasswordInputs();
    installBackButtonGuard();
    if (window.location.pathname.startsWith('/dashboard/') && sess.authenticated && sess.user) {
      ensureFirstVisitTermsGate(sess.user);
    }
    return sess;
  }

  function buildTermsClausesHtml() {
    return `
      <div class="terms-clause">
        <h4>1. Portal Access &amp; Role Responsibility</h4>
        <p>Your School Management System credentials are strictly personal. You are responsible for all actions taken under your session across Superadmin, Teacher, Student, or Financial workspaces.</p>
      </div>
      <div class="terms-clause">
        <h4>2. Academic Honesty &amp; Coursework Conduct</h4>
        <p>Submitted classwork, homework, tests, exams, grades, and uploaded documents/media must be authentic, accurate, and compliant with school academic standards.</p>
      </div>
      <div class="terms-clause">
        <h4>3. Student &amp; Staff Data Confidentiality</h4>
        <p>Personal records, admission details, contact numbers, grades, and financial balances are confidential school records and may not be shared with unauthorized third parties.</p>
      </div>
      <div class="terms-clause">
        <h4>4. Fee Billing, Paystack Payments &amp; Receipts</h4>
        <p>All online payments, outbound transfers, and reversals processed through Paystack are logged with official receipt numbers and audit trails. Fraudulent or disputed chargebacks are subject to administrative review.</p>
      </div>
      <div class="terms-clause">
        <h4>5. Acceptable Portal Use &amp; Security</h4>
        <p>Users must not attempt unauthorized access, session tampering, or uploading harmful content. School Administration reserves the right to suspend accounts that violate portal policy.</p>
      </div>
    `;
  }

  function openTermsModal({ mandatory = false, user = null } = {}) {
    let backdrop = document.getElementById('sms-terms-gate-modal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'sms-terms-gate-modal';
      backdrop.className = 'terms-modal-backdrop';
      document.body.appendChild(backdrop);
    }

    const acceptedDate = user?.termsAcceptedAt
      ? String(user.termsAcceptedAt).slice(0, 16)
      : '';

    backdrop.innerHTML = `
      <div class="terms-modal-card" role="dialog" aria-modal="true" aria-labelledby="sms-terms-modal-title">
        <div class="terms-modal-head">
          <h2 class="terms-modal-title" id="sms-terms-modal-title">${
            mandatory ? 'Welcome — Review &amp; Accept Terms &amp; Conditions' : 'Terms &amp; Conditions'
          }</h2>
          <div class="terms-modal-sub">${
            mandatory
              ? 'First-time dashboard visit: please read and accept the School Management System Terms &amp; Conditions to continue.'
              : acceptedDate
              ? `Version 2026.1 — Accepted on ${esc(acceptedDate)}`
              : 'School Management System — Acceptable Use, Privacy &amp; Portal Policy (v2026.1)'
          }</div>
        </div>
        <div class="terms-scroll-body">
          ${buildTermsClausesHtml()}
        </div>
        <div class="terms-modal-foot">
          ${
            mandatory
              ? `
                <label class="terms-modal-check" for="sms-terms-gate-checkbox">
                  <input type="checkbox" id="sms-terms-gate-checkbox">
                  <span>I have read, understood, and agree to the Terms &amp; Conditions.</span>
                </label>
                <div class="terms-modal-actions">
                  <button type="button" class="btn btn-secondary btn-sm" id="sms-terms-decline-btn">Sign Out</button>
                  <button type="button" class="btn btn-primary btn-sm" id="sms-terms-accept-btn" disabled>Accept &amp; Continue</button>
                </div>
              `
              : `
                <div class="terms-modal-actions">
                  <button type="button" class="btn btn-primary btn-sm" id="sms-terms-close-btn">Close</button>
                </div>
              `
          }
        </div>
      </div>
    `;

    backdrop.classList.add('open');

    if (mandatory) {
      const chk = document.getElementById('sms-terms-gate-checkbox');
      const acceptBtn = document.getElementById('sms-terms-accept-btn');
      const declineBtn = document.getElementById('sms-terms-decline-btn');

      chk?.addEventListener('change', () => {
        if (acceptBtn) acceptBtn.disabled = !chk.checked;
      });

      acceptBtn?.addEventListener('click', async () => {
        if (!chk?.checked) return;
        acceptBtn.disabled = true;
        acceptBtn.textContent = 'Saving...';
        try {
          const res = await api('/api/auth/terms/accept', {
            method: 'POST',
            body: { accept: true },
          });
          if (res.user) currentUser = res.user;
          backdrop.classList.remove('open');
          toast('Terms & Conditions accepted. Welcome to your dashboard.', 'success');
        } catch (err) {
          toast(err.message, 'error');
          acceptBtn.disabled = false;
          acceptBtn.textContent = 'Accept & Continue';
        }
      });

      declineBtn?.addEventListener('click', () => {
        logout();
      });
    } else {
      const closeBtn = document.getElementById('sms-terms-close-btn');
      closeBtn?.addEventListener('click', () => backdrop.classList.remove('open'));
      backdrop.onclick = (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      };
    }
  }

  function ensureFirstVisitTermsGate(user) {
    if (!user || user.termsAccepted) return;
    openTermsModal({ mandatory: true, user });
  }

  function installBackButtonGuard() {
    if (!window.location.pathname.startsWith('/dashboard/')) return;
    window.addEventListener('pageshow', async (event) => {
      if (event.persisted) {
        try {
          const check = await api('/api/auth/session');
          if (!check.authenticated) {
            window.location.replace('/login');
          }
        } catch (_) {
          window.location.replace('/login');
        }
      }
    });
  }

  function enhancePasswordInputs(root = document) {
    root.querySelectorAll('input[type="password"]').forEach((inp) => {
      if (inp.dataset.pwEnhanced === '1') return;
      inp.dataset.pwEnhanced = '1';
      inp.setAttribute('spellcheck', 'false');
      inp.setAttribute('autocapitalize', 'off');

      const wrap = document.createElement('div');
      wrap.className = 'password-field-wrap';
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);

      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'pw-toggle-btn';
      toggle.textContent = 'Show';
      toggle.setAttribute('aria-label', 'Toggle password visibility');
      toggle.addEventListener('click', () => {
        const showing = inp.type === 'text';
        inp.type = showing ? 'password' : 'text';
        toggle.textContent = showing ? 'Show' : 'Hide';
      });
      wrap.appendChild(toggle);
    });
  }

  window.addEventListener('message', async (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data && event.data.type === 'SMS_GOOGLE_AUTH_DONE') {
      const targetUrl = String(event.data.targetUrl || '/login');
      const handoffToken = String(event.data.handoffToken || '').trim();

      if (handoffToken) {
        try {
          const res = await fetch('/api/auth/google/handoff', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ handoffToken }),
          });
          const data = await res.json();
          if (data && data.ok && data.redirectTo) {
            navigateAuthenticated(data.redirectTo, data.sessionToken);
            return;
          }
        } catch (_) {
          // Fall back to targetUrl below
        }
      }

      if (targetUrl.startsWith('/') && !targetUrl.startsWith('//')) {
        navigateAuthenticated(targetUrl);
      }
    }
  });

  function startGoogleAuth(baseUrl = '/auth/google') {
    const resolvedBaseUrl = baseUrl.includes('mode=link') ? withNavSession(baseUrl) : baseUrl;
    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch (_) {
        return true;
      }
    })();

    // Only open a top-level popup when redirecting to external accounts.google.com (which sends X-Frame-Options: DENY).
    // In interactive sandbox mode, navigate directly inside the current frame so there is zero cross-window split.
    if (inIframe && googleAuthMode === 'live') {
      const sep = resolvedBaseUrl.includes('?') ? '&' : '?';
      const popupUrl = `${resolvedBaseUrl}${sep}popup=1`;
      const w = 520;
      const h = 640;
      const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - w) / 2));
      const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - h) / 2));
      const popup = window.open(
        popupUrl,
        'sms_google_oauth',
        `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
      );
      if (popup) {
        popup.focus();
        return;
      }
    }
    window.location.href = resolvedBaseUrl;
  }

  function configureGoogleLinkButton(btnId = 'google-link-btn') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('linked') === 'google') {
      toast('Google Sign-In linked to your account.', 'success');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('oauth_error')) {
      const reason = params.get('oauth_error');
      const msg =
        reason === 'google_already_linked'
          ? 'That Google account is already linked to another school user.'
          : 'Could not link Google account.';
      toast(msg, 'error');
      window.history.replaceState({}, '', window.location.pathname);
    }

    const gBtn = document.getElementById(btnId);
    if (!gBtn) return;

    if (currentUser && currentUser.googleLinked) {
      gBtn.classList.remove('hidden');
      gBtn.textContent = 'Google Linked';
      gBtn.href = '#';
      gBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        if (!confirm('Unlink Google Sign-In from your school account?')) return;
        try {
          await api('/api/auth/google/unlink', { method: 'POST' });
          toast('Google Sign-In unlinked.', 'success');
          navigateAuthenticated(window.location.pathname);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
      return;
    }

    if (!googleAuthEnabled) {
      gBtn.classList.add('hidden');
    } else {
      gBtn.classList.remove('hidden');
      gBtn.addEventListener('click', (e) => {
        e.preventDefault();
        startGoogleAuth('/auth/google?mode=link');
      });
    }
  }

  // Two-factor authentication settings (profile section, all dashboards).
  // Wires the enable / confirm / disable controls when they are present.
  function initTwoFactorSettings() {
    const statusEl = document.getElementById('two-factor-status');
    const enableBox = document.getElementById('two-factor-enable-box');
    const enableBtn = document.getElementById('two-factor-enable-btn');
    const confirmForm = document.getElementById('two-factor-confirm-form');
    const disableForm = document.getElementById('two-factor-disable-form');
    const feedbackEl = document.getElementById('two-factor-feedback');
    if (!statusEl || !enableBtn) return;

    function syncStatus() {
      const enabled = Boolean(currentUser && currentUser.twoFactorEnabled);
      statusEl.textContent = enabled ? 'Status: on' : 'Status: off';
      enableBox.classList.toggle('hidden', enabled);
      confirmForm.classList.toggle('hidden', enabled);
      disableForm.classList.toggle('hidden', !enabled);
    }

    function showFeedback(message, type = 'info') {
      if (!feedbackEl) return;
      feedbackEl.textContent = message;
      feedbackEl.className = `alert alert-${type}`;
      feedbackEl.classList.remove('hidden');
    }

    enableBtn.addEventListener('click', async () => {
      enableBtn.disabled = true;
      try {
        await api('/api/auth/2fa/setup', { method: 'POST' });
        enableBox.classList.add('hidden');
        confirmForm.classList.remove('hidden');
        showFeedback('A confirmation code has been sent to your email. Enter it to finish enabling two-factor authentication.', 'info');
      } catch (err) {
        showFeedback(err.message, 'error');
      } finally {
        enableBtn.disabled = false;
      }
    });

    confirmForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = document.getElementById('two-factor-setup-code').value.trim();
      try {
        await api('/api/auth/2fa/setup/confirm', { method: 'POST', body: { code } });
        if (currentUser) currentUser.twoFactorEnabled = true;
        syncStatus();
        showFeedback('Two-factor authentication is now enabled.', 'success');
      } catch (err) {
        showFeedback(err.message, 'error');
      }
    });

    disableForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = document.getElementById('two-factor-disable-password').value;
      try {
        await api('/api/auth/2fa/disable', { method: 'POST', body: { currentPassword } });
        if (currentUser) currentUser.twoFactorEnabled = false;
        syncStatus();
        showFeedback('Two-factor authentication has been disabled.', 'success');
      } catch (err) {
        showFeedback(err.message, 'error');
      }
    });

    syncStatus();
  }

  function initPrivacyToggle(btnId = 'privacy-toggle-btn') {
    const btn = document.getElementById(btnId);
    const saved = sessionStorage.getItem('sms_privacy_masked') === '1';
    if (saved) {
      document.body.classList.add('privacy-masked');
    }
    if (!btn) return;
    const syncLabel = () => {
      const masked = document.body.classList.contains('privacy-masked');
      btn.textContent = masked ? 'Show Figures' : 'Hide Figures';
    };
    syncLabel();
    btn.addEventListener('click', () => {
      document.body.classList.toggle('privacy-masked');
      const masked = document.body.classList.contains('privacy-masked');
      sessionStorage.setItem('sms_privacy_masked', masked ? '1' : '0');
      syncLabel();
    });
  }

  async function logout() {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch (_) {
      // proceed to login regardless
    }
    setSessionToken('');
    try {
      sessionStorage.clear();
    } catch (_) {
      // ignore
    }
    window.location.replace('/login');
  }

  function syncSidebarToggleLabel() {
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (!mobileBtn || !sidebar) return;

    const isMobile = window.innerWidth <= 900;
    const isVisible = isMobile
      ? sidebar.classList.contains('open')
      : !document.body.classList.contains('sidebar-collapsed');

    if (backdrop) {
      backdrop.classList.toggle('open', isMobile && isVisible);
    }

    const labelSpan = mobileBtn.querySelector('.menu-btn-text');
    const labelText = isVisible ? 'Hide Menu' : 'Show Menu';
    if (labelSpan) {
      labelSpan.dataset.i18nOrig = labelText;
      labelSpan.textContent = translateText(labelText, activeLangPref);
    } else {
      mobileBtn.textContent = translateText(labelText, activeLangPref);
    }
    mobileBtn.setAttribute('aria-expanded', isVisible ? 'true' : 'false');
    mobileBtn.setAttribute('title', isVisible ? 'Hide sidebar menu' : 'Show sidebar menu');
  }

  function activateSection(sec, onSectionChange) {
    const navBtns = document.querySelectorAll('.nav-btn[data-section]');
    const sidebar = document.getElementById('sidebar');
    navBtns.forEach((b) => b.classList.toggle('active', b.dataset.section === sec));
    const activeBtn = document.querySelector(`.nav-btn[data-section="${sec}"]`);
    const titleEl = document.getElementById('topbar-title');
    const subtitleEl = document.getElementById('topbar-subtitle');
    if (titleEl && activeBtn) {
      const labelEl = activeBtn.querySelector('.nav-item-label');
      const rawTitle =
        activeBtn.dataset.title ||
        labelEl?.dataset.i18nOrig ||
        activeBtn.dataset.i18nOrig ||
        (labelEl ? labelEl.textContent.trim() : activeBtn.textContent.trim());
      titleEl.dataset.i18nOrig = rawTitle;
      titleEl.textContent = translateText(rawTitle, activeLangPref);
    }
    if (subtitleEl && activeBtn) {
      subtitleEl.textContent = activeBtn.dataset.subtitle || '';
      subtitleEl.classList.toggle('hidden', !activeBtn.dataset.subtitle);
    }
    if (sidebar && window.innerWidth <= 900) {
      sidebar.classList.remove('open');
      syncSidebarToggleLabel();
    }
    document.querySelectorAll('.module-panel').forEach((p) => {
      p.classList.toggle('hidden', p.id !== `sec-${sec}`);
    });
    if (sec === 'announcements') markAnnouncementsRead();
    if (sec === 'overview') refreshOverviewCalendar();
    if (sec === 'notes') refreshNotes();
    else closeNotes();
    if (onSectionChange) onSectionChange(sec);
  }

  let navSectionHandler = null;

  function initNavigation(onSectionChange) {
    navSectionHandler = onSectionChange || navSectionHandler;
    const navBtns = document.querySelectorAll('.nav-btn[data-section]');
    const sidebar = document.getElementById('sidebar');
    const mobileBtn = document.getElementById('mobile-menu-btn');

    if (sidebar && !document.getElementById('sidebar-backdrop')) {
      const backdrop = document.createElement('div');
      backdrop.id = 'sidebar-backdrop';
      backdrop.className = 'sidebar-backdrop';
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', () => {
        sidebar.classList.remove('open');
        syncSidebarToggleLabel();
      });
    }

    try {
      if (window.innerWidth > 900 && window.sessionStorage.getItem('sms_sidebar_collapsed') === '1') {
        document.body.classList.add('sidebar-collapsed');
      }
    } catch (_e) {
      // ignore storage errors
    }

    if (mobileBtn && sidebar) {
      mobileBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>' +
        '<span class="menu-btn-text">Hide Menu</span>';

      mobileBtn.addEventListener('click', () => {
        if (window.innerWidth <= 900) {
          sidebar.classList.toggle('open');
        } else {
          const collapsed = document.body.classList.toggle('sidebar-collapsed');
          try {
            window.sessionStorage.setItem('sms_sidebar_collapsed', collapsed ? '1' : '0');
          } catch (_e) {
            // ignore storage errors
          }
        }
        syncSidebarToggleLabel();
      });

      window.addEventListener('resize', syncSidebarToggleLabel);
      syncSidebarToggleLabel();
    }

    const topbar = document.querySelector('.topbar');
    if (topbar && !topbar.querySelector('.topbar-date-chip')) {
      const chip = document.createElement('div');
      chip.className = 'topbar-date-chip';
      const formattedDate = new Intl.DateTimeFormat('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date());
      chip.innerHTML = `<span class="topbar-live-dot" aria-hidden="true"></span><span>${esc(formattedDate)}</span>`;
      topbar.appendChild(chip);
    }

    initUniversalSearch();
    initTopbarSearch(onSectionChange);
    initThemeAndLanguageControls();
    initScrollGlassEffect();

    const termsBtn = document.getElementById('open-terms-btn');
    if (termsBtn && !termsBtn.dataset.boundTerms) {
      termsBtn.dataset.boundTerms = '1';
      termsBtn.addEventListener('click', () => {
        openTermsModal({ mandatory: false, user: currentUser });
      });
    }

    navBtns.forEach((btn) => {
      btn.addEventListener('click', () => activateSection(btn.dataset.section, onSectionChange));
    });

    document.addEventListener('click', (e) => {
      const jumpTile = e.target.closest('[data-nav-jump]');
      if (!jumpTile) return;
      const targetSec = jumpTile.dataset.navJump;
      const matchingNav = document.querySelector(`.nav-btn[data-section="${targetSec}"]`);
      if (matchingNav) {
        matchingNav.click();
      } else {
        activateSection(targetSec, onSectionChange);
      }
    });
  }

  function applySearchBar(bar) {
    if (!bar) return { matched: 0, total: 0 };
    const input = bar.querySelector('.search-bar-input');
    const clearBtn = bar.querySelector('[data-search-clear]');
    const rawQ = String(input?.value || '').trim();
    const q = rawQ.toLowerCase();
    if (clearBtn) clearBtn.classList.toggle('hidden', !q);

    const tbodyId = bar.dataset.searchTbody;
    const listId = bar.dataset.searchList;
    const matrixId = bar.dataset.searchMatrix;

    if (tbodyId) {
      const tbody = document.getElementById(tbodyId);
      if (!tbody) return { matched: 0, total: 0 };
      bar._applying = true;
      try {
        tbody.querySelectorAll('tr.search-no-match-row').forEach((r) => r.remove());
        const dataRows = Array.from(tbody.querySelectorAll('tr')).filter(
          (r) => !r.querySelector('.empty-state') && !r.classList.contains('search-no-match-row')
        );
        let matched = 0;
        for (const row of dataRows) {
          const ok = !q || row.textContent.toLowerCase().includes(q);
          row.classList.toggle('hidden', !ok);
          if (ok) matched += 1;
        }
        if (q && dataRows.length > 0 && matched === 0) {
          const noRow = document.createElement('tr');
          noRow.className = 'search-no-match-row';
          noRow.innerHTML = `<td colspan="12" class="empty-state">No matching records for "${esc(rawQ)}".</td>`;
          tbody.appendChild(noRow);
        }
        return { matched, total: dataRows.length };
      } finally {
        bar._applying = false;
      }
    }

    if (listId) {
      const listEl = document.getElementById(listId);
      if (!listEl) return { matched: 0, total: 0 };
      bar._applying = true;
      try {
        listEl.querySelectorAll('.search-no-match-box').forEach((n) => n.remove());
        const items = Array.from(listEl.children).filter(
          (c) => !c.classList.contains('empty-state') && !c.classList.contains('search-no-match-box')
        );
        let matched = 0;
        for (const item of items) {
          const ok = !q || item.textContent.toLowerCase().includes(q);
          item.classList.toggle('hidden', !ok);
          if (ok) matched += 1;
        }
        if (q && items.length > 0 && matched === 0) {
          const box = document.createElement('div');
          box.className = 'empty-state search-no-match-box';
          box.textContent = `No matching items for "${rawQ}".`;
          listEl.appendChild(box);
        }
        return { matched, total: items.length };
      } finally {
        bar._applying = false;
      }
    }

    if (matrixId) {
      const matrixEl = document.getElementById(matrixId);
      if (!matrixEl) return { matched: 0, total: 0 };
      bar._applying = true;
      try {
        matrixEl.querySelectorAll('.search-no-match-box').forEach((n) => n.remove());
        const slotCards = Array.from(matrixEl.querySelectorAll('.tt-slot-card'));
        let matched = 0;
        for (const card of slotCards) {
          const ok = !q || card.textContent.toLowerCase().includes(q);
          card.classList.toggle('hidden', !ok);
          if (ok) matched += 1;
        }
        if (q && slotCards.length > 0 && matched === 0) {
          const box = document.createElement('div');
          box.className = 'empty-state search-no-match-box';
          box.style.marginBottom = '10px';
          box.textContent = `No timetable lessons matching "${rawQ}".`;
          matrixEl.prepend(box);
        }
        return { matched, total: slotCards.length };
      } finally {
        bar._applying = false;
      }
    }

    return { matched: 0, total: 0 };
  }

  function initUniversalSearch(root = document) {
    root.querySelectorAll('.search-bar').forEach((bar) => {
      if (bar.dataset.searchBound === '1') return;
      bar.dataset.searchBound = '1';

      const input = bar.querySelector('.search-bar-input');
      const btn = bar.querySelector('[data-search-btn]');
      const clearBtn = bar.querySelector('[data-search-clear]');

      if (btn) {
        btn.addEventListener('click', () => {
          applySearchBar(bar);
        });
      }
      if (input) {
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (btn) btn.click();
            else applySearchBar(bar);
          }
        });
        input.addEventListener('search', () => {
          if (!input.value.trim()) {
            if (clearBtn && !clearBtn.classList.contains('hidden')) clearBtn.click();
            else applySearchBar(bar);
          }
        });
      }
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          if (input) input.value = '';
          applySearchBar(bar);
        });
      }

      const targetId =
        bar.dataset.searchTbody || bar.dataset.searchList || bar.dataset.searchMatrix;
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (targetEl && typeof MutationObserver !== 'undefined') {
        const observer = new MutationObserver(() => {
          if (bar._applying) return;
          if (input && input.value.trim()) {
            applySearchBar(bar);
          }
        });
        observer.observe(targetEl, { childList: true });
      }
    });
  }

  function initTopbarSearch(onSectionChange) {
    const form = document.getElementById('topbar-search-form');
    const input = document.getElementById('topbar-search-input');
    const clearBtn = document.getElementById('topbar-search-clear-btn');
    if (!form || !input) return;

    function runTopbarSearch(rawQuery) {
      const q = String(rawQuery || '').trim();
      if (clearBtn) clearBtn.classList.toggle('hidden', !q);

      const activePanel = document.querySelector('.module-panel:not(.hidden)');
      let ranInPanel = false;
      let matchedTotal = 0;

      if (activePanel) {
        const visibleSubPane = activePanel.querySelector('.subtab-pane:not(.hidden)');
        const scope = visibleSubPane || activePanel;

        scope.querySelectorAll('.search-bar').forEach((bar) => {
          const inp = bar.querySelector('.search-bar-input');
          if (inp) {
            inp.value = q;
            const res = applySearchBar(bar);
            matchedTotal += res.matched;
            ranInPanel = true;
          }
        });

        scope.querySelectorAll('[data-server-search-input]').forEach((srvInput) => {
          srvInput.value = q;
          const btnId = srvInput.dataset.serverSearchBtn;
          const srvBtn = btnId ? document.getElementById(btnId) : null;
          if (srvBtn) {
            srvBtn.click();
            ranInPanel = true;
          }
        });
      }

      if (q && (!ranInPanel || matchedTotal === 0)) {
        const qLower = q.toLowerCase();
        const navMatch = Array.from(document.querySelectorAll('.nav-btn[data-section]')).find(
          (b) => {
            const label = (b.dataset.title || b.textContent || '').trim().toLowerCase();
            return label.includes(qLower) || String(b.dataset.section || '').includes(qLower);
          }
        );
        if (navMatch && !navMatch.classList.contains('active')) {
          activateSection(navMatch.dataset.section, onSectionChange);
          toast(
            `Opened ${navMatch.dataset.title || navMatch.textContent.trim()}`,
            'info'
          );
          return;
        }
      }

      if (q && !ranInPanel) {
        toast(`No searchable list on this screen for "${q}".`, 'info');
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      runTopbarSearch(input.value);
    });

    input.addEventListener('search', () => {
      if (!input.value.trim()) runTopbarSearch('');
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        input.value = '';
        runTopbarSearch('');
      });
    }
  }

  async function savePreferencesRemote(partial) {
    if (!currentUser) return;
    try {
      const res = await api('/api/auth/preferences', {
        method: 'PATCH',
        body: partial,
      });
      if (res.user) currentUser = res.user;
    } catch (_) {
      // keep local preference even if offline
    }
  }

  function initThemeAndLanguageControls() {
    const themeSel = document.getElementById('sb-theme-select');
    if (themeSel && themeSel.dataset.prefBound !== '1') {
      themeSel.dataset.prefBound = '1';
      themeSel.value = activeThemePref;
      themeSel.addEventListener('change', () => {
        applyTheme(themeSel.value, { persistLocal: true });
        savePreferencesRemote({ theme: themeSel.value });
      });
    }

    const langSel = document.getElementById('sb-lang-select');
    if (langSel && langSel.dataset.prefBound !== '1') {
      langSel.dataset.prefBound = '1';
      langSel.value = activeLangPref;
      langSel.addEventListener('change', () => {
        applyLanguage(langSel.value, { persistLocal: true });
        savePreferencesRemote({ language: langSel.value });
      });
    }

    applyTheme(activeThemePref, { persistLocal: false });
    applyLanguage(activeLangPref, { persistLocal: false });
  }

  function initScrollGlassEffect() {
    if (window.__smsScrollGlassBound) return;
    window.__smsScrollGlassBound = true;
    const onScroll = () => {
      document.body?.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  const KPI_ICONS = {
    layers:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    users:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    graduation:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
    wallet:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>',
    book:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    clipboard:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6"/><path d="M9 16h6"/></svg>',
    trending:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    alert:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
  };

  function kpiCard({ label, value, sub = '', icon = 'layers', tone = 'blue', valueStyle = '' }) {
    const svg = KPI_ICONS[icon] || KPI_ICONS.layers;
    return `<div class="kpi-card kpi-tone-${esc(tone)}">
      <div class="kpi-head">
        <div class="kpi-label">${label}</div>
        <span class="kpi-icon-box" aria-hidden="true">${svg}</span>
      </div>
      <div class="kpi-value"${valueStyle ? ` style="${valueStyle}"` : ''}>${value}</div>
      ${sub ? `<div class="kpi-sub">${sub}</div>` : '<div class="kpi-sub kpi-sub-spacer">&nbsp;</div>'}
    </div>`;
  }

  function renderTimetableMatrix(targetOrId, items = [], options = {}) {
    const container =
      typeof targetOrId === 'string' ? document.getElementById(targetOrId) : targetOrId;
    if (!container) return;

    const {
      showClass = true,
      showTeacher = true,
      deleteAttr = '',
      emptyMessage = 'No timetable lessons scheduled yet.',
    } = options;

    const list = Array.isArray(items) ? items : [];
    const hasSaturday = list.some(
      (r) => String(r.day_of_week || '').toLowerCase() === 'saturday'
    );
    const days = hasSaturday
      ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    const headHtml = `
      <thead>
        <tr>
          <th class="tt-time-col">Time</th>
          ${days.map((d) => `<th>${esc(d)}</th>`).join('')}
        </tr>
      </thead>
    `;

    if (!list.length) {
      container.innerHTML = `
        <div class="timetable-matrix-wrap">
          <table class="timetable-matrix">
            ${headHtml}
            <tbody>
              <tr>
                <td colspan="${days.length + 1}" class="empty-state">${esc(emptyMessage)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    const slotMap = new Map();
    for (const row of list) {
      const start = String(row.start_time || '').slice(0, 5);
      const end = String(row.end_time || '').slice(0, 5);
      const key = `${start}|${end}`;
      if (!slotMap.has(key)) {
        slotMap.set(key, { start, end, byDay: {} });
      }
      const dayKey = String(row.day_of_week || '').trim();
      const entry = slotMap.get(key);
      if (!entry.byDay[dayKey]) entry.byDay[dayKey] = [];
      entry.byDay[dayKey].push(row);
    }

    const sortedBands = Array.from(slotMap.values()).sort((a, b) => {
      if (a.start !== b.start) return a.start.localeCompare(b.start);
      return a.end.localeCompare(b.end);
    });

    const bodyRows = sortedBands
      .map((band) => {
        const dayCells = days
          .map((day) => {
            const matches = band.byDay[day] || [];
            if (!matches.length) {
              return '<td><div class="tt-empty-slot">-</div></td>';
            }
            const cards = matches
              .map((m) => {
                const metaLines = [];
                if (showClass && m.class_name) {
                  metaLines.push(`<strong>${esc(m.class_name)}</strong>`);
                }
                if (showTeacher && m.teacher_name) {
                  metaLines.push(`Teacher: ${esc(m.teacher_name)}`);
                }
                if (m.room) {
                  metaLines.push(`Room: ${esc(m.room)}`);
                }
                return `
                  <div class="tt-slot-card">
                    ${m.subject_code ? `<span class="tt-slot-code">${esc(m.subject_code)}</span>` : ''}
                    <div class="tt-slot-subj">${esc(m.subject_name || '-')}</div>
                    ${metaLines.length ? `<div class="tt-slot-meta">${metaLines.join('<br>')}</div>` : ''}
                    ${
                      deleteAttr && m.id
                        ? `<div class="tt-slot-actions"><button type="button" class="btn btn-danger btn-sm" ${deleteAttr}="${m.id}">Remove</button></div>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('');
            return `<td>${cards}</td>`;
          })
          .join('');

        return `
          <tr>
            <td class="tt-time-cell">${esc(band.start)} - ${esc(band.end)}</td>
            ${dayCells}
          </tr>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="timetable-matrix-wrap">
        <table class="timetable-matrix">
          ${headHtml}
          <tbody>${bodyRows}</tbody>
        </table>
      </div>
    `;
  }

  function statusBadge(status) {
    const s = String(status || '').toLowerCase();
    if (
      [
        'active',
        'paid',
        'present',
        'published',
        'approved',
        'balanced',
        'verified',
        'completed',
        'enrolled',
        'success',
      ].includes(s)
    ) {
      return `<span class="badge badge-success">${esc(status)}</span>`;
    }
    if (['partial', 'late', 'pending', 'important', 'excused'].includes(s)) {
      return `<span class="badge badge-warning">${esc(status)}</span>`;
    }
    if (
      [
        'unpaid',
        'absent',
        'inactive',
        'suspended',
        'locked',
        'rejected',
        'discrepancy',
        'urgent',
        'failed',
        'abandoned',
        'reversed',
      ].includes(s)
    ) {
      return `<span class="badge badge-danger">${esc(status)}</span>`;
    }
    return `<span class="badge badge-neutral">${esc(status || 'N/A')}</span>`;
  }

  function exportCsv(filename, headers, rows) {
    const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      headers.map(csvCell).join(','),
      ...rows.map((row) => row.map(csvCell).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function bindCurrencySelect(selectId, endpoint, onChanged) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    sel.addEventListener('change', async () => {
      try {
        const res = await api(endpoint, {
          method: 'PATCH',
          body: { currencyCode: sel.value },
        });
        setCurrency(res.currency.code, res.currency.symbol);
        toast(`Active currency updated to ${res.currency.code} (${res.currency.symbol})`, 'success');
        if (onChanged) await onChanged();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  function populateCurrencyOptions(selectId, currencies = [], activeCode = 'GHS') {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    sel.innerHTML = currencies
      .map(
        (c) =>
          `<option value="${esc(c.code)}" ${c.code === activeCode ? 'selected' : ''}>${esc(c.symbol)} - ${esc(c.code)}</option>`
      )
      .join('');
  }

  function openPaystackCheckout(tx, { verifyEndpoint, abandonEndpoint, onSuccess } = {}) {
    if (tx.gatewayMode !== 'sandbox' && tx.authorizationUrl) {
      window.location.href = tx.authorizationUrl;
      return;
    }

    let modal = document.getElementById('paystack-checkout-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'paystack-checkout-modal';
      modal.className = 'modal-backdrop';
      document.body.appendChild(modal);
    }

    let activeChannel = tx.channel || 'mobile_money';
    const channels = [
      { id: 'mobile_money', label: 'Mobile Money' },
      { id: 'card', label: 'Card' },
      { id: 'bank_transfer', label: 'Bank' },
      { id: 'ussd', label: 'USSD' },
    ];

    function renderChannelDetails(ch) {
      if (ch === 'mobile_money') {
        return `
          <div class="form-group">
            <label>Mobile Money Network</label>
            <select id="psk-sim-provider">
              <option>MTN Mobile Money</option>
              <option>Telecel Cash</option>
              <option>AirtelTigo Money</option>
            </select>
          </div>
          <div class="form-group">
            <label>Subscriber Mobile Number</label>
            <input type="text" placeholder="Enter mobile wallet number" autocomplete="off">
          </div>`;
      }
      if (ch === 'card') {
        return `
          <div class="form-group">
            <label>Card Number</label>
            <input type="password" value="0000000000004081" autocomplete="off" aria-label="Masked card">
          </div>
          <div class="form-grid">
            <div class="form-group"><label>Expiry</label><input type="text" placeholder="MM/YY" autocomplete="off"></div>
            <div class="form-group"><label>CVV</label><input type="password" value="000" autocomplete="off"></div>
          </div>`;
      }
      if (ch === 'bank_transfer') {
        return `<div class="alert alert-info" style="margin:6px 0;">Authorize Paystack bank settlement for reference <strong>${esc(tx.reference)}</strong>.</div>`;
      }
      return `<div class="alert alert-info" style="margin:6px 0;">Authorize Paystack USSD prompt for reference <strong>${esc(tx.reference)}</strong>.</div>`;
    }

    function renderModal() {
      modal.innerHTML = `
        <div class="paystack-modal-box">
          <div class="paystack-top">
            <div class="paystack-brand">
              <span class="paystack-bars"><span></span><span></span><span></span></span>
              <span>paystack</span>
            </div>
            <div style="text-align:right;font-size:12px;">
              <div style="color:#94a3b8;">${esc(tx.payerEmail)}</div>
              <div style="font-weight:800;font-size:15px;color:#38bdf8;">${esc(moneyPlain(tx.amount, tx.currencySymbol))}</div>
            </div>
          </div>
          <div class="paystack-body">
            <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">
              Student: <strong>${esc(tx.student?.name || '')}</strong> (${esc(tx.student?.admissionNumber || '')})<br>
              Reference: <code>${esc(tx.reference)}</code>
            </div>
            <div class="paystack-channels">
              ${channels
                .map(
                  (c) =>
                    `<button type="button" class="paystack-ch-btn ${activeChannel === c.id ? 'active' : ''}" data-psk-ch="${c.id}">${esc(c.label)}</button>`
                )
                .join('')}
            </div>
            <div id="psk-ch-fields">${renderChannelDetails(activeChannel)}</div>
            <div style="display:flex;gap:8px;margin-top:16px;">
              <button type="button" class="btn btn-paystack" style="flex:1;" id="psk-authorize-btn">
                Pay ${esc(moneyPlain(tx.amount, tx.currencySymbol))}
              </button>
              <button type="button" class="btn btn-secondary" id="psk-cancel-btn">Cancel</button>
            </div>
          </div>
        </div>
      `;

      modal.querySelectorAll('[data-psk-ch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeChannel = btn.dataset.pskCh;
          renderModal();
        });
      });

      modal.querySelector('#psk-authorize-btn').addEventListener('click', async (e) => {
        e.target.disabled = true;
        e.target.textContent = 'Verifying with Paystack...';
        try {
          const verified = await api(verifyEndpoint, {
            method: 'POST',
            body: { reference: tx.reference, channel: activeChannel },
          });
          modal.classList.remove('open');
          toast(`Paystack payment verified - Receipt ${verified.receiptNumber}`, 'success');
          if (onSuccess) await onSuccess(verified);
        } catch (err) {
          toast(err.message, 'error');
          e.target.disabled = false;
          e.target.textContent = `Pay ${moneyPlain(tx.amount, tx.currencySymbol)}`;
        }
      });

      modal.querySelector('#psk-cancel-btn').addEventListener('click', async () => {
        modal.classList.remove('open');
        if (abandonEndpoint) {
          try {
            await api(abandonEndpoint, { method: 'POST', body: { reference: tx.reference } });
          } catch (_) {
            // ignore
          }
        }
      });
    }

    renderModal();
    modal.classList.add('open');
  }

  function formatBytes(bytes) {
    const num = Number(bytes || 0);
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
    return `${(num / (1024 * 1024)).toFixed(2)} MB`;
  }

  function renderMediaAttachments(attachments = [], options = {}) {
    if (!Array.isArray(attachments) || !attachments.length) return '';
    const compact = Boolean(options.compact);

    if (compact) {
      return `<div class="subject-badges-wrap">${attachments
        .map((att) => {
          const viewUrl = esc(withNavSession(att.url));
          const dlUrl = esc(withNavSession(att.downloadUrl || `${att.url}?download=1`));
          const kindLabel = String(att.mediaKind || 'file').toUpperCase();
          const targetHref = att.mediaKind === 'document' ? dlUrl : viewUrl;
          return `<a href="${targetHref}" target="_blank" rel="noopener" class="subject-badge-tag" style="text-decoration:none;"><strong>${esc(kindLabel)}</strong>, ${esc(att.originalName)}</a>`;
        })
        .join('')}</div>`;
    }

    return `<div class="media-gallery">${attachments
      .map((att) => {
        const viewUrl = esc(withNavSession(att.url));
        const dlUrl = esc(withNavSession(att.downloadUrl || `${att.url}?download=1`));
        const sizeLabel = esc(formatBytes(att.sizeBytes));
        const kind = String(att.mediaKind || 'document').toLowerCase();

        if (kind === 'image') {
          return `<div class="media-item-card">
            <a href="${viewUrl}" target="_blank" rel="noopener">
              <img src="${viewUrl}" alt="${esc(att.originalName)}" class="media-thumb-img" loading="lazy">
            </a>
            <div class="media-item-meta">
              <span class="media-item-name" title="${esc(att.originalName)}">${esc(att.originalName)}</span>
              <span class="media-item-sub">Image, ${sizeLabel}, <a href="${dlUrl}">Download</a></span>
            </div>
          </div>`;
        }

        if (kind === 'video') {
          return `<div class="media-item-card media-item-video">
            <video controls preload="metadata" src="${viewUrl}" class="media-video-player"></video>
            <div class="media-item-meta">
              <span class="media-item-name" title="${esc(att.originalName)}">${esc(att.originalName)}</span>
              <span class="media-item-sub">Video, ${sizeLabel}, <a href="${dlUrl}">Download</a></span>
            </div>
          </div>`;
        }

        if (kind === 'pdf') {
          return `<div class="media-item-card media-item-doc">
            <div class="media-doc-badge">PDF</div>
            <div class="media-item-meta">
              <span class="media-item-name" title="${esc(att.originalName)}">${esc(att.originalName)}</span>
              <span class="media-item-sub">${sizeLabel}, <a href="${viewUrl}" target="_blank" rel="noopener">Open PDF</a>, <a href="${dlUrl}">Download</a></span>
            </div>
          </div>`;
        }

        return `<div class="media-item-card media-item-doc">
          <div class="media-doc-badge">DOC</div>
          <div class="media-item-meta">
            <span class="media-item-name" title="${esc(att.originalName)}">${esc(att.originalName)}</span>
            <span class="media-item-sub">${sizeLabel}, <a href="${dlUrl}">Download File</a></span>
          </div>
        </div>`;
      })
      .join('')}</div>`;
  }

  /* ---------------- PROFILE PHOTO AVATARS (Side Panel + Profile Pages) ---------------- */
  const AVATAR_CONTROLS = [];

  function initialsOf(name) {
    const parts = String(name || '')
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return 'SC';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  function avatarUrlWithBust(url) {
    if (!url) return '';
    return url.includes('?') ? `${url}&t=${Date.now()}` : `${url}?t=${Date.now()}`;
  }

  function renderAvatarControl(cfg) {
    const user = currentUser || {};
    const url = user.avatarUrl || '';
    const img = document.getElementById(cfg.imgId);
    const fallback = document.getElementById(cfg.initialsId);
    const removeBtn = document.getElementById(cfg.removeId);

    if (fallback) fallback.textContent = initialsOf(user.fullName || user.username);
    if (img) {
      if (url) {
        img.src = avatarUrlWithBust(url);
        img.classList.remove('hidden');
        if (fallback) fallback.classList.add('hidden');
      } else {
        img.removeAttribute('src');
        img.classList.add('hidden');
        if (fallback) fallback.classList.remove('hidden');
      }
    }
    if (removeBtn) removeBtn.classList.toggle('hidden', !url);
  }

  function renderAllAvatars() {
    AVATAR_CONTROLS.forEach(renderAvatarControl);
  }

  async function uploadAvatarFile(cfg, file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      toast('Profile photos must be a JPG, PNG, WEBP or GIF image.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('Profile photos must be 2 MB or smaller.', 'error');
      return;
    }
    const form = new FormData();
    form.append('avatar', file);
    const changeBtn = document.getElementById(cfg.changeId);
    if (changeBtn) changeBtn.disabled = true;
    try {
      const data = await api('/api/auth/avatar', { method: 'POST', body: form });
      if (currentUser) currentUser.avatarUrl = data.avatarUrl || '';
      document.dispatchEvent(
        new CustomEvent('sms:avatarchanged', { detail: { avatarUrl: data.avatarUrl || '' } })
      );
      renderAllAvatars();
      toast(data.message || 'Profile photo updated.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      if (changeBtn) changeBtn.disabled = false;
      const input = document.getElementById(cfg.inputId);
      if (input) input.value = '';
    }
  }

  async function removeAvatarFile() {
    try {
      const data = await api('/api/auth/avatar', { method: 'DELETE' });
      if (currentUser) currentUser.avatarUrl = '';
      document.dispatchEvent(new CustomEvent('sms:avatarchanged', { detail: { avatarUrl: '' } }));
      renderAllAvatars();
      toast(data.message || 'Profile photo removed.', 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function initProfileAvatar(options = {}) {
    const cfg = {
      imgId: options.imgId || 'sb-avatar-img',
      initialsId: options.initialsId || 'sb-avatar-initials',
      changeId: options.changeId || 'change-photo-btn',
      removeId: options.removeId || 'remove-photo-btn',
      inputId: options.inputId || 'avatar-file-input',
    };

    const changeBtn = document.getElementById(cfg.changeId);
    const input = document.getElementById(cfg.inputId);
    const removeBtn = document.getElementById(cfg.removeId);

    if (changeBtn && input && changeBtn.dataset.avatarBound !== '1') {
      changeBtn.dataset.avatarBound = '1';
      changeBtn.addEventListener('click', () => input.click());
      input.addEventListener('change', () => uploadAvatarFile(cfg, input.files && input.files[0]));
    }
    if (removeBtn && removeBtn.dataset.avatarBound !== '1') {
      removeBtn.dataset.avatarBound = '1';
      removeBtn.addEventListener('click', removeAvatarFile);
    }

    if (!AVATAR_CONTROLS.some((c) => c.imgId === cfg.imgId)) {
      AVATAR_CONTROLS.push(cfg);
    }
    renderAvatarControl(cfg);
  }

  /* ---------------- OVERVIEW CALENDAR (All Four Dashboards) ---------------- */
  const CAL_EVENT_CACHE = new Map();
  const CAL_STATE = { year: null, month: null, selected: null, events: [], loading: false };
  let calMountEl = null;
  let calAgendaEl = null;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function calLang() {
    return activeLangPref && activeLangPref !== 'system' ? activeLangPref : 'en';
  }

  function monthTitle(year, month) {
    try {
      const fmt = new Intl.DateTimeFormat(calLang(), { month: 'long', year: 'numeric' });
      return fmt.format(new Date(year, month, 1));
    } catch (_) {
      const names = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ];
      return `${names[month]} ${year}`;
    }
  }

  function weekdayNames() {
    const fallback = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    try {
      const fmt = new Intl.DateTimeFormat(calLang(), { weekday: 'short' });
      return fallback.map((fb, i) => {
        try {
          return fmt.format(new Date(2024, 8, 1 + i));
        } catch (_) {
          return fb;
        }
      });
    } catch (_) {
      return fallback;
    }
  }

  function formatDayLong(dateKeyStr) {
    try {
      const fmt = new Intl.DateTimeFormat(calLang(), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
      const [y, m, d] = dateKeyStr.split('-').map(Number);
      return fmt.format(new Date(y, m - 1, d));
    } catch (_) {
      return dateKeyStr;
    }
  }

  function calGridRange(year, month) {
    const first = new Date(year, month, 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 41);
    const key = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    return { from: key(start), to: key(end), start };
  }

  async function loadCalendarEvents(year, month) {
    const range = calGridRange(year, month);
    const cacheKey = `${range.from}_${range.to}`;
    const cached = CAL_EVENT_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.at < 45000) {
      CAL_STATE.events = cached.events;
      return;
    }
    CAL_STATE.loading = true;
    try {
      const data = await api(`/api/calendar/events?from=${range.from}&to=${range.to}`);
      const events = Array.isArray(data.events) ? data.events : [];
      CAL_EVENT_CACHE.set(cacheKey, { at: Date.now(), events });
      CAL_STATE.events = events;
    } catch (_) {
      CAL_STATE.events = (cached && cached.events) || [];
    } finally {
      CAL_STATE.loading = false;
    }
  }

  function eventsByDate() {
    const map = new Map();
    CAL_STATE.events.forEach((ev) => {
      const key = String(ev.date || '').slice(0, 10);
      if (!key) return;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(ev);
    });
    return map;
  }

  function renderCalendar() {
    if (!calMountEl) return;
    const { year, month } = CAL_STATE;
    const range = calGridRange(year, month);
    const byDate = eventsByDate();
    const today = todayKey();
    const dow = weekdayNames();

    const dowHtml = dow
      .map((d) => `<div class="cal-dow" aria-hidden="true">${esc(d)}</div>`)
      .join('');

    let cells = '';
    const cursor = new Date(range.start);
    for (let i = 0; i < 42; i += 1) {
      const key = `${cursor.getFullYear()}-${pad2(cursor.getMonth() + 1)}-${pad2(cursor.getDate())}`;
      const outside = cursor.getMonth() !== month;
      const dayEvents = (byDate.get(key) || [])
        .slice()
        .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'school_event' ? -1 : 1));
      const toneSet = new Map();
      dayEvents.forEach((e) => {
        const tone = e.tone || e.kind;
        if (!toneSet.has(tone)) toneSet.set(tone, e.color || '');
      });
      const dots = Array.from(toneSet.entries())
        .slice(0, 3)
        .map(
          ([t, color]) =>
            `<span class="cal-dot ${color ? 'cal-dot-custom' : `cal-dot-${esc(t)}`}"${
              color ? ` style="background:${esc(color)}"` : ''
            }></span>`
        )
        .join('');
      cells += `<button type="button" class="cal-day${outside ? ' is-outside' : ''}${
        key === today ? ' is-today' : ''
      }${CAL_STATE.selected === key ? ' is-selected' : ''}" data-cal-date="${key}" aria-label="${key}${
        dayEvents.length ? `, ${dayEvents.length} item(s)` : ''
      }">
        <span class="cal-day-num">${cursor.getDate()}</span>
        <span class="cal-dots">${dots}</span>
      </button>`;
      cursor.setDate(cursor.getDate() + 1);
    }

    calMountEl.innerHTML = `
      <div class="cal-head">
        <button type="button" class="cal-nav-btn" id="cal-prev-btn" aria-label="Previous month">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div class="cal-title" id="cal-month-label">${esc(monthTitle(year, month))}</div>
        <div class="cal-head-actions">
          <button type="button" class="cal-today-btn" id="cal-today-btn">Today</button>
          <button type="button" class="cal-nav-btn" id="cal-next-btn" aria-label="Next month">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
      </div>
      <div class="cal-grid" role="grid" aria-label="${esc(monthTitle(year, month))}">
        ${dowHtml}
        ${cells}
      </div>
      <div class="cal-legend">
        <span class="cal-legend-item"><span class="cal-dot cal-dot-coursework"></span>Classwork &amp; Exams</span>
        <span class="cal-legend-item"><span class="cal-dot cal-dot-announcement"></span>Announcements</span>
        <span class="cal-legend-item"><span class="cal-dot cal-dot-fee"></span>Fees Due</span>
        <span class="cal-legend-item"><span class="cal-dot cal-dot-payment"></span>Payments</span>
        ${
          CAL_STATE.events.some((ev) => ev.kind === 'school_event')
            ? '<span class="cal-legend-item"><span class="cal-dot cal-dot-school_event"></span>School Events</span>'
            : ''
        }
      </div>
    `;

    calMountEl.querySelector('#cal-prev-btn')?.addEventListener('click', () => shiftCalendarMonth(-1));
    calMountEl.querySelector('#cal-next-btn')?.addEventListener('click', () => shiftCalendarMonth(1));
    calMountEl.querySelector('#cal-today-btn')?.addEventListener('click', () => jumpCalendarToToday());
    calMountEl.querySelectorAll('.cal-day').forEach((btn) => {
      btn.addEventListener('click', () => {
        CAL_STATE.selected = btn.dataset.calDate;
        renderCalendar();
        renderCalendarAgenda();
      });
    });
  }

  function renderCalendarAgenda() {
    if (!calAgendaEl) return;
    const selected = CAL_STATE.selected || todayKey();
    const byDate = eventsByDate();
    const dayEvents = byDate.get(selected) || [];
    const today = todayKey();

    const upcoming = CAL_STATE.events
      .filter((ev) => String(ev.date).slice(0, 10) >= today)
      .sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1))
      .slice(0, 4);

    const schoolEvents = CAL_STATE.events
      .filter((ev) => ev.kind === 'school_event')
      .sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1));

    const itemHtml = (ev) => `
      <div class="cal-agenda-item">
        <span class="cal-dot ${
          ev.color ? 'cal-dot-custom' : `cal-dot-${esc(ev.tone || ev.kind)}`
        }"${ev.color ? ` style="background:${esc(ev.color)}"` : ''}></span>
        <div class="cal-agenda-copy">
          <div class="cal-agenda-title">${esc(ev.title)}</div>
          <div class="cal-agenda-meta">${esc(ev.date)}, ${esc(ev.meta || ev.kindLabel || '')}</div>
        </div>
      </div>`;

    calAgendaEl.innerHTML = `
      <div class="cal-agenda-head">
        <span class="cal-agenda-label">Selected Day</span>
        <span class="cal-agenda-date">${esc(formatDayLong(selected))}</span>
      </div>
      <div class="cal-agenda-list">
        ${
          dayEvents.length
            ? dayEvents.map(itemHtml).join('')
            : '<div class="empty-state-sm">No items scheduled on this day.</div>'
        }
      </div>
      <div class="cal-agenda-head cal-agenda-head-spaced">
        <span class="cal-agenda-label">Upcoming</span>
      </div>
      <div class="cal-agenda-list">
        ${
          upcoming.length
            ? upcoming.map(itemHtml).join('')
            : '<div class="empty-state-sm">Nothing upcoming in this period.</div>'
        }
      </div>
      <div class="cal-agenda-head cal-agenda-head-spaced">
        <span class="cal-agenda-label">School Events</span>
      </div>
      <div class="cal-agenda-list">
        ${
          schoolEvents.length
            ? schoolEvents.map(itemHtml).join('')
            : '<div class="empty-state-sm">No school events in this month.</div>'
        }
      </div>
    `;
  }

  async function shiftCalendarMonth(delta) {
    const next = new Date(CAL_STATE.year, CAL_STATE.month + delta, 1);
    CAL_STATE.year = next.getFullYear();
    CAL_STATE.month = next.getMonth();
    CAL_STATE.selected = `${CAL_STATE.year}-${pad2(CAL_STATE.month + 1)}-01`;
    renderCalendar();
    renderCalendarAgenda();
    await loadCalendarEvents(CAL_STATE.year, CAL_STATE.month);
    renderCalendar();
    renderCalendarAgenda();
  }

  async function jumpCalendarToToday() {
    const now = new Date();
    CAL_STATE.year = now.getFullYear();
    CAL_STATE.month = now.getMonth();
    CAL_STATE.selected = todayKey();
    renderCalendar();
    renderCalendarAgenda();
    await loadCalendarEvents(CAL_STATE.year, CAL_STATE.month);
    renderCalendar();
    renderCalendarAgenda();
  }

  async function initOverviewCalendar(options = {}) {
    const mountId = options.mountId || 'ov-calendar';
    const agendaId = options.agendaId || 'ov-calendar-agenda';
    calMountEl = document.getElementById(mountId);
    calAgendaEl = document.getElementById(agendaId);
    if (!calMountEl) return;

    const now = new Date();
    CAL_STATE.year = now.getFullYear();
    CAL_STATE.month = now.getMonth();
    CAL_STATE.selected = todayKey();

    renderCalendar();
    renderCalendarAgenda();
    await loadCalendarEvents(CAL_STATE.year, CAL_STATE.month);
    renderCalendar();
    renderCalendarAgenda();

    if (!window.__smsCalLangBound) {
      window.__smsCalLangBound = true;
      window.addEventListener('sms:languagechange', () => {
        if (!calMountEl) return;
        renderCalendar();
        renderCalendarAgenda();
      });
    }
  }

  function clearCalendarCache() {
    CAL_EVENT_CACHE.clear();
  }

  // Re-pulls the visible month so newly created school events, announcements,
  // coursework and fee dates appear on the calendar without a page reload.
  async function refreshOverviewCalendar(options = {}) {
    if (!calMountEl || CAL_STATE.year === null || CAL_STATE.month === null) return;
    if (options.focusDate) {
      const [fy, fm, fd] = String(options.focusDate).slice(0, 10).split('-').map(Number);
      if (fy && fm) {
        CAL_STATE.year = fy;
        CAL_STATE.month = fm - 1;
        CAL_STATE.selected = `${String(fy).padStart(4, '0')}-${pad2(fm)}-${pad2(fd || 1)}`;
      }
    }
    if (options.force) clearCalendarCache();
    await loadCalendarEvents(CAL_STATE.year, CAL_STATE.month);
    renderCalendar();
    renderCalendarAgenda();
  }

  /* ---------------- NOTES (lightweight word processor, all dashboards) ---------------- */
  const NOTES_COLORS = [
    '#1d4ed8', '#0f766e', '#b45309', '#b91c1c',
    '#7c3aed', '#047857', '#0369a1', '#be185d',
  ];
  const NOTES_STATE = {
    ready: false,
    items: [],
    activeId: null,
    search: '',
    saveTimer: null,
    saving: false,
    dirty: false,
  };
  let notesMountEl = null;

  function notesEl(id) {
    return notesMountEl ? notesMountEl.querySelector(`#${id}`) : null;
  }

  function noteDateLabel(value) {
    const raw = String(value || '').replace('T', ' ').slice(0, 19);
    if (!raw) return '';
    const d = new Date(raw.replace(' ', 'T') + (raw.length === 19 ? '' : ''));
    if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
    try {
      return new Intl.DateTimeFormat(calLang(), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
    } catch (_) {
      return raw.slice(0, 10);
    }
  }

  function noteTimeLabel(value) {
    const raw = String(value || '').replace('T', ' ').slice(11, 16);
    return raw || '';
  }

  function buildNotesShell() {
    if (!notesMountEl) return;
    notesMountEl.innerHTML = `
      <div class="notes-shell">
        <aside class="notes-side">
          <div class="notes-side-head">
            <button type="button" class="btn btn-primary btn-sm notes-new-btn" id="notes-new-btn">New Note</button>
            <div class="search-bar" data-search-region="notes">
              <input type="search" class="search-bar-input" id="notes-search-input" placeholder="Search notes...">
              <button type="button" class="btn btn-secondary btn-sm hidden" id="notes-search-clear">Clear</button>
            </div>
          </div>
          <div class="notes-list" id="notes-list"></div>
        </aside>
        <section class="notes-main">
          <div class="notes-empty" id="notes-empty">
            <div class="notes-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H18a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 1 4 19.5z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>
            </div>
            <h3>Your notebook</h3>
            <p>Write notes, drop in pictures, videos and files, and format them like a document. Everything saves automatically.</p>
            <button type="button" class="btn btn-primary btn-sm" id="notes-empty-new-btn">Start your first note</button>
          </div>

          <div class="notes-editor hidden" id="notes-editor">
            <div class="notes-editor-head">
              <input type="text" class="note-title-input" id="note-title-input" placeholder="Note title" maxlength="200">
              <div class="notes-head-actions">
                <span class="notes-save-hint" id="note-save-hint">Saved</span>
                <button type="button" class="btn btn-secondary btn-sm" id="note-pin-btn">Pin</button>
                <button type="button" class="btn btn-secondary btn-sm" id="note-delete-btn">Delete</button>
              </div>
            </div>

            <div class="notes-toolbar" role="toolbar" aria-label="Note formatting">
              <button type="button" class="note-tool" data-note-cmd="bold" title="Bold (Ctrl+B)"><strong>B</strong></button>
              <button type="button" class="note-tool" data-note-cmd="italic" title="Italic (Ctrl+I)"><em>I</em></button>
              <button type="button" class="note-tool" data-note-cmd="underline" title="Underline (Ctrl+U)"><u>U</u></button>
              <button type="button" class="note-tool" data-note-cmd="strikeThrough" title="Strikethrough"><s>S</s></button>
              <span class="note-tool-sep" aria-hidden="true"></span>
              <button type="button" class="note-tool" data-note-block="h1" title="Heading">H1</button>
              <button type="button" class="note-tool" data-note-block="h2" title="Subheading">H2</button>
              <button type="button" class="note-tool" data-note-block="blockquote" title="Quote">&ldquo;</button>
              <button type="button" class="note-tool" data-note-block="p" title="Body text">P</button>
              <span class="note-tool-sep" aria-hidden="true"></span>
              <button type="button" class="note-tool" data-note-cmd="insertUnorderedList" title="Bullet list">&bull;&bull;&bull;</button>
              <button type="button" class="note-tool" data-note-cmd="insertOrderedList" title="Numbered list">1.2.3</button>
              <button type="button" class="note-tool" data-note-cmd="createLink" title="Insert link">Link</button>
              <span class="note-tool-sep" aria-hidden="true"></span>
              <button type="button" class="note-tool" data-note-cmd="justifyLeft" title="Align left">Left</button>
              <button type="button" class="note-tool" data-note-cmd="justifyCenter" title="Align centre">Centre</button>
              <button type="button" class="note-tool" data-note-cmd="justifyRight" title="Align right">Right</button>
              <span class="note-tool-sep" aria-hidden="true"></span>
              <button type="button" class="note-tool note-tool-media" data-note-media="image" title="Insert picture">Picture</button>
              <button type="button" class="note-tool note-tool-media" data-note-media="video" title="Insert video">Video</button>
              <button type="button" class="note-tool note-tool-media" data-note-media="file" title="Attach a file">File</button>
              <span class="note-tool-sep" aria-hidden="true"></span>
              <button type="button" class="note-tool" data-note-cmd="removeFormat" title="Clear formatting">Clear</button>
              <button type="button" class="note-tool" data-note-cmd="undo" title="Undo (Ctrl+Z)">Undo</button>
              <button type="button" class="note-tool" data-note-cmd="redo" title="Redo (Ctrl+Y)">Redo</button>
            </div>

            <div class="note-body" id="note-body" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Note text"></div>

            <div class="notes-foot">
              <div class="notes-colour-row" id="note-colours"></div>
              <div class="notes-foot-meta">
                <span id="note-counts" class="muted-sm"></span>
                <span id="note-attachments" class="notes-attachments"></span>
              </div>
            </div>
          </div>
        </section>
      </div>
      <input type="file" id="note-file-image" class="hidden" accept="image/*" multiple>
      <input type="file" id="note-file-video" class="hidden" accept="video/*" multiple>
      <input type="file" id="note-file-any" class="hidden" multiple>
    `;

    notesEl('notes-new-btn')?.addEventListener('click', () => createNote());
    notesEl('notes-empty-new-btn')?.addEventListener('click', () => createNote());
    notesEl('note-pin-btn')?.addEventListener('click', () => togglePin());
    notesEl('note-delete-btn')?.addEventListener('click', () => deleteActiveNote());

    const searchInput = notesEl('notes-search-input');
    const clearBtn = notesEl('notes-search-clear');
    searchInput?.addEventListener('input', () => {
      NOTES_STATE.search = searchInput.value.trim();
      if (clearBtn) clearBtn.classList.toggle('hidden', !searchInput.value);
      renderNoteList();
    });
    clearBtn?.addEventListener('click', () => {
      searchInput.value = '';
      NOTES_STATE.search = '';
      clearBtn.classList.add('hidden');
      renderNoteList();
    });

    const titleInput = notesEl('note-title-input');
    titleInput?.addEventListener('input', () => queueNoteSave());
    const body = notesEl('note-body');
    body?.addEventListener('input', () => queueNoteSave());
    body?.addEventListener('paste', (e) => {
      // Paste as plain text so foreign markup never lands inside a note
      if (!e.clipboardData) return;
      e.preventDefault();
      const text = e.clipboardData.getData('text/plain') || '';
      insertAtCursor(text);
      queueNoteSave();
    });
    body?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 's') {
        e.preventDefault();
        saveActiveNote({ immediate: true });
      }
    });

    notesMountEl.querySelectorAll('[data-note-cmd]').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', () => runNoteCommand(btn.dataset.noteCmd));
    });
    notesMountEl.querySelectorAll('[data-note-block]').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', () => runNoteBlock(btn.dataset.noteBlock));
    });
    notesMountEl.querySelectorAll('[data-note-media]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const kind = btn.dataset.noteMedia;
        const input = notesEl(
          kind === 'image' ? 'note-file-image' : kind === 'video' ? 'note-file-video' : 'note-file-any'
        );
        if (input) {
          input.value = '';
          input.click();
        }
      });
    });
    ['note-file-image', 'note-file-video', 'note-file-any'].forEach((id) => {
      notesEl(id)?.addEventListener('change', (e) => uploadNoteFiles(e.target.files || []));
    });

    renderNoteColours();
  }

  function renderNoteColours() {
    const host = notesEl('note-colours');
    if (!host) return;
    const active = activeNote();
    host.innerHTML = NOTES_COLORS.map(
      (color) =>
        `<button type="button" class="note-colour${active && active.color === color ? ' is-active' : ''}" data-note-colour="${color}" style="background:${color}" title="Note colour ${color}" aria-label="Note colour ${color}"></button>`
    ).join('');
    host.querySelectorAll('[data-note-colour]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const note = activeNote();
        if (!note) return;
        note.color = btn.dataset.noteColour;
        renderNoteColours();
        renderNoteList();
        queueNoteSave();
      });
    });
  }

  function activeNote() {
    return NOTES_STATE.items.find((n) => Number(n.id) === Number(NOTES_STATE.activeId)) || null;
  }

  function filteredNotes() {
    const term = NOTES_STATE.search.toLowerCase();
    if (!term) return NOTES_STATE.items;
    return NOTES_STATE.items.filter((n) =>
      `${n.title} ${n.excerpt}`.toLowerCase().includes(term)
    );
  }

  function renderNoteList() {
    const host = notesEl('notes-list');
    if (!host) return;
    const items = filteredNotes();
    if (!items.length) {
      host.innerHTML = `<div class="empty-state-sm">${
        NOTES_STATE.search ? 'No notes match that search.' : 'No notes yet. Create your first one.'
      }</div>`;
      return;
    }
    host.innerHTML = items
      .map((n) => {
        const active = Number(n.id) === Number(NOTES_STATE.activeId);
        return `<button type="button" class="notes-list-item${active ? ' is-active' : ''}" data-note-id="${n.id}">
          <span class="notes-list-dot" style="background:${esc(n.color)}"></span>
          <span class="notes-list-copy">
            <span class="notes-list-title">${n.pinned ? '<span class="notes-pin-flag">Pinned</span>' : ''}${esc(n.title || 'Untitled note')}</span>
            <span class="notes-list-excerpt">${esc(n.excerpt || 'Empty note')}</span>
            <span class="notes-list-date">${esc(noteDateLabel(n.updatedAt))}${noteTimeLabel(n.updatedAt) ? `, ${esc(noteTimeLabel(n.updatedAt))}` : ''}</span>
          </span>
        </button>`;
      })
      .join('');
    host.querySelectorAll('[data-note-id]').forEach((btn) => {
      btn.addEventListener('click', () => openNote(Number(btn.dataset.noteId)));
    });
  }

  function renderNoteEditor() {
    const note = activeNote();
    const editor = notesEl('notes-editor');
    const empty = notesEl('notes-empty');
    if (!editor || !empty) return;
    if (!note) {
      editor.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');
    editor.classList.remove('hidden');
    const titleInput = notesEl('note-title-input');
    const body = notesEl('note-body');
    if (titleInput && titleInput.value !== (note.title || '')) titleInput.value = note.title || '';
    if (body && body.innerHTML !== (note.content || '')) body.innerHTML = note.content || '';
    notesEl('note-pin-btn').textContent = note.pinned ? 'Unpin' : 'Pin';
    renderNoteColours();
    renderNoteCounts();
    renderNoteAttachments();
  }

  function renderNoteCounts() {
    const host = notesEl('note-counts');
    const note = activeNote();
    if (!host || !note) return;
    host.textContent = `${note.wordCount || 0} word(s), ${note.characterCount || 0} characters`;
  }

  async function renderNoteAttachments() {
    const host = notesEl('note-attachments');
    const note = activeNote();
    if (!host || !note) return;
    host.innerHTML = '<span class="muted-sm">Loading files...</span>';
    try {
      const data = await api(`/api/notes/${note.id}/attachments`);
      const items = data.items || [];
      if (!items.length) {
        host.innerHTML = '<span class="muted-sm">No files attached yet.</span>';
        return;
      }
      host.innerHTML = items
        .map(
          (a) =>
            `<a class="note-file-chip" href="${esc(a.url)}?download=1" target="_blank" rel="noopener noreferrer" title="Download ${esc(a.name)}">${esc(a.kind)}, ${esc(a.name)}</a>`
        )
        .join('');
    } catch (_) {
      host.innerHTML = '<span class="muted-sm">Files unavailable.</span>';
    }
  }

  async function loadNotes(options = {}) {
    if (!notesMountEl) return;
    try {
      const data = await api('/api/notes?limit=200');
      NOTES_STATE.items = Array.isArray(data.items) ? data.items : [];
      if (Array.isArray(data.colors) && data.colors.length) {
        NOTES_STATE.colors = data.colors;
      }
      NOTES_STATE.ready = true;
      if (!NOTES_STATE.activeId && NOTES_STATE.items.length && !options.keepSelection) {
        NOTES_STATE.activeId = NOTES_STATE.items[0].id;
      }
      renderNoteList();
      renderNoteEditor();
    } catch (err) {
      // The notebook is a background widget: a failed load must never alarm
      // the visitor with an error toast. Log it and show the empty state.
      console.error('[SMS] notes failed to load', err);
      NOTES_STATE.items = [];
      NOTES_STATE.ready = true;
      renderNoteList();
      renderNoteEditor();
    }
  }

  function openNote(id) {
    if (NOTES_STATE.dirty) saveActiveNote({ immediate: true });
    NOTES_STATE.activeId = id;
    renderNoteList();
    renderNoteEditor();
  }

  async function createNote() {
    try {
      const data = await api('/api/notes', {
        method: 'POST',
        body: { title: '', content: '', color: NOTES_COLORS[0] },
      });
      NOTES_STATE.items.unshift(data.note);
      NOTES_STATE.activeId = data.note.id;
      NOTES_STATE.search = '';
      const searchInput = notesEl('notes-search-input');
      if (searchInput) searchInput.value = '';
      renderNoteList();
      renderNoteEditor();
      notesEl('note-title-input')?.focus();
      toast('New note created.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function deleteActiveNote() {
    const note = activeNote();
    if (!note) return;
    if (!window.confirm(`Delete "${note.title || 'this note'}"? This cannot be undone.`)) return;
    try {
      await api(`/api/notes/${note.id}`, { method: 'DELETE' });
      NOTES_STATE.items = NOTES_STATE.items.filter((n) => Number(n.id) !== Number(note.id));
      NOTES_STATE.activeId = NOTES_STATE.items.length ? NOTES_STATE.items[0].id : null;
      NOTES_STATE.dirty = false;
      renderNoteList();
      renderNoteEditor();
      toast('Note deleted.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function togglePin() {
    const note = activeNote();
    if (!note) return;
    note.pinned = !note.pinned;
    NOTES_STATE.items.sort((a, b) => Number(b.pinned) - Number(a.pinned));
    renderNoteList();
    renderNoteEditor();
    queueNoteSave();
  }

  function queueNoteSave() {
    NOTES_STATE.dirty = true;
    const hint = notesEl('note-save-hint');
    if (hint) hint.textContent = 'Saving...';
    if (NOTES_STATE.saveTimer) clearTimeout(NOTES_STATE.saveTimer);
    NOTES_STATE.saveTimer = setTimeout(() => saveActiveNote(), 800);
  }

  async function saveActiveNote({ immediate = false } = {}) {
    const note = activeNote();
    if (!note) return;
    if (NOTES_STATE.saveTimer) clearTimeout(NOTES_STATE.saveTimer);
    const titleInput = notesEl('note-title-input');
    const body = notesEl('note-body');
    note.title = titleInput ? titleInput.value.trim() : note.title;
    note.content = body ? body.innerHTML : note.content;
    if (NOTES_STATE.saving) return;
    NOTES_STATE.saving = true;
    const hint = notesEl('note-save-hint');
    if (hint) hint.textContent = immediate ? 'Saving...' : (hint.textContent || 'Saving...');
    try {
      const data = await api(`/api/notes/${note.id}`, {
        method: 'PATCH',
        body: { title: note.title, content: note.content, color: note.color, pinned: note.pinned },
      });
      const saved = data.note || note;
      const idx = NOTES_STATE.items.findIndex((n) => Number(n.id) === Number(saved.id));
      if (idx !== -1) NOTES_STATE.items[idx] = saved;
      NOTES_STATE.dirty = false;
      if (hint) hint.textContent = 'All changes saved';
      renderNoteList();
      renderNoteCounts();
    } catch (err) {
      if (hint) hint.textContent = 'Save failed';
      toast(err.message, 'error');
    } finally {
      NOTES_STATE.saving = false;
    }
  }

  function focusNoteBody() {
    const body = notesEl('note-body');
    if (body) body.focus();
  }

  function insertAtCursor(html) {
    const body = notesEl('note-body');
    if (!body) return;
    focusNoteBody();
    const selection = window.getSelection();
    if (selection && selection.rangeCount) {
      const range = selection.getRangeAt(0);
      if (body.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        const frag = document.createElement('div');
        frag.innerHTML = html;
        const nodes = Array.from(frag.childNodes);
        nodes.forEach((node) => range.insertNode(node));
        if (nodes.length) {
          range.setStartAfter(nodes[nodes.length - 1]);
          range.collapse(true);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        return;
      }
    }
    body.innerHTML += html;
  }

  function runNoteCommand(cmd) {
    focusNoteBody();
    if (cmd === 'createLink') {
      const url = window.prompt('Link address (https://...)', 'https://');
      if (!url) return;
      try {
        document.execCommand('createLink', false, url);
      } catch (_) {
        insertAtCursor(` <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a> `);
      }
    } else {
      try {
        document.execCommand(cmd, false, null);
      } catch (_) {
        /* command unavailable in this browser */
      }
    }
    queueNoteSave();
  }

  function runNoteBlock(tag) {
    focusNoteBody();
    try {
      if (tag === 'p') document.execCommand('formatBlock', false, 'p');
      else document.execCommand('formatBlock', false, tag);
    } catch (_) {
      /* ignore */
    }
    queueNoteSave();
  }

  async function uploadNoteFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    let note = activeNote();
    if (!note) return;
    if (NOTES_STATE.dirty) await saveActiveNote({ immediate: true });
    const hint = notesEl('note-save-hint');
    if (hint) hint.textContent = 'Uploading...';
    const fd = new FormData();
    files.slice(0, 10).forEach((file) => fd.append('attachments', file));
    try {
      const data = await api(`/api/notes/${note.id}/attachments`, { method: 'POST', body: fd });
      const attachments = data.attachments || [];
      attachments.forEach((att) => {
        const name = esc(att.name || 'file');
        if (att.kind === 'image') {
          insertAtCursor(`<figure><img src="${esc(att.url)}" alt="${name}"><figcaption>${name}</figcaption></figure><p><br></p>`);
        } else if (att.kind === 'video') {
          insertAtCursor(`<figure><video src="${esc(att.url)}" controls preload="metadata"></video><figcaption>${name}</figcaption></figure><p><br></p>`);
        } else {
          insertAtCursor(`<p><a href="${esc(att.url)}?download=1" target="_blank" rel="noopener noreferrer">${name}</a></p><p><br></p>`);
        }
      });
      if (hint) hint.textContent = 'Saving...';
      queueNoteSave();
      renderNoteAttachments();
      toast(data.message || 'File(s) added to the note.', 'success');
    } catch (err) {
      if (hint) hint.textContent = 'Upload failed';
      toast(err.message, 'error');
    }
  }

  function initNotes(options = {}) {
    notesMountEl = document.getElementById(options.mountId || 'notes-app');
    if (!notesMountEl) return;
    if (!notesMountEl.dataset.notesBound) {
      notesMountEl.dataset.notesBound = '1';
      buildNotesShell();
    }
    if (!NOTES_STATE.ready) loadNotes();
    else {
      renderNoteList();
      renderNoteEditor();
    }
  }

  function refreshNotes() {
    if (!notesMountEl) return;
    if (NOTES_STATE.dirty) saveActiveNote({ immediate: true });
    loadNotes({ keepSelection: true });
  }

  function closeNotes() {
    if (NOTES_STATE.dirty) saveActiveNote({ immediate: true });
  }

  // ---------------- PRINTABLE REPORT CARDS ----------------
  function buildReportCardHtml(card, gradingScales = []) {
    const school = card.school || {};
    const student = card.student || {};
    const subjects = card.subjects || [];
    const scaleRows = (gradingScales || [])
      .map(
        (g) =>
          `<span class="rc-scale-item"><strong>${esc(g.grade)}</strong> ${esc(
            String(g.min_score)
          )}-${esc(String(g.max_score))}, ${esc(g.remark || '')}</span>`
      )
      .join('');

    const subjectRows = subjects.length
      ? subjects
          .map(
            (sub) => `<tr>
              <td>${esc(sub.subjectName || '')}</td>
              <td class="rc-num">${esc(String(sub.finalPercentage))}</td>
              <td class="rc-num">${esc(sub.grade || '')}</td>
              <td class="rc-num">${esc(String(sub.gradePoint))}</td>
              <td>${esc(sub.remark || '')}</td>
            </tr>`
          )
          .join('')
      : '<tr><td colspan="5" class="rc-empty">No published results for this term.</td></tr>';

    return `
      <div class="rc-sheet">
        <div class="rc-head">
          <div class="rc-school-name">${esc(school.school_name || 'School Management System')}</div>
          <div class="rc-school-meta">${esc(
            [school.school_address, school.school_phone, school.school_email].filter(Boolean).join(', ')
          )}</div>
          <div class="rc-doc-title">End of Term Report Card</div>
        </div>

        <div class="rc-period">
          <span><strong>Academic Year:</strong> ${esc(card.academicYear?.name || '-')}</span>
          <span><strong>Term:</strong> ${esc(card.term?.name || '-')}</span>
          <span><strong>Class:</strong> ${esc(card.className || student.class_name || '-')}</span>
        </div>

        <div class="rc-student-grid">
          <div><span>Student</span><strong>${esc(
            `${student.first_name || ''} ${student.last_name || ''}`.trim()
          )}</strong></div>
          <div><span>Admission No.</span><strong>${esc(student.admission_number || '-')}</strong></div>
          <div><span>Position in Class</span><strong>${
            card.classPosition ? `${esc(String(card.classPosition))} of ${esc(String(card.classSize))}` : '-'
          }</strong></div>
          <div><span>Attendance</span><strong>${esc(card.attendanceSummary || '-')}</strong></div>
        </div>

        <table class="rc-table">
          <thead>
            <tr><th>Subject</th><th class="rc-num">Final %</th><th class="rc-num">Grade</th><th class="rc-num">Points</th><th>Remark</th></tr>
          </thead>
          <tbody>${subjectRows}</tbody>
        </table>

        <div class="rc-summary">
          <div><span>Overall Average</span><strong>${esc(String(card.overallAverage || 0))}%</strong></div>
          <div><span>Overall Grade</span><strong>${esc(card.overallGrade || '-')}</strong></div>
          <div><span>GPA</span><strong>${esc(String(card.gpa || 0))}</strong></div>
          <div><span>Position</span><strong>${
            card.classPosition ? `${esc(String(card.classPosition))} / ${esc(String(card.classSize))}` : '-'
          }</strong></div>
        </div>

        <div class="rc-scale">${scaleRows || ''}</div>

        <div class="rc-remarks">
          <div class="rc-remark">
            <span>Class Teacher's Remark</span>
            <p>${esc(card.teacherRemark || 'No remark recorded.')}</p>
          </div>
          <div class="rc-remark">
            <span>Head Teacher's Remark</span>
            <p>${esc(card.headteacherRemark || 'No remark recorded.')}</p>
          </div>
        </div>

        <div class="rc-signatures">
          <div class="rc-sign-line"><span>Class Teacher</span></div>
          <div class="rc-sign-line"><span>Head Teacher</span></div>
          <div class="rc-sign-line"><span>Parent / Guardian</span></div>
        </div>
      </div>`;
  }

  function printReportCardHtml(html) {
    let container = document.getElementById('print-report-card');
    if (!container) {
      container = document.createElement('div');
      container.id = 'print-report-card';
      container.className = 'print-only-sheet';
      document.body.appendChild(container);
    }
    container.innerHTML = html;
    window.print();
  }

  // ---------------- NOTIFICATION BELL & INTERNAL MESSAGING ----------------
  let msgBellState = { unreadThreads: 0, items: [] };
  let bellErrorShown = false;
  let msgBellTimer = null;
  let msgState = { threads: [], activeId: null, recipients: [] };

  function renderMediaChip(att) {
    return `<a class="msg-attachment" href="${esc(att.url)}" target="_blank" rel="noopener">
      <span class="msg-attachment-kind">${esc(String(att.mediaKind || 'file').toUpperCase())}</span>
      <span class="msg-attachment-name">${esc(att.originalName)}</span>
    </a>`;
  }

  // The bell is the single feed for everything that needs attention: unread
  // messages, published announcements, new student registrations, coursework to
  // submit or grade, mark correction requests and fee deadlines.
  async function refreshMessageBell() {
    const badge = document.getElementById('msg-bell-badge');
    if (!badge) return;
    try {
      const data = await api('/api/notifications');
      msgBellState = data;
      const count = Number(data.unread || 0);
      badge.textContent = String(count);
      badge.classList.toggle('hidden', count === 0);
      const navPill = document.getElementById('nav-unread-pill');
      if (navPill) {
        navPill.textContent = String(count);
        navPill.classList.toggle('hidden', count === 0);
      }
      const list = document.getElementById('msg-bell-list');
      if (list) {
        const items = data.items || [];
        list.innerHTML = items.length
          ? items
              .map(
                (it) => `<button type="button" class="msg-bell-item${it.unread ? ' is-unread' : ''}"
                    data-notif-key="${esc(it.key)}"
                    data-notif-kind="${esc(it.kind)}"
                    data-notif-section="${esc(it.target?.section || '')}"
                    data-notif-subtab="${esc(it.target?.subtab || '')}"
                    data-notif-thread="${esc(it.target?.threadId || '')}"
                    data-notif-announcement="${esc(it.target?.announcementId || '')}">
                  <span class="msg-bell-item-top">
                    <span class="msg-bell-kind msg-bell-kind-${esc(it.kind)}">${esc(it.label || it.kind)}</span>
                    ${it.unread ? '<span class="msg-bell-dot" aria-label="unread"></span>' : ''}
                  </span>
                  <strong class="msg-bell-item-title">${esc(it.title)}</strong>
                  <span class="msg-bell-item-meta">${esc(it.meta || '')}</span>
                  ${it.body ? `<span class="msg-bell-item-body">${esc(it.body)}</span>` : ''}
                </button>`
              )
              .join('')
          : '<div class="msg-bell-empty">You are all caught up. No new notifications.</div>';
      }
    } catch (error) {
      // bell failures must never break the dashboard, but they must never be invisible either
      if (!bellErrorShown) {
        bellErrorShown = true;
        console.error('[SMS] notification bell failed', error);
        toast(
          'Notifications could not be loaded right now. Refresh the page and try again.',
          'error'
        );
      }
    }
  }

  async function markNotificationRead(dataset) {
    const kind = dataset.notifKind;
    const id = dataset.notifThread || dataset.notifAnnouncement || '';
    if (!kind || !id) return;
    try {
      await api('/api/notifications/read', { method: 'POST', body: { kind, id: Number(id) } });
    } catch (_) {
      // marking a notification read is best effort
    }
  }

  // Opening the Announcements tab means the notices have been seen, so the badge clears them.
  async function markAnnouncementsRead() {
    try {
      const res = await api('/api/notifications/read', {
        method: 'POST',
        body: { kind: 'announcement', id: 0 },
      });
      if (res && res.read) refreshMessageBell();
    } catch (_) {
      // best effort
    }
  }

  async function handleNotificationClick(dataset) {
    closeMessageBell();

    if (dataset.notifKind === 'message') {
      openMessagesSection(dataset.notifThread ? Number(dataset.notifThread) : null);
      return;
    }

    await markNotificationRead(dataset);

    const section = dataset.notifSection;
    if (!section) return;
    const navBtn = document.querySelector(`.nav-btn[data-section="${section}"]`);
    if (navBtn) {
      navBtn.click();
    } else {
      activateSection(section, navSectionHandler);
    }

    // Role dashboards that own sub-tabs (for example student join proposals)
    // listen for this event and open the right sub-tab themselves.
    if (dataset.notifSubtab) {
      window.dispatchEvent(
        new CustomEvent('sms:notification-open', {
          detail: { section, subtab: dataset.notifSubtab },
        })
      );
    }

    refreshMessageBell();
  }

  function closeMessageBell() {
    const panel = document.getElementById('msg-bell-panel');
    const btn = document.getElementById('msg-bell-btn');
    if (panel) panel.classList.add('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function openMessagesSection(threadId) {
    closeMessageBell();
    if (document.querySelector('.nav-btn[data-section="messages"]')) {
      activateSection('messages', navSectionHandler);
    }
    if (threadId) {
      setTimeout(() => openMessageThread(threadId), 120);
    }
  }

  function initMessageBell() {
    const btn = document.getElementById('msg-bell-btn');
    const panel = document.getElementById('msg-bell-panel');
    if (!btn || !panel) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = panel.classList.contains('hidden');
      panel.classList.toggle('hidden');
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (willOpen) refreshMessageBell();
    });

    document.addEventListener('click', (e) => {
      if (!panel.classList.contains('hidden') && !panel.contains(e.target) && e.target !== btn) {
        closeMessageBell();
      }
    });

    document.getElementById('msg-bell-read-all')?.addEventListener('click', async () => {
      try {
        const res = await api('/api/notifications/read-all', { method: 'POST' });
        toast(res.message || 'Notifications cleared.', 'success');
        await refreshMessageBell();
        if (typeof window.refreshMessages === 'function') await window.refreshMessages();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    document.getElementById('msg-bell-open')?.addEventListener('click', () => openMessagesSection(null));

    document.getElementById('msg-bell-list')?.addEventListener('click', (e) => {
      const item = e.target.closest('[data-notif-key]');
      if (!item) return;
      handleNotificationClick(item.dataset);
    });

    refreshMessageBell();
    if (!msgBellTimer) {
      msgBellTimer = window.setInterval(refreshMessageBell, 30000);
    }
  }

  async function loadMessageRecipients() {
    const select = document.getElementById('msg-audience');
    if (!select) return;
    const data = await api('/api/messages/recipients');
    msgState.recipients = data.options || [];
    select.innerHTML = (data.options || [])
      .map((o) => `<option value="${esc(o.type)}:${esc(o.value)}">${esc(o.label)}</option>`)
      .join('');
  }

  function renderMessageThreads() {
    const box = document.getElementById('msg-thread-list');
    if (!box) return;
    const q = (document.getElementById('msg-search-input')?.value || '').trim().toLowerCase();
    const rows = msgState.threads.filter(
      (t) => !q || `${t.subject} ${t.lastBody} ${t.lastSender} ${t.audienceLabel}`.toLowerCase().includes(q)
    );
    box.innerHTML = rows.length
      ? rows
          .map(
            (t) => `<button type="button" class="msg-thread${
              Number(msgState.activeId) === Number(t.id) ? ' is-active' : ''
            }" data-msg-open="${t.id}">
            <span class="msg-thread-top">
              <strong>${esc(t.subject || '(no subject)')}</strong>
              ${t.unreadCount ? `<span class="msg-unread-pill">${esc(String(t.unreadCount))}</span>` : ''}
            </span>
            <span class="msg-thread-meta">${esc(t.audienceLabel || '')}</span>
            <span class="msg-thread-body">${esc(t.lastBody || '')}</span>
            <span class="msg-thread-foot">${esc(t.lastSender)}, ${esc(
              String(t.lastAt || '').slice(0, 16)
            )}</span>
          </button>`
          )
          .join('')
      : '<div class="empty-state-sm">No conversations yet.</div>';
  }

  function renderConversation(payload) {
    const box = document.getElementById('msg-conversation');
    if (!box) return;
    if (!payload || !payload.thread) {
      box.innerHTML = '<div class="empty-state-sm">Select a conversation to read it.</div>';
      return;
    }
    const t = payload.thread;
    box.innerHTML = `
      <div class="msg-conv-head">
        <div>
          <strong>${esc(t.subject || '(no subject)')}</strong>
          <div class="muted-sm">${esc(t.audienceLabel || '')}, started by ${esc(t.createdByName)}</div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="msg-close-thread">Close</button>
      </div>
      <div class="msg-conv-list">
        ${(payload.messages || [])
          .map(
            (m) => `<div class="msg-bubble${m.isMine ? ' is-mine' : ''}">
            <div class="msg-bubble-head">
              <strong>${m.isMine ? 'You' : esc(m.senderName)}</strong>
              <span class="muted-sm">${esc(String(m.createdAt || '').slice(0, 16))}${
                m.senderRole ? `, ${esc(m.senderRole)}` : ''
              }</span>
            </div>
            <div class="msg-bubble-body">${esc(m.body)}</div>
            ${
              (m.attachments || []).length
                ? `<div class="msg-attachment-row">${m.attachments.map(renderMediaChip).join('')}</div>`
                : ''
            }
          </div>`
          )
          .join('')}
      </div>
      <form id="msg-reply-form" class="msg-reply-form">
        <textarea id="msg-reply-body" rows="2" maxlength="4000" placeholder="Write a reply..." required></textarea>
        <input type="file" id="msg-reply-files" multiple>
        <button type="submit" class="btn btn-primary btn-sm" id="msg-reply-btn">Reply</button>
      </form>`;

    document.getElementById('msg-close-thread')?.addEventListener('click', () => {
      msgState.activeId = null;
      renderMessageThreads();
      renderConversation(null);
    });

    document.getElementById('msg-reply-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('msg-reply-btn');
      btn.disabled = true;
      try {
        const fd = new FormData();
        fd.append('body', document.getElementById('msg-reply-body').value);
        const files = document.getElementById('msg-reply-files').files || [];
        for (let i = 0; i < files.length; i += 1) fd.append('attachments', files[i]);
        const res = await api(`/api/messages/threads/${t.id}/reply`, { method: 'POST', body: fd });
        toast(res.message || 'Reply sent.', 'success');
        await refreshMessages(res.threadId || t.id);
        refreshMessageBell();
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function openMessageThread(threadId) {
    msgState.activeId = Number(threadId);
    renderMessageThreads();
    try {
      const data = await api(`/api/messages/threads/${threadId}`);
      renderConversation(data);
      await refreshMessages(threadId);
      refreshMessageBell();
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function refreshMessages(activeId) {
    const data = await api('/api/messages/threads');
    msgState.threads = data.items || [];
    if (activeId) msgState.activeId = Number(activeId);
    renderMessageThreads();
    if (msgState.activeId) {
      const stillThere = msgState.threads.some((t) => Number(t.id) === Number(msgState.activeId));
      if (stillThere) {
        const payload = await api(`/api/messages/threads/${msgState.activeId}`);
        renderConversation(payload);
      }
    }
  }
  window.refreshMessages = refreshMessages;

  async function initMessaging() {
    const section = document.getElementById('sec-messages');
    if (!section) return;
    try {
      await loadMessageRecipients();
    } catch (_) {
      // recipient options are optional; the inbox still works
    }

    document.getElementById('msg-search-input')?.addEventListener('input', renderMessageThreads);

    document.getElementById('msg-thread-list')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-msg-open]');
      if (!btn) return;
      openMessageThread(Number(btn.dataset.msgOpen));
    });

    document.getElementById('msg-compose-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('msg-send-btn');
      const raw = document.getElementById('msg-audience').value || '';
      const splitAt = raw.indexOf(':');
      const audienceType = raw.slice(0, splitAt);
      const audienceValue = raw.slice(splitAt + 1);
      const fd = new FormData();
      fd.append('subject', document.getElementById('msg-subject').value);
      fd.append('body', document.getElementById('msg-body').value);
      fd.append('audienceType', audienceType);
      fd.append('audienceValue', audienceValue);
      const files = document.getElementById('msg-files').files || [];
      for (let i = 0; i < files.length; i += 1) fd.append('attachments', files[i]);
      btn.disabled = true;
      try {
        const res = await api('/api/messages/threads', { method: 'POST', body: fd });
        toast(res.message || 'Message sent.', 'success');
        e.target.reset();
        msgState.activeId = Number(res.threadId);
        await refreshMessages(res.threadId);
        refreshMessageBell();
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });

    refreshMessages().catch(() => {});
  }

  return {
    esc,
    money,
    moneyPlain,
    setCurrency,
    getCurrency,
    toast,
    api,
    initSession,
    enhancePasswordInputs,
    startGoogleAuth,
    configureGoogleLinkButton,
    initPrivacyToggle,
    logout,
    activateSection,
    initNavigation,
    applySearchBar,
    initUniversalSearch,
    applyTheme,
    applyLanguage,
    openTermsModal,
    buildTermsClausesHtml,
    kpiCard,
    renderTimetableMatrix,
    formatBytes,
    renderMediaAttachments,
    statusBadge,
    exportCsv,
    bindCurrencySelect,
    populateCurrencyOptions,
    openPaystackCheckout,
    withNavSession,
    navigateAuthenticated,
    initOverviewCalendar,
    clearCalendarCache,
    refreshOverviewCalendar,
    initMessageBell,
    initMessaging,
    buildReportCardHtml,
    printReportCardHtml,
    refreshMessageBell,
    refreshMessages,
    initProfileAvatar,
    renderAllAvatars,
    initialsOf,
    initNotes,
    refreshNotes,
    closeNotes,
    initTwoFactorSettings,
    setSessionToken,
    getSessionToken,
    getUser: () => currentUser,
    isGoogleAuthEnabled: () => googleAuthEnabled,
  };
})();
