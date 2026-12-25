(() => {
  "use strict";

  const STORAGE_KEYS = {
    tasbeeh: "sadaqah_tasbeeh_v1",
    ameen: "sadaqah_ameen_v1",
    theme: "sadaqah_theme_v1",
    custom: "sadaqah_custom_profile_v1",
    sound: "sadaqah_sound_v1"
  };

  const RING_RADIUS = 98;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const baseConfig = window.MEMORIAL_CONFIG || {};
  const data = window.MEMORIAL_DATA || {
    tasbeehPhrases: [],
    duas: [],
    quranSections: []
  };

  // تحميل/حفظ JSON بأمان من localStorage
  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // قد يكون التخزين ممتلئاً (مثلاً عند رفع صورة كبيرة في المعاينة)
    }
  }

  // الحالة العامة
  const state = {
    customProfile: loadJson(STORAGE_KEYS.custom, {}),
    tasbeeh: loadJson(STORAGE_KEYS.tasbeeh, {
      activePhraseId: data.tasbeehPhrases[0]?.id || "istighfar",
      target: 33,
      sessionByPhrase: {},
      totalByPhrase: {},
      grandTotal: 0
    }),
    ameen: loadJson(STORAGE_KEYS.ameen, {}),
    duaFilter: "all",
    activeQuranId: data.quranSections[0]?.id || "fatihah",
    soundEnabled: loadJson(STORAGE_KEYS.sound, false)
  };

  // دمج الإعدادات الأساسية مع المعاينة المحلية إن وجدت
  function getActiveConfig() {
    return {
      name: state.customProfile.name || baseConfig.name || "فقيدنا أبو العزايم علي محمد",
      prefix:
        state.customProfile.prefix ||
        baseConfig.prefix ||
        "صدقة جارية عن روح",
      subtitle:
        baseConfig.subtitle ||
        "اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَاجْعَلْ قَبْرَهُ رَوْضَةً مِنْ رِيَاضِ الْجَنَّةِ",
      dateText:
        state.customProfile.dateText !== undefined
          ? state.customProfile.dateText
          : baseConfig.dateText || "",
      photoUrl:
        state.customProfile.photoDataUrl ||
        baseConfig.photoUrl ||
        "assets/abu-alazayem-square.jpg",
      footerNote:
        baseConfig.footerNote ||
        "ساهم بنشر هذه الصفحة، فالدال على الخير كفاعله — صدقة جارية بإذن الله",
      shareIntro:
        baseConfig.shareIntro ||
        "إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ — صفحة صدقة جارية ودعاء واستغفار عن روح"
    };
  }

  // عناصر DOM
  const el = {
    html: document.documentElement,
    memorialPhoto: document.getElementById("memorialPhoto"),
    memorialPrefix: document.getElementById("memorialPrefix"),
    memorialName: document.getElementById("memorialName"),
    memorialSubtitle: document.getElementById("memorialSubtitle"),
    memorialDate: document.getElementById("memorialDate"),
    footerNote: document.getElementById("footerNote"),
    heroTotalDhikr: document.getElementById("heroTotalDhikr"),
    heroTotalAmeen: document.getElementById("heroTotalAmeen"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),

    phraseTabs: document.getElementById("phraseTabs"),
    currentPhrase: document.getElementById("currentPhrase"),
    currentPhraseVirtue: document.getElementById("currentPhraseVirtue"),
    targetBtns: document.querySelectorAll(".target-btn"),
    tasbeehTapBtn: document.getElementById("tasbeehTapBtn"),
    ringFill: document.getElementById("ringFill"),
    sessionCount: document.getElementById("sessionCount"),
    cycleMeta: document.getElementById("cycleMeta"),
    milestoneNote: document.getElementById("milestoneNote"),
    phraseTotalCount: document.getElementById("phraseTotalCount"),
    grandTotalCount: document.getElementById("grandTotalCount"),
    soundToggleBtn: document.getElementById("soundToggleBtn"),
    resetCountBtn: document.getElementById("resetCountBtn"),
    resetConfirmBox: document.getElementById("resetConfirmBox"),
    confirmResetYes: document.getElementById("confirmResetYes"),
    confirmResetNo: document.getElementById("confirmResetNo"),

    duaFilters: document.querySelectorAll("#duaFilters .filter-btn"),
    duasList: document.getElementById("duasList"),

    quranTabs: document.getElementById("quranTabs"),
    quranTitle: document.getElementById("quranTitle"),
    quranMeta: document.getElementById("quranMeta"),
    quranBismillah: document.getElementById("quranBismillah"),
    quranText: document.getElementById("quranText"),
    copyQuranBtn: document.getElementById("copyQuranBtn"),
    shareQuranBtn: document.getElementById("shareQuranBtn"),
    audioBar: document.getElementById("audioBar"),
    audioPlayBtn: document.getElementById("audioPlayBtn"),
    audioLabel: document.getElementById("audioLabel"),
    audioSeek: document.getElementById("audioSeek"),
    audioTime: document.getElementById("audioTime"),
    audioStatus: document.getElementById("audioStatus"),
    quranAudio: document.getElementById("quranAudio"),

    shareUrlInput: document.getElementById("shareUrlInput"),
    heroWhatsappBtn: document.getElementById("heroWhatsappBtn"),
    copyLinkTopBtn: document.getElementById("copyLinkTopBtn"),
    copyUrlBtn: document.getElementById("copyUrlBtn"),
    shareWhatsappFooterBtn: document.getElementById("shareWhatsappFooterBtn"),
    nativeShareBtn: document.getElementById("nativeShareBtn"),

    editProfileBtn: document.getElementById("editProfileBtn"),
    openCustomizeFooterBtn: document.getElementById("openCustomizeFooterBtn"),
    customizeModal: document.getElementById("customizeModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    customizeForm: document.getElementById("customizeForm"),
    inputName: document.getElementById("inputName"),
    inputPrefix: document.getElementById("inputPrefix"),
    inputDate: document.getElementById("inputDate"),
    inputPhoto: document.getElementById("inputPhoto"),
    resetCustomBtn: document.getElementById("resetCustomBtn"),

    toast: document.getElementById("toast")
  };

  let toastTimer = null;
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2400);
  }

  function toArabicIndicDigits(num) {
    const digits = "٠١٢٣٤٥٦٧٨٩";
    return String(num).replace(/\d/g, (d) => digits[Number(d)]);
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  async function copyText(text, successMsg = "تم النسخ بنجاح") {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast(successMsg);
    } catch {
      showToast("تعذّر النسخ تلقائياً، يمكنك النسخ يدوياً.");
    }
  }

  function getPageShareUrl() {
    return window.location.href.split("#")[0];
  }

  function buildShareMessage(customBody) {
    const cfg = getActiveConfig();
    const url = getPageShareUrl();
    if (customBody) {
      return `${customBody}\n\n— عن روح ${cfg.name} رحمه الله\n${url}`;
    }
    return `${cfg.shareIntro} ${cfg.name} رحمه الله.\nاللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ وَاجْعَلْ قَبْرَهُ رَوْضَةً مِنْ رِيَاضِ الْجَنَّةِ.\n\nشاركنا الاستغفار والدعاء من هنا:\n${url}`;
  }

  function shareToWhatsapp(text) {
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, "_blank", "noopener,noreferrer");
  }

  // تطبيق البيانات الشخصية
  function renderProfile() {
    const cfg = getActiveConfig();
    el.memorialPhoto.src = cfg.photoUrl;
    el.memorialPhoto.alt = `صورة ${cfg.name} رحمه الله`;
    el.memorialPrefix.textContent = cfg.prefix;
    el.memorialName.textContent = cfg.name;
    el.memorialSubtitle.textContent = cfg.subtitle;
    el.memorialDate.textContent = cfg.dateText;
    el.memorialDate.hidden = !cfg.dateText;
    el.footerNote.textContent = cfg.footerNote;
    document.title = `صدقة جارية | ${cfg.name} رحمه الله`;
    el.shareUrlInput.value = getPageShareUrl();
  }

  // الوضع الليلي
  function applyTheme(theme) {
    el.html.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }

  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  if (savedTheme === "dark" || savedTheme === "light") {
    applyTheme(savedTheme);
  }

  el.themeToggleBtn.addEventListener("click", () => {
    const current = el.html.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  // صوت نقرة هادئة اختيارية باستخدام Web Audio API
  let audioCtx = null;
  function playSoftTick() {
    if (!state.soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!audioCtx) audioCtx = new AudioContext();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(340, audioCtx.currentTime + 0.045);
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.055);
    } catch {
      // تجاهل الأخطاء إن منع المتصفح الصوت
    }
  }

  function updateSummaryNumbers() {
    const totalAmeen = Object.values(state.ameen).reduce(
      (sum, count) => sum + (Number(count) || 0),
      0
    );
    el.heroTotalDhikr.textContent = (state.tasbeeh.grandTotal || 0).toLocaleString("en-US");
    el.heroTotalAmeen.textContent = totalAmeen.toLocaleString("en-US");
  }

  // ==========================================================================
  // المسبحة الإلكترونية
  // ==========================================================================
  el.ringFill.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
  el.ringFill.style.strokeDashoffset = `${RING_CIRCUMFERENCE}`;

  function getActivePhrase() {
    return (
      data.tasbeehPhrases.find((p) => p.id === state.tasbeeh.activePhraseId) ||
      data.tasbeehPhrases[0]
    );
  }

  function renderPhraseTabs() {
    el.phraseTabs.innerHTML = "";
    data.tasbeehPhrases.forEach((phrase) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `phrase-tab${phrase.id === state.tasbeeh.activePhraseId ? " active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute(
        "aria-selected",
        String(phrase.id === state.tasbeeh.activePhraseId)
      );
      btn.textContent = phrase.label;
      btn.addEventListener("click", () => {
        state.tasbeeh.activePhraseId = phrase.id;
        el.milestoneNote.textContent = "";
        saveJson(STORAGE_KEYS.tasbeeh, state.tasbeeh);
        renderPhraseTabs();
        renderTasbeeh();
      });
      el.phraseTabs.appendChild(btn);
    });
  }

  function renderTasbeeh() {
    const phrase = getActivePhrase();
    if (!phrase) return;

    const sessionVal = state.tasbeeh.sessionByPhrase[phrase.id] || 0;
    const phraseTotal = state.tasbeeh.totalByPhrase[phrase.id] || 0;
    const target = state.tasbeeh.target;

    el.currentPhrase.textContent = phrase.text;
    el.currentPhraseVirtue.textContent = phrase.virtue || "";
    el.sessionCount.textContent = sessionVal.toLocaleString("en-US");
    el.phraseTotalCount.textContent = phraseTotal.toLocaleString("en-US");
    el.grandTotalCount.textContent = (state.tasbeeh.grandTotal || 0).toLocaleString("en-US");

    el.targetBtns.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.target) === target);
    });

    if (target > 0) {
      const progress = Math.min((sessionVal % target === 0 && sessionVal > 0 ? target : sessionVal % target) / target, 1);
      el.ringFill.style.strokeDashoffset = `${RING_CIRCUMFERENCE * (1 - progress)}`;
      el.cycleMeta.textContent = `من ${target}`;
    } else {
      const loopProgress = (sessionVal % 100) / 100;
      el.ringFill.style.strokeDashoffset = `${RING_CIRCUMFERENCE * (1 - loopProgress)}`;
      el.cycleMeta.textContent = "عدّ مفتوح";
    }

    el.soundToggleBtn.textContent = state.soundEnabled ? "الصوت: مفعّل" : "الصوت: متوقف";
    el.soundToggleBtn.classList.toggle("active", state.soundEnabled);
    el.soundToggleBtn.setAttribute("aria-pressed", String(state.soundEnabled));

    updateSummaryNumbers();
  }

  function handleTasbeehTap() {
    const phrase = getActivePhrase();
    if (!phrase) return;

    const id = phrase.id;
    state.tasbeeh.sessionByPhrase[id] = (state.tasbeeh.sessionByPhrase[id] || 0) + 1;
    state.tasbeeh.totalByPhrase[id] = (state.tasbeeh.totalByPhrase[id] || 0) + 1;
    state.tasbeeh.grandTotal = (state.tasbeeh.grandTotal || 0) + 1;
    saveJson(STORAGE_KEYS.tasbeeh, state.tasbeeh);

    // حركة لمسية لطيفة
    el.tasbeehTapBtn.classList.remove("ripple-active");
    void el.tasbeehTapBtn.offsetWidth;
    el.tasbeehTapBtn.classList.add("ripple-active");

    if (navigator.vibrate) {
      try {
        navigator.vibrate(14);
      } catch {
        // تجاهل إن لم يكن مدعوماً
      }
    }
    playSoftTick();

    const currentSession = state.tasbeeh.sessionByPhrase[id];
    const target = state.tasbeeh.target;
    if (target > 0 && currentSession % target === 0) {
      const cfg = getActiveConfig();
      el.milestoneNote.textContent = `تقبّل الله منك — أتممت ${currentSession} تسبيحة وأهديت ثوابها لروح ${cfg.name}.`;
    } else if (el.milestoneNote.textContent && currentSession % target === 1) {
      el.milestoneNote.textContent = "";
    }

    renderTasbeeh();
  }

  el.tasbeehTapBtn.addEventListener("click", handleTasbeehTap);

  el.targetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tasbeeh.target = Number(btn.dataset.target);
      el.milestoneNote.textContent = "";
      saveJson(STORAGE_KEYS.tasbeeh, state.tasbeeh);
      renderTasbeeh();
    });
  });

  el.soundToggleBtn.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    saveJson(STORAGE_KEYS.sound, state.soundEnabled);
    renderTasbeeh();
  });

  el.resetCountBtn.addEventListener("click", () => {
    el.resetConfirmBox.hidden = false;
  });

  el.confirmResetNo.addEventListener("click", () => {
    el.resetConfirmBox.hidden = true;
  });

  el.confirmResetYes.addEventListener("click", () => {
    const phrase = getActivePhrase();
    if (phrase) {
      state.tasbeeh.sessionByPhrase[phrase.id] = 0;
    }
    el.milestoneNote.textContent = "";
    el.resetConfirmBox.hidden = true;
    saveJson(STORAGE_KEYS.tasbeeh, state.tasbeeh);
    renderTasbeeh();
    showToast("تم تصفير عدّاد الدورة الحالية");
  });

  // اختصار لوحة المفاتيح للتسبيح عند عدم الكتابة في حقل نصي
  document.addEventListener("keydown", (event) => {
    if (event.code !== "Space") return;
    if (!el.customizeModal.hidden) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") {
      return;
    }
    event.preventDefault();
    handleTasbeehTap();
  });

  // ==========================================================================
  // الأدعية المأثورة
  // ==========================================================================
  function renderDuas() {
    el.duasList.innerHTML = "";
    const filtered = data.duas.filter((d) =>
      state.duaFilter === "all" ? true : d.category === state.duaFilter
    );

    filtered.forEach((dua) => {
      const card = document.createElement("article");
      card.className = "dua-card";

      const p = document.createElement("p");
      p.className = "dua-text";
      p.textContent = dua.text;

      const source = document.createElement("span");
      source.className = "dua-source";
      source.textContent = dua.source;

      const actions = document.createElement("div");
      actions.className = "dua-actions";

      const ameenCount = Number(state.ameen[dua.id]) || 0;
      const ameenBtn = document.createElement("button");
      ameenBtn.type = "button";
      ameenBtn.className = "ameen-btn";
      ameenBtn.innerHTML = `<span>آمين يا رب</span><span class="ameen-count">${ameenCount}</span>`;
      ameenBtn.addEventListener("click", () => {
        state.ameen[dua.id] = (Number(state.ameen[dua.id]) || 0) + 1;
        saveJson(STORAGE_KEYS.ameen, state.ameen);
        const countSpan = ameenBtn.querySelector(".ameen-count");
        if (countSpan) countSpan.textContent = String(state.ameen[dua.id]);
        updateSummaryNumbers();
        showToast("اللهم تقبّل الدعاء واجعله في ميزان الحسنات");
      });

      const group = document.createElement("div");
      group.className = "dua-action-group";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "action-btn";
      copyBtn.textContent = "نسخ الدعاء";
      copyBtn.addEventListener("click", () => {
        const cfg = getActiveConfig();
        copyText(`${dua.text}\n— عن روح ${cfg.name} رحمه الله`, "تم نسخ الدعاء");
      });

      const waBtn = document.createElement("button");
      waBtn.type = "button";
      waBtn.className = "action-btn action-btn-wa";
      waBtn.textContent = "مشاركة واتساب";
      waBtn.addEventListener("click", () => {
        shareToWhatsapp(buildShareMessage(dua.text));
      });

      group.append(copyBtn, waBtn);
      actions.append(ameenBtn, group);
      card.append(p, source, actions);
      el.duasList.appendChild(card);
    });
  }

  el.duaFilters.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.duaFilter = btn.dataset.filter || "all";
      el.duaFilters.forEach((b) => b.classList.toggle("active", b === btn));
      renderDuas();
    });
  });

  // ==========================================================================
  // القرآن الكريم وآيات الرحمة + مشغّل التلاوة
  // ==========================================================================
  function getActiveQuranSection() {
    return (
      data.quranSections.find((s) => s.id === state.activeQuranId) ||
      data.quranSections[0]
    );
  }

  function stopQuranAudio() {
    el.quranAudio.pause();
    el.audioPlayBtn.classList.remove("playing");
    el.audioSeek.value = "0";
    el.audioTime.textContent = "0:00";
  }

  function renderQuranTabs() {
    el.quranTabs.innerHTML = "";
    data.quranSections.forEach((sec) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `quran-tab${sec.id === state.activeQuranId ? " active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(sec.id === state.activeQuranId));
      btn.textContent = sec.tab;
      btn.addEventListener("click", () => {
        if (sec.id === state.activeQuranId) return;
        state.activeQuranId = sec.id;
        stopQuranAudio();
        renderQuranTabs();
        renderQuranSection();
      });
      el.quranTabs.appendChild(btn);
    });
  }

  function renderQuranSection() {
    const sec = getActiveQuranSection();
    if (!sec) return;

    el.quranTitle.textContent = sec.title;
    el.quranMeta.textContent = sec.meta;
    el.quranBismillah.hidden = !sec.showBismillah;
    el.audioStatus.hidden = true;
    el.audioStatus.textContent = "";

    if (sec.audioUrl) {
      el.audioBar.hidden = false;
      el.audioLabel.textContent = sec.audioLabel || "تلاوة قرآنية هادئة";
      if (el.quranAudio.dataset.src !== sec.audioUrl) {
        el.quranAudio.src = sec.audioUrl;
        el.quranAudio.dataset.src = sec.audioUrl;
        el.quranAudio.load();
      }
    } else {
      el.audioBar.hidden = true;
      el.quranAudio.removeAttribute("src");
      el.quranAudio.dataset.src = "";
    }

    el.quranText.innerHTML = "";
    if (sec.cards && sec.cards.length) {
      const wrap = document.createElement("div");
      wrap.className = "mercy-verse-list";
      sec.cards.forEach((item) => {
        const box = document.createElement("div");
        box.className = "mercy-verse-item";
        const p = document.createElement("p");
        p.textContent = item.text;
        const ref = document.createElement("span");
        ref.className = "mercy-verse-ref";
        ref.textContent = item.ref;
        box.append(p, ref);
        wrap.appendChild(box);
      });
      el.quranText.appendChild(wrap);
    } else if (sec.ayahs) {
      sec.ayahs.forEach((ayah, idx) => {
        const marker = `﴿${toArabicIndicDigits(idx + 1)}﴾`;
        const words = ayah.trim().split(/\s+/);
        const lastWord = words.pop() || "";
        if (words.length) {
          el.quranText.append(document.createTextNode(`${words.join(" ")} `));
        }
        const tail = document.createElement("span");
        tail.className = "ayah-tail";
        tail.append(document.createTextNode(`${lastWord}\u00A0`));
        const num = document.createElement("span");
        num.className = "ayah-num";
        num.textContent = marker;
        tail.append(num);
        el.quranText.append(tail, document.createTextNode(" "));
      });
    }
  }

  function getActiveQuranPlainText() {
    const sec = getActiveQuranSection();
    if (!sec) return "";
    if (sec.cards) {
      return sec.cards.map((c) => `${c.text}\n(${c.ref})`).join("\n\n");
    }
    const header = `${sec.title}\n${sec.showBismillah ? "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\n" : ""}`;
    const body = sec.ayahs
      .map((a, i) => `${a} ﴿${toArabicIndicDigits(i + 1)}﴾`)
      .join(" ");
    return `${header}${body}`;
  }

  el.audioPlayBtn.addEventListener("click", async () => {
    if (!el.quranAudio.src) return;
    el.audioStatus.hidden = true;
    if (el.quranAudio.paused) {
      try {
        await el.quranAudio.play();
        el.audioPlayBtn.classList.add("playing");
        el.audioPlayBtn.setAttribute("aria-label", "إيقاف التلاوة مؤقتاً");
      } catch {
        el.audioPlayBtn.classList.remove("playing");
        el.audioStatus.hidden = false;
        el.audioStatus.textContent =
          "تعذّر تشغيل التلاوة الصوتية حالياً (تحقق من الاتصال بالإنترنت). يمكنك قراءة الآيات مباشرة.";
      }
    } else {
      el.quranAudio.pause();
      el.audioPlayBtn.classList.remove("playing");
      el.audioPlayBtn.setAttribute("aria-label", "تشغيل التلاوة");
    }
  });

  el.quranAudio.addEventListener("timeupdate", () => {
    if (!el.quranAudio.duration) return;
    const pct = (el.quranAudio.currentTime / el.quranAudio.duration) * 100;
    el.audioSeek.value = String(pct);
    el.audioTime.textContent = formatTime(el.quranAudio.currentTime);
  });

  el.quranAudio.addEventListener("ended", () => {
    el.audioPlayBtn.classList.remove("playing");
    el.audioSeek.value = "0";
    el.audioTime.textContent = "0:00";
  });

  el.quranAudio.addEventListener("error", () => {
    el.audioPlayBtn.classList.remove("playing");
    el.audioStatus.hidden = false;
    el.audioStatus.textContent =
      "التلاوة الصوتية غير متاحة حالياً — يمكنك قراءة الآيات كاملة بالأعلى.";
  });

  el.audioSeek.addEventListener("input", () => {
    if (!el.quranAudio.duration) return;
    el.quranAudio.currentTime =
      (Number(el.audioSeek.value) / 100) * el.quranAudio.duration;
  });

  el.copyQuranBtn.addEventListener("click", () => {
    copyText(getActiveQuranPlainText(), "تم نسخ الآيات الكريمة");
  });

  el.shareQuranBtn.addEventListener("click", () => {
    shareToWhatsapp(buildShareMessage(getActiveQuranPlainText()));
  });

  // ==========================================================================
  // المشاركة والرابط
  // ==========================================================================
  el.heroWhatsappBtn.addEventListener("click", () => {
    shareToWhatsapp(buildShareMessage());
  });

  el.shareWhatsappFooterBtn.addEventListener("click", () => {
    shareToWhatsapp(buildShareMessage());
  });

  el.copyLinkTopBtn.addEventListener("click", () => {
    copyText(getPageShareUrl(), "تم نسخ رابط الصفحة");
  });

  el.copyUrlBtn.addEventListener("click", () => {
    copyText(getPageShareUrl(), "تم نسخ رابط الصفحة");
  });

  el.nativeShareBtn.addEventListener("click", async () => {
    const shareData = {
      title: `صدقة جارية | ${getActiveConfig().name}`,
      text: buildShareMessage(),
      url: getPageShareUrl()
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // ألغى المستخدم نافذة المشاركة
      }
    } else {
      copyText(buildShareMessage(), "تم نسخ رسالة المشاركة والرابط");
    }
  });

  // ==========================================================================
  // نافذة التخصيص (معاينة محلية)
  // ==========================================================================
  function openModal() {
    const cfg = getActiveConfig();
    el.inputName.value = cfg.name;
    el.inputPrefix.value = cfg.prefix;
    el.inputDate.value = cfg.dateText;
    el.inputPhoto.value = "";
    el.customizeModal.hidden = false;
    el.inputName.focus();
  }

  function closeModal() {
    el.customizeModal.hidden = true;
  }

  el.editProfileBtn.addEventListener("click", openModal);
  el.openCustomizeFooterBtn.addEventListener("click", openModal);
  el.closeModalBtn.addEventListener("click", closeModal);
  el.customizeModal.addEventListener("click", (event) => {
    if (event.target === el.customizeModal) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !el.customizeModal.hidden) {
      closeModal();
    }
  });

  el.customizeForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const updated = {
      ...state.customProfile,
      name: el.inputName.value.trim() || baseConfig.name,
      prefix: el.inputPrefix.value.trim() || baseConfig.prefix,
      dateText: el.inputDate.value.trim()
    };

    const file = el.inputPhoto.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        updated.photoDataUrl = String(reader.result);
        state.customProfile = updated;
        saveJson(STORAGE_KEYS.custom, state.customProfile);
        renderProfile();
        closeModal();
        showToast("تم تحديث الاسم والصورة للمعاينة");
      };
      reader.readAsDataURL(file);
    } else {
      state.customProfile = updated;
      saveJson(STORAGE_KEYS.custom, state.customProfile);
      renderProfile();
      closeModal();
      showToast("تم تحديث البيانات للمعاينة");
    }
  });

  el.resetCustomBtn.addEventListener("click", () => {
    state.customProfile = {};
    localStorage.removeItem(STORAGE_KEYS.custom);
    renderProfile();
    closeModal();
    showToast("تمت استعادة البيانات الافتراضية");
  });

  // التهيئة الأولى
  renderProfile();
  renderPhraseTabs();
  renderTasbeeh();
  renderDuas();
  renderQuranTabs();
  renderQuranSection();
})();
