(function () {
  "use strict";

  /* Editable pricing placeholder configuration for the Cardtiva owner */
  const PRICE_TIERS = {
    monthly: {
      individual: { value: "$XX", unit: "per month (editable placeholder)" },
      team: { value: "$XX", unit: "per seat / month (editable placeholder)" }
    },
    annual: {
      individual: { value: "$XX", unit: "per month billed yearly (editable placeholder)" },
      team: { value: "$XX", unit: "per seat / month billed yearly (editable placeholder)" }
    }
  };

  /* Real verified John Curri card assets & exact Whisper cue timestamps */
  const JOHN_CARD = {
    name: "John Curri",
    cardUrl: "https://b7series-cell.github.io/holo-cards/john/",
    vcardFile: "./assets/john/john-curri.vcf",
    saveCueStart: 7.55,
    saveCueEnd: 9.45,
    outfits: {
      suit: {
        label: "Charcoal Suit",
        idle: "./assets/john/idle.mp4",
        greeting: "./assets/john/greeting.mp4",
        cutout: "./assets/john/cutouts/suit.webp"
      },
      "tweed-burgundy": {
        label: "Tweed and Burgundy",
        idle: "./assets/john/outfits/tweed-burgundy-idle.mp4",
        greeting: "./assets/john/outfits/tweed-burgundy-greeting.mp4",
        cutout: "./assets/john/cutouts/tweed-burgundy.webp"
      },
      "navy-paisley": {
        label: "Navy and Paisley",
        idle: "./assets/john/outfits/navy-paisley-idle.mp4",
        greeting: "./assets/john/outfits/navy-paisley-greeting.mp4",
        cutout: "./assets/john/cutouts/navy-paisley.webp"
      },
      "red-paisley": {
        label: "Red Paisley",
        idle: "./assets/john/outfits/red-paisley-idle.mp4",
        greeting: "./assets/john/outfits/red-paisley-greeting.mp4",
        cutout: "./assets/john/cutouts/red-paisley.webp"
      },
      lemon: {
        label: "Lemon Print",
        idle: "./assets/john/outfits/lemon-idle.mp4",
        greeting: "./assets/john/outfits/lemon-greeting.mp4",
        cutout: "./assets/john/cutouts/lemon.webp"
      },
      "grey-tweed": {
        label: "Grey Tweed",
        idle: "./assets/john/outfits/grey-tweed-idle.mp4",
        greeting: "./assets/john/outfits/grey-tweed-greeting.mp4",
        cutout: "./assets/john/cutouts/grey-tweed.webp"
      }
    }
  };

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function readCssToken(name, fallback) {
    const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return val || fallback;
  }

  function hexToRgb(hex) {
    const clean = hex.replace("#", "").trim();
    const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
    if (Number.isNaN(n)) return { r: 46, g: 230, b: 176 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  /* ---- Mobile menu ---- */
  const menuToggleBtn = document.getElementById("menuToggleBtn");
  const mobileMenu = document.getElementById("mobileMenu");

  function closeMobileMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.remove("is-open");
    menuToggleBtn.setAttribute("aria-expanded", "false");
    window.setTimeout(() => {
      if (!mobileMenu.classList.contains("is-open")) {
        mobileMenu.hidden = true;
      }
    }, 200);
  }

  if (menuToggleBtn && mobileMenu) {
    menuToggleBtn.addEventListener("click", () => {
      const open = menuToggleBtn.getAttribute("aria-expanded") === "true";
      if (open) {
        closeMobileMenu();
      } else {
        mobileMenu.hidden = false;
        menuToggleBtn.setAttribute("aria-expanded", "true");
        window.requestAnimationFrame(() => mobileMenu.classList.add("is-open"));
      }
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileMenu);
    });
  }

  /* ---- Hero Live Alpha-Packed Video Compositor & Outfit Sync ---- */
  const liveStageCard = document.getElementById("liveStageCard");
  const modeNaturalBtn = document.getElementById("modeNaturalBtn");
  const modeHoloBtn = document.getElementById("modeHoloBtn");
  const activeOutfitLabel = document.getElementById("activeOutfitLabel");
  const holoPoster = document.getElementById("holoPoster");
  const canvas = document.getElementById("holoCanvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const idleVideo = document.getElementById("idleVideo");
  const greetVideo = document.getElementById("greetVideo");
  const hearBtn = document.getElementById("hearBtn");
  const hearBtnLabel = document.getElementById("hearBtnLabel");
  const speechBar = document.getElementById("speechBar");
  const speechFill = document.getElementById("speechFill");
  const speechTime = document.getElementById("speechTime");
  const stageNotice = document.getElementById("stageNotice");
  const saveContactBtn = document.getElementById("saveContactBtn");
  const saveContactLabel = document.getElementById("saveContactLabel");
  const arPersonImg = document.getElementById("arPersonImg");

  let currentOutfit = "suit";
  let renderMode = "natural";
  let isGreeting = false;
  let canvasFallback = false;
  let framePainted = false;

  const holoRgb = hexToRgb(readCssToken("--holo", "#2ee6b0"));
  const floorShadowNatural = readCssToken("--card-floor-shadow", "rgba(11, 12, 14, 0.24)");
  const floorShadowDark = readCssToken("--card-floor-shadow-dark", "rgba(0, 0, 0, 0.5)");

  const canvasW = canvas ? canvas.width : 544;
  const canvasH = canvas ? canvas.height : 960;

  const alphaOff = document.createElement("canvas");
  alphaOff.width = canvasW * 2;
  alphaOff.height = canvasH;
  const alphaCtx = alphaOff.getContext("2d", { willReadFrequently: true });

  const natOff = document.createElement("canvas");
  natOff.width = canvasW;
  natOff.height = canvasH;
  const natCtx = natOff.getContext("2d", { willReadFrequently: true });

  const dust = Array.from({ length: 20 }, (_, i) => ({
    x: ((i * 53) % 100) / 100,
    y: ((i * 29) % 100) / 100,
    v: 0.00014 + (i % 4) * 0.00004,
    s: 1 + (i % 3) * 0.65
  }));

  function showStageNotice(msg) {
    if (!stageNotice) return;
    if (!msg) {
      stageNotice.classList.remove("is-visible");
      stageNotice.textContent = "";
      return;
    }
    stageNotice.textContent = msg;
    stageNotice.classList.add("is-visible");
  }

  function setDisplayMode(mode) {
    renderMode = mode === "hologram" ? "hologram" : "natural";
    const isHolo = renderMode === "hologram";
    liveStageCard.classList.toggle("is-hologram", isHolo);
    modeNaturalBtn.setAttribute("aria-pressed", isHolo ? "false" : "true");
    modeHoloBtn.setAttribute("aria-pressed", isHolo ? "true" : "false");
    if (canvasFallback && holoPoster) {
      holoPoster.classList.remove("is-hidden");
    } else if (prefersReducedMotion && !isGreeting) {
      window.requestAnimationFrame(renderTick);
    }
  }

  modeNaturalBtn.addEventListener("click", () => setDisplayMode("natural"));
  modeHoloBtn.addEventListener("click", () => setDisplayMode("hologram"));

  function syncOutfitUI(slug) {
    const cfg = JOHN_CARD.outfits[slug];
    if (!cfg) return;
    activeOutfitLabel.textContent = cfg.label;
    holoPoster.src = cfg.cutout;
    holoPoster.alt = `John Curri standing full-body studio cutout in ${cfg.label}`;
    if (arPersonImg) {
      arPersonImg.src = cfg.cutout;
      arPersonImg.alt = `John Curri wearing ${cfg.label} placed in the preview room`;
    }
    document.querySelectorAll("[data-outfit]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-outfit") === slug ? "true" : "false");
    });
    document.querySelectorAll("[data-outfit-select]").forEach((card) => {
      const active = card.getAttribute("data-outfit-select") === slug;
      card.setAttribute("aria-pressed", active ? "true" : "false");
      const label = card.querySelector("[data-outfit-state]");
      if (label) label.textContent = active ? "Active" : "Select";
    });
  }

  function stopGreeting() {
    isGreeting = false;
    greetVideo.pause();
    greetVideo.currentTime = 0;
    hearBtn.classList.remove("is-playing");
    hearBtnLabel.textContent = "Play greeting";
    speechBar.classList.remove("is-visible");
    speechFill.style.transform = "scaleX(0)";
    speechTime.textContent = "0.0s";
    saveContactBtn.classList.remove("is-cue");
    if (!prefersReducedMotion && !canvasFallback) {
      idleVideo.play().catch(() => {});
    }
  }

  function selectOutfit(slug) {
    const cfg = JOHN_CARD.outfits[slug];
    if (!cfg || slug === currentOutfit) return;
    currentOutfit = slug;
    framePainted = false;
    holoPoster.classList.remove("is-hidden");
    showStageNotice("");
    if (isGreeting) stopGreeting();
    syncOutfitUI(slug);

    if (!canvasFallback) {
      idleVideo.src = cfg.idle;
      idleVideo.load();
      if (!prefersReducedMotion) {
        idleVideo.play().catch(() => {});
      }
    }
  }

  document.querySelectorAll("[data-outfit]").forEach((btn) => {
    btn.addEventListener("click", () => selectOutfit(btn.getAttribute("data-outfit")));
  });

  document.querySelectorAll("[data-outfit-select]").forEach((card) => {
    card.addEventListener("click", () => {
      const slug = card.getAttribute("data-outfit-select");
      selectOutfit(slug);
    });
  });

  hearBtn.addEventListener("click", () => {
    if (isGreeting) {
      stopGreeting();
      return;
    }
    showStageNotice("");
    isGreeting = true;
    const cfg = JOHN_CARD.outfits[currentOutfit];
    if (cfg && greetVideo.getAttribute("src") !== cfg.greeting) {
      greetVideo.src = cfg.greeting;
      greetVideo.load();
    }
    greetVideo.currentTime = 0;
    greetVideo.muted = false;
    const p = greetVideo.play();
    if (p && p.catch) {
      p.catch(() => {
        showStageNotice("Open this page over HTTP or tap unmute to hear John’s voice greeting.");
        stopGreeting();
      });
    }
    hearBtn.classList.add("is-playing");
    hearBtnLabel.textContent = "Stop greeting";
    speechBar.classList.add("is-visible");
  });

  greetVideo.addEventListener("ended", stopGreeting);

  greetVideo.addEventListener("timeupdate", () => {
    if (!isGreeting) return;
    const t = greetVideo.currentTime || 0;
    const dur = greetVideo.duration || 11;
    speechFill.style.transform = `scaleX(${Math.min(1, t / dur).toFixed(3)})`;
    speechTime.textContent = `${t.toFixed(1)}s`;
    const inCue = t >= JOHN_CARD.saveCueStart && t <= JOHN_CARD.saveCueEnd;
    saveContactBtn.classList.toggle("is-cue", inCue);
  });

  /* Exact alpha-packed compositor matching dist/john/index.html drawAlphaPackedFrame */
  function drawAlphaPackedFrame(videoEl) {
    if (!ctx || !videoEl || videoEl.readyState < 2 || canvasFallback) return false;
    try {
      alphaCtx.drawImage(videoEl, 0, 0, canvasW * 2, canvasH);
      const left = alphaCtx.getImageData(0, 0, canvasW, canvasH);
      const right = alphaCtx.getImageData(canvasW, 0, canvasW, canvasH);
      const lData = left.data;
      const rData = right.data;
      for (let i = 0; i < lData.length; i += 4) {
        const a = rData[i];
        lData[i + 3] = a <= 6 ? 0 : a;
      }
      natCtx.putImageData(left, 0, 0);

      ctx.save();
      ctx.fillStyle = renderMode === "hologram" ? floorShadowDark : floorShadowNatural;
      ctx.beginPath();
      ctx.ellipse(canvasW * 0.5, canvasH - 28, 86, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.drawImage(natOff, 0, 0, canvasW, canvasH);
      return true;
    } catch (err) {
      canvasFallback = true;
      holoPoster.classList.remove("is-hidden");
      showStageNotice("Serve via HTTP (e.g. localhost) for live alpha-packed video playback. Showing crisp zero-halo WebP preview.");
      return false;
    }
  }

  function drawHologramFrame(videoEl, t) {
    if (!ctx || canvasFallback) return false;
    const { r, g, b } = holoRgb;
    const hasVideo = videoEl && videoEl.readyState >= 2;
    const hasPoster = holoPoster && holoPoster.complete && holoPoster.naturalWidth > 0;
    if (!hasVideo && !hasPoster) return false;

    try {
      const flicker = prefersReducedMotion
        ? 0.96
        : 0.92 + Math.sin(t * 0.022) * 0.035 + Math.sin(t * 0.068) * 0.02;

      const baseY = canvasH - 34;
      const cx = canvasW * 0.5;

      /* Rising emerald projector light cone behind John */
      const beam = ctx.createLinearGradient(0, baseY, 0, 56);
      beam.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(0.28 * flicker).toFixed(3)})`);
      beam.addColorStop(0.58, `rgba(${r}, ${g}, ${b}, ${(0.07 * flicker).toFixed(3)})`);
      beam.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(cx - 78, baseY);
      ctx.lineTo(cx - 148, 56);
      ctx.lineTo(cx + 148, 56);
      ctx.lineTo(cx + 78, baseY);
      ctx.closePath();
      ctx.fill();

      /* Glowing projector ring beneath shoes */
      ctx.save();
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.85 * flicker).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 6, 94, 16, 0, 0, Math.PI * 2);
      ctx.stroke();

      const pulse = prefersReducedMotion ? 0 : Math.sin(t * (isGreeting ? 0.015 : 0.0028)) * (isGreeting ? 8 : 3);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.4 * flicker).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 6, 62 + pulse, 10 + pulse * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      /* Full-colorized zero-halo John Curri */
      if (hasVideo) {
        alphaCtx.drawImage(videoEl, 0, 0, canvasW * 2, canvasH);
        const left = alphaCtx.getImageData(0, 0, canvasW, canvasH);
        const right = alphaCtx.getImageData(canvasW, 0, canvasW, canvasH);
        const lData = left.data;
        const rData = right.data;
        for (let i = 0; i < lData.length; i += 4) {
          const a = rData[i];
          lData[i + 3] = a <= 6 ? 0 : a;
        }
        natCtx.putImageData(left, 0, 0);
        ctx.drawImage(natOff, 0, 0, canvasW, canvasH);
      } else {
        ctx.drawImage(holoPoster, 0, 0, canvasW, canvasH);
      }

      /* Subtle rising emerald dust motes around periphery */
      dust.forEach((m, idx) => {
        const dy = prefersReducedMotion ? m.y * (canvasH - 72) : (((m.y - t * m.v) % 1) + 1) % 1 * (canvasH - 68) + 12;
        const side = idx % 2 === 0 ? -1 : 1;
        const dx = cx + side * (110 + (m.x * 80)) + (prefersReducedMotion ? 0 : Math.sin(t * 0.001 + idx) * 8);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.34 * flicker).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, m.s, 0, Math.PI * 2);
        ctx.fill();
      });

      return true;
    } catch (err) {
      canvasFallback = true;
      holoPoster.classList.remove("is-hidden");
      return false;
    }
  }

  function renderTick(t) {
    if (ctx && !canvasFallback) {
      const activeVid = isGreeting ? greetVideo : idleVideo;
      ctx.clearRect(0, 0, canvasW, canvasH);
      let ok = false;
      if (renderMode === "hologram") {
        ok = drawHologramFrame(activeVid, t);
      } else if (activeVid && activeVid.readyState >= 2) {
        ok = drawAlphaPackedFrame(activeVid);
      }
      if (ok) {
        framePainted = true;
        holoPoster.classList.add("is-hidden");
      } else {
        holoPoster.classList.remove("is-hidden");
      }
    }
    if (!prefersReducedMotion || isGreeting) {
      window.requestAnimationFrame(renderTick);
    }
  }

  if (window.location.protocol !== "file:" && !prefersReducedMotion) {
    idleVideo.play().catch(() => {});
  }
  window.requestAnimationFrame(renderTick);

  /* ---- Save Contact (.vcf download) ---- */
  saveContactBtn.addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = JOHN_CARD.vcardFile;
    a.download = "john-curri.vcf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    saveContactBtn.classList.remove("is-cue");
    saveContactBtn.classList.add("is-saved");
    saveContactLabel.textContent = "Contact saved";
    window.setTimeout(() => {
      saveContactBtn.classList.remove("is-saved");
      saveContactLabel.textContent = "Save contact (.vcf)";
    }, 2400);
  });

  /* ---- Zero-Halo Transparency Backdrop Switcher ---- */
  const alphaResultPane = document.getElementById("alphaResultPane");
  document.querySelectorAll("[data-alpha-bg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bg = btn.getAttribute("data-alpha-bg");
      document.querySelectorAll("[data-alpha-bg]").forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      alphaResultPane.classList.remove("is-holo", "is-checker", "is-cobalt");
      alphaResultPane.classList.add(`is-${bg}`);
    });
  });

  /* ---- AR Room Placement Preview Simulator ---- */
  const arStage = document.getElementById("arStage");
  const arPerson = document.getElementById("arPerson");
  const arBackdropOpenHouse = document.getElementById("arBackdropOpenHouse");
  const arBackdropOffice = document.getElementById("arBackdropOffice");
  const arScaleRange = document.getElementById("arScaleRange");
  const arScaleVal = document.getElementById("arScaleVal");
  const arLockBtn = document.getElementById("arLockBtn");
  const arResetBtn = document.getElementById("arResetBtn");
  const arStatusBadge = document.getElementById("arStatusBadge");
  const arHintText = document.getElementById("arHintText");

  let arX = 0;
  let arY = 0;
  let arScale = 1;
  let arLocked = false;
  let arDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;

  function applyArTransform() {
    arPerson.style.transform = `translate(calc(-50% + ${arX.toFixed(1)}px), ${arY.toFixed(1)}px) scale(${arScale})`;
    arScaleVal.textContent = `${Math.round(arScale * 100)}%`;
  }

  document.querySelectorAll("[data-ar-scene]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const scene = btn.getAttribute("data-ar-scene");
      document.querySelectorAll("[data-ar-scene]").forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      arBackdropOpenHouse.classList.toggle("is-hidden", scene !== "open-house");
      arBackdropOffice.classList.toggle("is-hidden", scene !== "office-lobby");
    });
  });

  arScaleRange.addEventListener("input", () => {
    arScale = Number(arScaleRange.value);
    applyArTransform();
  });

  arLockBtn.addEventListener("click", () => {
    arLocked = !arLocked;
    arStage.classList.toggle("is-locked", arLocked);
    arLockBtn.setAttribute("aria-pressed", arLocked ? "true" : "false");
    arLockBtn.textContent = arLocked ? "Unlock position" : "Lock position";
    arScaleRange.disabled = arLocked;
    arStatusBadge.textContent = arLocked ? "Locked in room" : "Unlocked";
    arHintText.textContent = arLocked
      ? "Position locked to floor anchor (unlock to reposition)"
      : "Drag presenter across the room or use scale slider";
  });

  arResetBtn.addEventListener("click", () => {
    arX = 0;
    arY = 0;
    arScale = 1;
    arScaleRange.value = "1";
    applyArTransform();
  });

  arStage.addEventListener("pointerdown", (e) => {
    if (arLocked) return;
    arDragging = true;
    dragStartX = e.clientX - arX;
    dragStartY = e.clientY - arY;
    arStage.setPointerCapture(e.pointerId);
  });

  arStage.addEventListener("pointermove", (e) => {
    if (!arDragging || arLocked) return;
    const rect = arStage.getBoundingClientRect();
    const maxX = rect.width * 0.36;
    const maxY = rect.height * 0.14;
    arX = Math.max(-maxX, Math.min(maxX, e.clientX - dragStartX));
    arY = Math.max(-maxY, Math.min(maxY * 0.5, e.clientY - dragStartY));
    applyArTransform();
  });

  arStage.addEventListener("pointerup", () => { arDragging = false; });
  arStage.addEventListener("pointercancel", () => { arDragging = false; });

  /* ---- Billing Preview Toggle & Plan Selection ---- */
  const billMonthlyBtn = document.getElementById("billMonthlyBtn");
  const billAnnualBtn = document.getElementById("billAnnualBtn");
  const priceIndividual = document.getElementById("priceIndividual");
  const unitIndividual = document.getElementById("unitIndividual");
  const priceTeam = document.getElementById("priceTeam");
  const unitTeam = document.getElementById("unitTeam");

  function setBillingCycle(cycle) {
    const data = PRICE_TIERS[cycle] || PRICE_TIERS.monthly;
    const isAnnual = cycle === "annual";
    billMonthlyBtn.setAttribute("aria-pressed", isAnnual ? "false" : "true");
    billAnnualBtn.setAttribute("aria-pressed", isAnnual ? "true" : "false");
    priceIndividual.textContent = data.individual.value;
    unitIndividual.textContent = data.individual.unit;
    priceTeam.textContent = data.team.value;
    unitTeam.textContent = data.team.unit;
  }

  billMonthlyBtn.addEventListener("click", () => setBillingCycle("monthly"));
  billAnnualBtn.addEventListener("click", () => setBillingCycle("annual"));

  const subPlan = document.getElementById("subPlan");
  const teamSizeField = document.getElementById("teamSizeField");

  function syncPlanFields() {
    teamSizeField.hidden = subPlan.value !== "team";
  }

  subPlan.addEventListener("change", syncPlanFields);

  document.querySelectorAll("[data-select-plan]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const plan = btn.getAttribute("data-select-plan");
      subPlan.value = plan === "team" ? "team" : "individual";
      syncPlanFields();
      document.getElementById("subscribe").scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      window.setTimeout(() => {
        document.getElementById("subName").focus({ preventScroll: true });
      }, prefersReducedMotion ? 0 : 420);
    });
  });

  /* ---- Subscribe / Inquiry Form (Front-End Preview Only) ---- */
  const subscribeForm = document.getElementById("subscribeForm");
  const formConfirmation = document.getElementById("formConfirmation");
  const confirmationSummary = document.getElementById("confirmationSummary");
  const copySummaryBtn = document.getElementById("copySummaryBtn");
  const newRequestBtn = document.getElementById("newRequestBtn");

  const subName = document.getElementById("subName");
  const subEmail = document.getElementById("subEmail");
  const subCompany = document.getElementById("subCompany");
  const subSeats = document.getElementById("subSeats");
  const subNotes = document.getElementById("subNotes");
  const errName = document.getElementById("errName");
  const errEmail = document.getElementById("errEmail");
  const errSeats = document.getElementById("errSeats");

  function clearFieldError(input, errEl) {
    input.removeAttribute("aria-invalid");
    errEl.textContent = "";
  }

  function setFieldError(input, errEl, msg) {
    input.setAttribute("aria-invalid", "true");
    errEl.textContent = msg;
  }

  subscribeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearFieldError(subName, errName);
    clearFieldError(subEmail, errEmail);
    clearFieldError(subSeats, errSeats);

    let firstBad = null;
    const nameVal = subName.value.trim();
    const emailVal = subEmail.value.trim();
    const planVal = subPlan.value;
    const seatsVal = Number(subSeats.value);

    if (!nameVal) {
      setFieldError(subName, errName, "Enter your full name.");
      firstBad = firstBad || subName;
    }

    if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setFieldError(subEmail, errEmail, "Enter a valid work email address with an @ sign.");
      firstBad = firstBad || subEmail;
    }

    if (planVal === "team" && (!seatsVal || seatsVal < 2)) {
      setFieldError(subSeats, errSeats, "Enter a team size of 2 or more.");
      firstBad = firstBad || subSeats;
    }

    if (firstBad) {
      firstBad.focus();
      return;
    }

    const lines = [
      `Name: ${nameVal}`,
      `Email: ${emailVal}`,
      `Plan: ${planVal === "team" ? "Company / Team (placeholder tier)" : "Individual (placeholder tier)"}`
    ];
    if (subCompany.value.trim()) lines.push(`Company: ${subCompany.value.trim()}`);
    if (planVal === "team") lines.push(`Estimated seats: ${seatsVal}`);
    if (subNotes.value.trim()) lines.push(`Notes: ${subNotes.value.trim()}`);
    lines.push("Status: Saved locally in browser preview (no live payment backend yet)");

    const summaryText = lines.join("\n");
    try {
      localStorage.setItem("cardtiva_last_request", summaryText);
    } catch (err) {
      /* ignore storage restrictions */
    }

    confirmationSummary.textContent = summaryText;
    subscribeForm.hidden = true;
    formConfirmation.classList.add("is-visible");
    copySummaryBtn.focus();
  });

  copySummaryBtn.addEventListener("click", () => {
    const txt = confirmationSummary.textContent || "";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        copySummaryBtn.textContent = "Copied";
        window.setTimeout(() => { copySummaryBtn.textContent = "Copy summary"; }, 1800);
      }).catch(() => {});
    }
  });

  newRequestBtn.addEventListener("click", () => {
    subscribeForm.reset();
    syncPlanFields();
    formConfirmation.classList.remove("is-visible");
    subscribeForm.hidden = false;
    subName.focus();
  });

  /* ---- NFC & QR Modal ---- */
  const shareModal = document.getElementById("shareModal");
  const shareCloseBtn = document.getElementById("shareCloseBtn");
  const tabNfc = document.getElementById("tabNfc");
  const tabQr = document.getElementById("tabQr");
  const panelNfc = document.getElementById("panelNfc");
  const panelQr = document.getElementById("panelQr");
  const copyNfcBtn = document.getElementById("copyNfcBtn");
  const copyQrBtn = document.getElementById("copyQrBtn");
  let lastTrigger = null;

  function openShareModal(trigger, tab) {
    lastTrigger = trigger || document.activeElement;
    selectShareTab(tab || "nfc");
    shareModal.hidden = false;
    window.requestAnimationFrame(() => {
      shareModal.classList.add("is-open");
      shareCloseBtn.focus();
    });
  }

  function closeShareModal() {
    shareModal.classList.remove("is-open");
    window.setTimeout(() => {
      if (!shareModal.classList.contains("is-open")) {
        shareModal.hidden = true;
      }
    }, 200);
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  function selectShareTab(which) {
    const isNfc = which === "nfc";
    tabNfc.setAttribute("aria-selected", isNfc ? "true" : "false");
    tabQr.setAttribute("aria-selected", isNfc ? "false" : "true");
    panelNfc.hidden = !isNfc;
    panelQr.hidden = isNfc;
  }

  ["shareModalBtn", "openShareFromRailBtn", "shareStripOpenBtn"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("click", () => {
        openShareModal(el, id === "shareStripOpenBtn" ? "qr" : "nfc");
      });
    }
  });

  shareCloseBtn.addEventListener("click", closeShareModal);
  shareModal.addEventListener("click", (e) => {
    if (e.target === shareModal) closeShareModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (shareModal.classList.contains("is-open")) closeShareModal();
      if (mobileMenu && mobileMenu.classList.contains("is-open")) closeMobileMenu();
    }
  });

  tabNfc.addEventListener("click", () => selectShareTab("nfc"));
  tabQr.addEventListener("click", () => selectShareTab("qr"));

  function copyUrl(url, btn, defaultLabel) {
    const done = () => {
      btn.textContent = "Copied";
      window.setTimeout(() => { btn.textContent = defaultLabel; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(done);
    } else {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (err) {}
      document.body.removeChild(ta);
      done();
    }
  }

  copyNfcBtn.addEventListener("click", () => {
    copyUrl(`${JOHN_CARD.cardUrl}?src=nfc`, copyNfcBtn, "Copy NFC URL");
  });
  copyQrBtn.addEventListener("click", () => {
    copyUrl(`${JOHN_CARD.cardUrl}?src=qr`, copyQrBtn, "Copy QR URL");
  });
})();
