(function () {
  const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // =========================================================
  // 1. Flash / Toast Notifications
  // =========================================================
  const ensureFlashWrap = () => {
    let wrap = document.querySelector(".flash-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "flash-wrap";
      wrap.setAttribute("role", "status");
      wrap.setAttribute("aria-live", "polite");
      const main = document.querySelector(".app-main, .public-main") || document.body;
      const topbar = main.querySelector(".topbar");
      if (topbar) {
        topbar.insertAdjacentElement("afterend", wrap);
      } else {
        main.prepend(wrap);
      }
    }
    return wrap;
  };

  const bindFlash = (flash) => {
    if (flash.dataset.bound === "1") return;
    flash.dataset.bound = "1";
    const dismiss = () => {
      flash.classList.add("is-closing");
      setTimeout(() => flash.remove(), 240);
    };
    const closeBtn = flash.querySelector(".flash-close");
    if (closeBtn) closeBtn.addEventListener("click", dismiss);
    setTimeout(dismiss, 5200);
  };

  document.querySelectorAll(".flash").forEach(bindFlash);

  const showToast = (message, category = "warning") => {
    const wrap = ensureFlashWrap();
    const flash = document.createElement("div");
    flash.className = `flash ${category}`;
    const span = document.createElement("span");
    span.textContent = message;
    const btn = document.createElement("button");
    btn.className = "flash-close";
    btn.type = "button";
    btn.setAttribute("aria-label", "Dismiss notification");
    btn.innerHTML = "&times;";
    flash.append(span, btn);
    wrap.appendChild(flash);
    bindFlash(flash);
  };

  // =========================================================
  // 2. Sidebar Collapse (Desktop) & Mobile Drawer
  // =========================================================
  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebarBackdrop");
  const collapseBtn = document.getElementById("sidebarCollapseBtn");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileCloseBtn = document.getElementById("sidebarMobileClose");

  if (collapseBtn) {
    collapseBtn.addEventListener("click", () => {
      document.body.classList.toggle("sidebar-collapsed");
      const collapsed = document.body.classList.contains("sidebar-collapsed");
      localStorage.setItem("skillradar.sidebarCollapsed", collapsed ? "1" : "0");
      collapseBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
      hideTooltip();
      setTimeout(() => window.dispatchEvent(new Event("resize")), 260);
    });
  }

  const closeMobileSidebar = () => {
    if (!sidebar) return;
    sidebar.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");
    if (mobileMenuBtn) mobileMenuBtn.setAttribute("aria-expanded", "false");
  };

  const openMobileSidebar = () => {
    if (!sidebar) return;
    sidebar.classList.add("open");
    if (backdrop) backdrop.classList.add("open");
    if (mobileMenuBtn) mobileMenuBtn.setAttribute("aria-expanded", "true");
  };

  if (mobileMenuBtn) mobileMenuBtn.addEventListener("click", openMobileSidebar);
  if (mobileCloseBtn) mobileCloseBtn.addEventListener("click", closeMobileSidebar);
  if (backdrop) backdrop.addEventListener("click", closeMobileSidebar);

  // =========================================================
  // 3. Floating Tooltip Portal (Collapsed Sidebar + [data-tooltip])
  // =========================================================
  let tooltipEl = null;
  const getTooltip = () => {
    if (!tooltipEl) {
      tooltipEl = document.createElement("div");
      tooltipEl.className = "sr-tooltip";
      tooltipEl.setAttribute("role", "tooltip");
      document.body.appendChild(tooltipEl);
    }
    return tooltipEl;
  };

  const hideTooltip = () => {
    if (tooltipEl) tooltipEl.classList.remove("is-visible");
  };

  const showTooltip = (target, text, placement = "top") => {
    if (!text) return;
    const tip = getTooltip();
    tip.textContent = text;
    tip.classList.add("is-visible");
    const rect = target.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    let top = 0;
    let left = 0;

    if (placement === "right") {
      top = rect.top + (rect.height - tipRect.height) / 2;
      left = rect.right + 10;
    } else {
      top = rect.top - tipRect.height - 8;
      left = rect.left + (rect.width - tipRect.width) / 2;
      if (top < 8) top = rect.bottom + 8;
    }

    left = Math.max(8, Math.min(window.innerWidth - tipRect.width - 8, left));
    top = Math.max(8, Math.min(window.innerHeight - tipRect.height - 8, top));
    tip.style.top = `${Math.round(top)}px`;
    tip.style.left = `${Math.round(left)}px`;
  };

  // Collapsed sidebar tooltips (preserve accessibility while avoiding native double-tooltip)
  document.querySelectorAll(".sidebar .nav-link, .sidebar .sidebar-user").forEach((link) => {
    const label = link.getAttribute("title") || link.querySelector(".nav-label, .user-name")?.textContent?.trim();
    if (!label) return;
    link.dataset.sidebarTooltip = label;
    link.removeAttribute("title");

    const onEnter = () => {
      if (window.innerWidth > 780 && document.body.classList.contains("sidebar-collapsed")) {
        showTooltip(link, link.dataset.sidebarTooltip, "right");
      }
    };
    link.addEventListener("mouseenter", onEnter);
    link.addEventListener("focus", onEnter);
    link.addEventListener("mouseleave", hideTooltip);
    link.addEventListener("blur", hideTooltip);
  });

  // General [data-tooltip] support across icon buttons, badges, chips
  document.querySelectorAll("[data-tooltip]").forEach((el) => {
    const placement = el.getAttribute("data-tooltip-pos") || "top";
    const onEnter = () => showTooltip(el, el.getAttribute("data-tooltip"), placement);
    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("focus", onEnter);
    el.addEventListener("mouseleave", hideTooltip);
    el.addEventListener("blur", hideTooltip);
  });

  // =========================================================
  // 4. Dropdown Menus (.sr-dropdown)
  // =========================================================
  const closeAllDropdowns = (except = null) => {
    document.querySelectorAll(".sr-dropdown.is-open").forEach((dd) => {
      if (dd !== except) {
        dd.classList.remove("is-open");
        const trigger = dd.querySelector("[data-dropdown-trigger]");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
      }
    });
  };

  document.querySelectorAll("[data-dropdown-trigger]").forEach((trigger) => {
    const dropdown = trigger.closest(".sr-dropdown");
    if (!dropdown) return;
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !dropdown.classList.contains("is-open");
      closeAllDropdowns(dropdown);
      dropdown.classList.toggle("is-open", willOpen);
      trigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".sr-dropdown")) {
      closeAllDropdowns();
    }
  });

  // =========================================================
  // 5. Accessible Animated Confirmation Modal
  // =========================================================
  let confirmCallback = null;
  const getConfirmModal = () => {
    let modal = document.getElementById("srConfirmModal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "srConfirmModal";
    modal.className = "modal-backdrop";
    modal.hidden = true;
    modal.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="srConfirmTitle">
        <h3 id="srConfirmTitle">Confirm action</h3>
        <p id="srConfirmMessage"></p>
        <div class="modal-actions">
          <button type="button" class="button ghost" data-modal-cancel>Cancel</button>
          <button type="button" class="button primary" data-modal-ok>Confirm</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeModal = () => {
      modal.classList.remove("is-open");
      confirmCallback = null;
      setTimeout(() => {
        if (!modal.classList.contains("is-open")) modal.hidden = true;
      }, 200);
    };

    modal.querySelector("[data-modal-cancel]").addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    modal.querySelector("[data-modal-ok]").addEventListener("click", () => {
      const cb = confirmCallback;
      closeModal();
      if (cb) cb();
    });
    modal._closeModal = closeModal;
    return modal;
  };

  const openConfirmModal = (title, message, okLabel, onConfirm) => {
    const modal = getConfirmModal();
    modal.querySelector("#srConfirmTitle").textContent = title || "Confirm action";
    modal.querySelector("#srConfirmMessage").textContent = message;
    modal.querySelector("[data-modal-ok]").textContent = okLabel || "Confirm";
    confirmCallback = onConfirm;
    modal.hidden = false;
    requestAnimationFrame(() => {
      modal.classList.add("is-open");
      modal.querySelector("[data-modal-ok]").focus();
    });
  };

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMobileSidebar();
      closeAllDropdowns();
      hideTooltip();
      const modal = document.getElementById("srConfirmModal");
      if (modal && !modal.hidden && modal._closeModal) modal._closeModal();
    }
  });

  // =========================================================
  // 6. Animated Counters, Progress Bars & Circular Rings
  // =========================================================
  const animateNumberEl = (el) => {
    if (el.dataset.counted === "1") return;
    const raw = el.textContent.trim();
    const match = raw.match(/^(-?\d+(?:\.\d+)?)(.*)$/);
    if (!match) return;
    const target = parseFloat(match[1]);
    const suffix = match[2] || "";
    if (!Number.isFinite(target) || target === 0) {
      el.dataset.counted = "1";
      return;
    }

    el.dataset.counted = "1";
    if (prefersReducedMotion) return;

    const decimals = match[1].includes(".") ? match[1].split(".")[1].length : 0;
    const duration = 700;
    const start = performance.now();

    const step = (now) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = target * eased;
      el.textContent = (decimals ? current.toFixed(decimals) : Math.round(current)) + suffix;
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = raw;
      }
    };
    requestAnimationFrame(step);
  };

  const animateProgressBar = (bar) => {
    const progress = Number(bar.dataset.progress);
    if (!Number.isFinite(progress)) return;
    const clamped = Math.min(100, Math.max(0, progress));
    if (prefersReducedMotion) {
      bar.style.width = `${clamped}%`;
      return;
    }
    bar.style.width = "0%";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        bar.style.width = `${clamped}%`;
      });
    });
  };

  const animateRing = (circle) => {
    const pct = Number(circle.dataset.ringPct);
    const radius = Number(circle.getAttribute("r") || 58);
    if (!Number.isFinite(pct) || !Number.isFinite(radius)) return;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.min(100, Math.max(0, pct));
    const targetOffset = circumference * (1 - clamped / 100);
    circle.style.strokeDasharray = `${circumference}`;
    if (prefersReducedMotion) {
      circle.style.strokeDashoffset = `${targetOffset}`;
      return;
    }
    circle.style.strokeDashoffset = `${circumference}`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        circle.style.strokeDashoffset = `${targetOffset}`;
      });
    });
  };

  // =========================================================
  // 7. IntersectionObserver Scroll Reveals & Motion Triggers
  // =========================================================
  const revealTargets = document.querySelectorAll("[data-reveal]");
  const countTargets = document.querySelectorAll(".kpi-value, [data-count]");
  const barTargets = document.querySelectorAll(".progress-track [data-progress]");
  const ringTargets = document.querySelectorAll("[data-ring-pct]");

  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const revealObs = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    revealTargets.forEach((el) => revealObs.observe(el));

    const metricObs = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el.matches(".kpi-value, [data-count]")) animateNumberEl(el);
          if (el.matches("[data-progress]")) animateProgressBar(el);
          if (el.matches("[data-ring-pct]")) animateRing(el);
          observer.unobserve(el);
        });
      },
      { threshold: 0.15 }
    );
    countTargets.forEach((el) => metricObs.observe(el));
    barTargets.forEach((el) => metricObs.observe(el));
    ringTargets.forEach((el) => metricObs.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-revealed"));
    countTargets.forEach(animateNumberEl);
    barTargets.forEach(animateProgressBar);
    ringTargets.forEach(animateRing);
  }

  // =========================================================
  // 8. Password Visibility Toggles & Live Validation Feedback
  // =========================================================
  const eyeSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const eyeOffSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    const useIcons = btn.dataset.iconToggle === "1";
    if (useIcons) btn.innerHTML = eyeSvg;
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-toggle-password");
      const input = document.getElementById(targetId);
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      if (useIcons) {
        btn.innerHTML = isHidden ? eyeOffSvg : eyeSvg;
      } else {
        btn.textContent = isHidden ? "Hide" : "Show";
      }
      btn.setAttribute("aria-pressed", isHidden ? "true" : "false");
    });
  });

  // Expandable detail toggles
  document.querySelectorAll("[data-expand-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panel = document.getElementById(btn.getAttribute("data-expand-target"));
      if (!panel) return;
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", expanded ? "false" : "true");
      panel.hidden = expanded;
      const showLabel = btn.getAttribute("data-label-show") || "Show details";
      const hideLabel = btn.getAttribute("data-label-hide") || "Hide details";
      btn.textContent = expanded ? showLabel : hideLabel;
    });
  });

  // Tab switchers ([data-tab-group])
  document.querySelectorAll("[data-tab-group]").forEach((group) => {
    const tabs = group.querySelectorAll("[data-tab-target]");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const targetId = tab.getAttribute("data-tab-target");
        tabs.forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");

        const containerSelector = group.getAttribute("data-tab-group");
        document.querySelectorAll(containerSelector).forEach((panel) => {
          panel.hidden = panel.id !== targetId;
        });
      });
    });
  });

  // Filter pills + search input for cards/rows
  document.querySelectorAll("[data-filter-group]").forEach((toolbar) => {
    const groupSelector = toolbar.getAttribute("data-filter-group");
    const items = () => Array.from(document.querySelectorAll(groupSelector));
    const emptyEl = document.querySelector(toolbar.getAttribute("data-filter-empty") || "");
    const searchInput = toolbar.querySelector("[data-filter-search]");
    let activeFilter = "all";

    const applyFilters = () => {
      const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      let visibleCount = 0;
      items().forEach((el) => {
        const status = (el.getAttribute("data-filter-value") || "").toLowerCase();
        const extra = (el.getAttribute("data-filter-extra") || "").toLowerCase();
        const text = (el.getAttribute("data-search-text") || el.textContent || "").toLowerCase();
        const matchFilter = activeFilter === "all" || status === activeFilter || extra.split(",").includes(activeFilter);
        const matchQuery = !query || text.includes(query);
        const show = matchFilter && matchQuery;
        el.hidden = !show;
        if (show) visibleCount += 1;
      });
      if (emptyEl) emptyEl.hidden = visibleCount > 0;
    };

    toolbar.querySelectorAll("[data-filter]").forEach((pill) => {
      pill.addEventListener("click", () => {
        toolbar.querySelectorAll("[data-filter]").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        activeFilter = pill.getAttribute("data-filter").toLowerCase();
        applyFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", applyFilters);
    }
  });

  // Form loading state, inline validation & optional confirmation modal
  const setButtonLoading = (btn) => {
    if (!btn) return;
    const loadingText = btn.getAttribute("data-loading-text") || btn.textContent.trim();
    btn.classList.add("is-loading");
    btn.disabled = true;
    btn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${loadingText}</span>`;
  };

  document.querySelectorAll("form[data-enhance-form]").forEach((form) => {
    // Live blur/input validation classes
    form.querySelectorAll("input[required], select[required]").forEach((field) => {
      if (field.type === "radio" || field.type === "hidden") return;
      const syncState = () => {
        if (!field.value.trim()) {
          field.classList.remove("input-valid", "input-invalid");
          return;
        }
        field.classList.toggle("input-valid", field.checkValidity());
        field.classList.toggle("input-invalid", !field.checkValidity());
      };
      field.addEventListener("blur", syncState);
      field.addEventListener("input", () => {
        if (field.classList.contains("input-invalid") || field.checkValidity()) {
          syncState();
        }
      });
    });

    form.addEventListener("submit", (event) => {
      if (form.dataset.confirmed === "1") return;
      if (!form.checkValidity()) {
        event.preventDefault();
        form.querySelectorAll("input, select").forEach((field) => {
          if (field.type !== "radio" && field.type !== "hidden") {
            field.classList.toggle("input-invalid", !field.checkValidity());
          }
        });
        form.reportValidity();
        showToast("Please complete all required fields accurately.", "danger");
        return;
      }

      const confirmMsg = form.getAttribute("data-confirm");
      const shouldConfirm = confirmMsg && form.getAttribute("data-confirm-active") !== "false";
      if (shouldConfirm) {
        event.preventDefault();
        openConfirmModal(
          form.getAttribute("data-confirm-title") || "Confirm action",
          confirmMsg,
          form.getAttribute("data-confirm-ok") || "Continue",
          () => {
            form.dataset.confirmed = "1";
            setButtonLoading(form.querySelector('button[type="submit"]'));
            form.submit();
          }
        );
        return;
      }

      setButtonLoading(form.querySelector('button[type="submit"]'));
    });
  });

  // =========================================================
  // 9. Shared Chart.js Styling, Skeletons & Smooth Rendering
  // =========================================================
  const hideChartSkeleton = (canvasEl) => {
    const wrap = canvasEl?.closest(".chart-wrap");
    if (!wrap) return;
    wrap.classList.remove("is-loading");
    const skel = wrap.querySelector(".chart-skeleton");
    if (skel) skel.classList.add("is-hidden");
  };

  const baseTooltip = {
    backgroundColor: "#0f172a",
    titleColor: "#f8fafc",
    bodyColor: "#e2e8f0",
    padding: 11,
    cornerRadius: 9,
    displayColors: true,
    boxPadding: 5,
    borderColor: "rgba(148, 163, 184, 0.2)",
    borderWidth: 1
  };

  const baseLegend = {
    position: "bottom",
    labels: {
      usePointStyle: true,
      pointStyle: "circle",
      padding: 16,
      color: "#475569",
      font: { family: "Inter, sans-serif", size: 12, weight: "600" }
    }
  };

  const chartAnim = prefersReducedMotion
    ? false
    : { duration: 750, easing: "easeOutQuart" };

  window.SkillRadar = {
    toast: showToast,
    confirm: openConfirmModal,
    setButtonLoading,
    animateNumberEl,

    radarChart(canvasId, labels, current, target) {
      const el = document.getElementById(canvasId);
      if (!window.Chart || !el || !labels || !labels.length) return null;
      const chart = new Chart(el, {
        type: "radar",
        data: {
          labels,
          datasets: [
            {
              label: "Current Level",
              data: current,
              borderColor: "#4f46e5",
              backgroundColor: "rgba(79, 70, 229, 0.16)",
              pointBackgroundColor: "#4f46e5",
              pointBorderColor: "#ffffff",
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6,
              borderWidth: 2.2
            },
            {
              label: "Career Target",
              data: target,
              borderColor: "#0891b2",
              backgroundColor: "rgba(8, 145, 178, 0.08)",
              pointBackgroundColor: "#0891b2",
              pointBorderColor: "#ffffff",
              pointBorderWidth: 2,
              pointRadius: 3.5,
              pointHoverRadius: 5.5,
              borderDash: [5, 4],
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: chartAnim,
          plugins: {
            legend: baseLegend,
            tooltip: {
              ...baseTooltip,
              callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}/5` }
            }
          },
          scales: {
            r: {
              beginAtZero: true,
              min: 0,
              max: 5,
              ticks: { stepSize: 1, backdropColor: "transparent", color: "#64748b", font: { size: 11 } },
              grid: { color: "#e2e8f0" },
              angleLines: { color: "#e2e8f0" },
              pointLabels: { color: "#0f172a", font: { family: "Inter, sans-serif", size: 12, weight: "600" } }
            }
          }
        }
      });
      hideChartSkeleton(el);
      return chart;
    },

    barChart(canvasId, labels, current, target) {
      const el = document.getElementById(canvasId);
      if (!window.Chart || !el || !labels || !labels.length) return null;
      const chart = new Chart(el, {
        type: "bar",
        data: {
          labels,
          datasets: [
            { label: "Current Level", data: current, backgroundColor: "#4f46e5", hoverBackgroundColor: "#4338ca", borderRadius: 6, barPercentage: 0.72 },
            { label: "Target Level", data: target, backgroundColor: "#0891b2", hoverBackgroundColor: "#0e7490", borderRadius: 6, barPercentage: 0.72 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: chartAnim,
          plugins: {
            legend: baseLegend,
            tooltip: {
              ...baseTooltip,
              callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}/5` }
            }
          },
          scales: {
            y: { beginAtZero: true, max: 5, ticks: { stepSize: 1, color: "#64748b" }, grid: { color: "#f1f5f9" } },
            x: { ticks: { color: "#475569" }, grid: { display: false } }
          }
        }
      });
      hideChartSkeleton(el);
      return chart;
    },

    doughnutChart(canvasId, labels, values) {
      const el = document.getElementById(canvasId);
      if (!window.Chart || !el || !values || !values.some((v) => v > 0)) return null;
      const colorMap = {
        "To Do": "#f59e0b",
        "In Progress": "#0891b2",
        "Completed": "#059669"
      };
      const palette = labels.map((lbl, idx) => colorMap[lbl] || ["#94a3b8", "#0891b2", "#059669", "#4f46e5", "#d97706"][idx % 5]);
      const chart = new Chart(el, {
        type: "doughnut",
        data: {
          labels,
          datasets: [{
            data: values,
            backgroundColor: palette,
            borderColor: "#ffffff",
            borderWidth: 2.5,
            hoverOffset: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "68%",
          animation: chartAnim,
          plugins: {
            legend: baseLegend,
            tooltip: {
              ...baseTooltip,
              callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw} task${ctx.raw === 1 ? "" : "s"}` }
            }
          }
        }
      });
      hideChartSkeleton(el);
      return chart;
    },

    lineChart(canvasId, labels, values) {
      const el = document.getElementById(canvasId);
      if (!window.Chart || !el || !labels || !labels.length) return null;
      const ctx = el.getContext("2d");
      let fillGradient = "rgba(79, 70, 229, 0.12)";
      if (ctx) {
        fillGradient = ctx.createLinearGradient(0, 0, 0, 260);
        fillGradient.addColorStop(0, "rgba(79, 70, 229, 0.22)");
        fillGradient.addColorStop(1, "rgba(79, 70, 229, 0.01)");
      }
      const chart = new Chart(el, {
        type: "line",
        data: {
          labels,
          datasets: [{
            label: "Final Skill Level",
            data: values,
            borderColor: "#4f46e5",
            backgroundColor: fillGradient,
            pointBackgroundColor: "#4f46e5",
            pointBorderColor: "#ffffff",
            pointBorderWidth: 2,
            pointRadius: 4.5,
            pointHoverRadius: 6.5,
            fill: true,
            tension: 0.34,
            borderWidth: 2.4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: chartAnim,
          plugins: {
            legend: baseLegend,
            tooltip: {
              ...baseTooltip,
              callbacks: { label: (ctxItem) => `Final Level: ${ctxItem.raw}/5` }
            }
          },
          scales: {
            y: { beginAtZero: true, max: 5, ticks: { stepSize: 1, color: "#64748b" }, grid: { color: "#f1f5f9" } },
            x: { ticks: { color: "#475569", maxRotation: 30 }, grid: { display: false } }
          }
        }
      });
      hideChartSkeleton(el);
      return chart;
    }
  };

  // =========================================================
  // 10. Subtle Mouse-Responsive Parallax (Desktop Fine-Pointer Only)
  // =========================================================
  const parallaxItems = Array.from(document.querySelectorAll("[data-parallax]"));
  const supportsFinePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;

  if (parallaxItems.length && supportsFinePointer && !prefersReducedMotion) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = null;

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      if (window.innerWidth > 780) {
        const tabletScale = window.innerWidth <= 1100 ? 0.55 : 1;
        parallaxItems.forEach((el) => {
          const depth = Number(el.getAttribute("data-parallax") || 12) * tabletScale;
          el.style.setProperty("--px", `${(currentX * depth).toFixed(2)}px`);
          el.style.setProperty("--py", `${(currentY * depth).toFixed(2)}px`);
        });
      }

      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    window.addEventListener("mousemove", (e) => {
      if (window.innerWidth <= 780) return;
      targetX = (e.clientX / window.innerWidth) - 0.5;
      targetY = (e.clientY / window.innerHeight) - 0.5;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }, { passive: true });

    window.addEventListener("mouseleave", () => {
      targetX = 0;
      targetY = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    }, { passive: true });
  }
})();
