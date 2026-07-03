/* ============================================================
   NIXON REALTY — Site público
   ============================================================ */

(function () {
  const D = window.NIXON;
  if (!D) {
    // Sem dados, não esconde o conteúdo: revela tudo e sai
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in"));
    return;
  }
  // Edições feitas no portal (localStorage) refletem no site público
  if (window.PortalCore) {
    try {
      const pdb = PortalCore.db();
      if (pdb && pdb.imoveis && pdb.imoveis.length) D.properties = pdb.imoveis;
    } catch (e) { /* mantém os dados estáticos */ }
  }
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- i18n ---------- */
  let lang = localStorage.getItem("nixon:lang") || "pt";
  if (!D.i18n[lang]) lang = "pt";

  const t = (key) => (D.i18n[lang] && D.i18n[lang][key]) || D.i18n.pt[key] || key;

  function applyI18n() {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
    $$("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
    $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$(".lang-switch button").forEach((b) => b.classList.toggle("is-on", b.dataset.lang === lang));
    const heroWa = $("#heroWa");
    if (heroWa) heroWa.href = waUrl(
      lang === "en" ? "Hi! I came from the Nixon Realty website."
      : lang === "es" ? "¡Hola! Vengo del sitio de Nixon Realty."
      : "Oi! Vim pelo site da Nixon Realty.");
    const ctaWa = $("#ctaWa");
    if (ctaWa) ctaWa.href = waUrl(
      lang === "en" ? "Hi! I'd like a free valuation of my home."
      : lang === "es" ? "¡Hola! Quiero una valoración gratuita de mi casa."
      : "Oi! Quero uma avaliação gratuita da minha casa.");
  }

  function setLang(l) {
    lang = l;
    localStorage.setItem("nixon:lang", l);
    applyI18n();
    renderProps();
    renderTeam();
    bindReveals();
  }

  $$(".lang-switch button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

  /* ---------- Helpers ---------- */
  const money = (v, aluguel) => {
    const s = "$" + v.toLocaleString("en-US");
    return aluguel ? s + '<small>' + t("label.mes") + "</small>" : s;
  };
  const propTitle = (p) => (lang === "en" ? p.tituloEn : lang === "es" ? p.tituloEs : p.titulo);
  const propDesc = (p) => (lang === "en" ? p.descEn : lang === "es" ? p.descEs : p.descPt);
  const brokerOf = (p) => D.brokers.find((b) => b.id === p.corretor) || D.brokers[0];
  const brokerBio = (b) => (lang === "en" ? b.bioEn : lang === "es" ? b.bioEs : b.bioPt);
  const waUrl = (msg, num) =>
    "https://wa.me/" + (num || D.brand.whatsapp) + "?text=" + encodeURIComponent(msg);

  const ICONS = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 9V5m0 4h20v10M2 9v10m20-6H2m4-4h5a3 3 0 0 1 3 3"/></svg>',
    bath: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2Zm2 0V5a2 2 0 0 1 4 0M7 21l-1 1m11-1 1 1"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 16v2m14-2v2M3 12l2-6h14l2 6M3 12h18v4H3v-4Zm4 2h.01M17 14h.01"/></svg>',
    area: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h16v16H4V4Zm0 5h5V4m11 11h-5v5"/></svg>'
  };

  /* ---------- Header ---------- */
  const header = $(".site-header");
  let lastY = 0;
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 30);
    header.classList.toggle("is-hidden", y > 600 && y > lastY);
    lastY = y;
  }, { passive: true });

  const burger = $(".nav-burger");
  const nav = $(".main-nav");
  if (burger) {
    burger.addEventListener("click", () => {
      burger.classList.toggle("is-open");
      nav.classList.toggle("is-open");
    });
    $$(".main-nav a").forEach((a) =>
      a.addEventListener("click", () => {
        burger.classList.remove("is-open");
        nav.classList.remove("is-open");
      })
    );
  }

  /* ---------- Reveal on scroll ---------- */
  let revealObs;
  function bindReveals() {
    if (revealObs) revealObs.disconnect();
    revealObs = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); revealObs.unobserve(e.target); }
      }),
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    $$(".reveal:not(.is-in)").forEach((el) => revealObs.observe(el));
  }

  /* ---------- Contadores ---------- */
  const counterObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      counterObs.unobserve(el);
      const target = parseInt(el.dataset.count, 10);
      const dur = 1400;
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(target * eased).toLocaleString("en-US");
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.5 });
  $$("[data-count]").forEach((el) => counterObs.observe(el));

  /* ---------- Imóveis ---------- */
  const grid = $("#propGrid");
  let filters = { fin: "all", cidade: "", tipo: "all", preco: 0 };

  function propCard(p, i) {
    const b = brokerOf(p);
    const aluguel = p.finalidade === "aluguel";
    const badges = [];
    if (p.status === "reservado") badges.push('<span class="badge badge--pine">' + t("badge.reservado") + "</span>");
    if (aluguel) badges.push('<span class="badge">' + t("badge.aluguel") + "</span>");
    if (p.destaque && p.status !== "reservado") badges.push('<span class="badge badge--bronze">' + t("badge.destaque") + "</span>");
    return `
      <article class="prop-card reveal" style="--d:${(i % 3) * 0.08}s" data-open="${p.id}" tabindex="0" role="button" aria-label="${propTitle(p)}">
        <div class="prop-media">
          <img src="${p.fotos[0]}" alt="${propTitle(p)}" loading="lazy">
          <div class="prop-badges">${badges.join("")}</div>
          <span class="prop-view">${t("prop.ver")}</span>
        </div>
        <div class="prop-body">
          <div class="prop-price">${money(p.preco, aluguel)}</div>
          <h3 class="prop-title">${propTitle(p)}</h3>
          <p class="prop-loc">${ICONS.pin} ${p.bairro} · ${p.cidade}, ${p.estado}</p>
          <div class="prop-specs">
            <span>${ICONS.bed} ${p.quartos}</span>
            <span>${ICONS.bath} ${p.banheiros}</span>
            <span>${ICONS.car} ${p.vagas}</span>
            <span>${ICONS.area} ${p.area.toLocaleString("en-US")} sqft</span>
          </div>
        </div>
      </article>`;
  }

  function renderProps() {
    if (!grid) return;
    let list = D.properties.slice().filter((p) => p.status !== "vendido");
    if (filters.fin !== "all") list = list.filter((p) => p.finalidade === filters.fin);
    if (filters.tipo !== "all") list = list.filter((p) => p.tipo === filters.tipo);
    if (filters.preco > 0) list = list.filter((p) => p.preco <= filters.preco);
    if (filters.cidade) {
      const q = filters.cidade.toLowerCase();
      list = list.filter((p) =>
        (p.cidade + " " + p.bairro + " " + p.ref).toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0));
    $("#propCount").textContent = list.length + " " + (list.length === 1 ? t("props.resultado") : t("props.resultados"));
    grid.innerHTML = list.length
      ? list.map(propCard).join("")
      : '<p style="grid-column:1/-1;color:var(--ink-soft);font-size:16px;padding:30px 0;">' + t("props.none") + "</p>";
    $$("[data-open]", grid).forEach((card) => {
      card.addEventListener("click", () => openModal(card.dataset.open));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(card.dataset.open); }
      });
    });
    bindReveals();
  }

  /* Filtros por chip */
  $$(".filter-bar .chip").forEach((c) =>
    c.addEventListener("click", () => {
      $$(".filter-bar .chip").forEach((x) => x.classList.remove("is-on"));
      c.classList.add("is-on");
      filters.fin = c.dataset.fin;
      renderProps();
    })
  );

  /* Busca do hero */
  const searchForm = $("#searchForm");
  if (searchForm) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      filters.cidade = $("#sCidade").value.trim();
      filters.tipo = $("#sTipo").value;
      filters.fin = $("#sFin").value;
      filters.preco = parseInt($("#sPreco").value, 10) || 0;
      $$(".filter-bar .chip").forEach((x) =>
        x.classList.toggle("is-on", x.dataset.fin === filters.fin)
      );
      renderProps();
      $("#imoveis").scrollIntoView({ behavior: "smooth" });
    });
  }

  /* ---------- Modal ---------- */
  const modal = $("#propModal");
  let lastFocus = null;
  function openModal(id) {
    const p = D.properties.find((x) => x.id === id);
    if (!p) return;
    lastFocus = document.activeElement;
    const b = brokerOf(p);
    const aluguel = p.finalidade === "aluguel";
    const waMsg =
      (lang === "en"
        ? `Hi! I'd like to know more about "${p.tituloEn}" (${p.ref}) in ${p.cidade}.`
        : lang === "es"
        ? `¡Hola! Quiero saber más sobre "${p.tituloEs}" (${p.ref}) en ${p.cidade}.`
        : `Oi! Quero saber mais sobre "${p.titulo}" (${p.ref}) em ${p.cidade}.`);
    $("#modalContent").innerHTML = `
      <button class="modal-close" aria-label="Fechar">✕</button>
      <div class="pd-gallery">
        ${p.fotos.map((f) => `<div class="g-item"><img src="${f}" alt="${propTitle(p)}" loading="lazy"></div>`).join("")}
      </div>
      <div class="pd-body">
        <div class="pd-top">
          <div>
            <h3 class="pd-title">${propTitle(p)}</h3>
            <p class="pd-loc">${p.bairro} · ${p.cidade}, ${p.estado}</p>
          </div>
          <div>
            <div class="pd-price">${money(p.preco, aluguel)}</div>
            <div class="pd-ref">Ref. ${p.ref}</div>
          </div>
        </div>
        <div class="pd-specs">
          <div class="pd-spec"><b>${p.quartos}</b><span>${t("modal.beds")}</span></div>
          <div class="pd-spec"><b>${p.banheiros}</b><span>${t("modal.baths")}</span></div>
          <div class="pd-spec"><b>${p.vagas}</b><span>${t("modal.parking")}</span></div>
          <div class="pd-spec"><b>${p.area.toLocaleString("en-US")}</b><span>${t("modal.area")} (sqft)</span></div>
          <div class="pd-spec"><b>${p.ano}</b><span>${t("modal.ano")}</span></div>
        </div>
        <div class="pd-cols">
          <div class="pd-desc">
            <h4>${t("modal.desc")}</h4>
            <p>${propDesc(p)}</p>
            <div class="pd-amenities">${p.amenities.map((a) => `<span>${a}</span>`).join("")}</div>
          </div>
          <div class="pd-side">
            <h4>${t("modal.agent")}</h4>
            <div class="pd-agent">
              <div class="ag-row">
                <img src="${b.foto}" alt="${b.nome}">
                <div><b>${b.nome}</b><small>${b.cargo}</small></div>
              </div>
              <a class="btn btn--wa" target="_blank" rel="noopener" href="${waUrl(waMsg, b.whatsapp)}">${t("modal.wa")}</a>
              <a class="btn" href="#contato" data-close-modal>${t("modal.visita")}</a>
            </div>
          </div>
        </div>
      </div>`;
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
    $(".modal-close", modal).addEventListener("click", closeModal);
    $$("[data-close-modal]", modal).forEach((a) => a.addEventListener("click", closeModal));
    $("#modalContent").scrollTop = 0;
    $(".modal-close", modal).focus();
  }
  function closeModal() {
    modal.classList.remove("is-open");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); lastFocus = null; }
  }
  if (modal) {
    $(".modal-veil", modal).addEventListener("click", closeModal);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      closeModal();
      const wb = $("#waBox"), wf = $("#waFab");
      if (wb) wb.classList.remove("is-open");
      if (wf) wf.classList.remove("is-open");
    });
  }

  /* ---------- Time ---------- */
  function renderTeam() {
    const wrap = $("#teamGrid");
    if (!wrap) return;
    wrap.innerHTML = D.brokers.map((b, i) => {
      const waMsg =
        lang === "en" ? `Hi ${b.nome.split(" ")[0]}! I found you on the Nixon Realty site.`
        : lang === "es" ? `¡Hola ${b.nome.split(" ")[0]}! Te encontré en el sitio de Nixon Realty.`
        : `Oi ${b.nome.split(" ")[0]}! Te encontrei no site da Nixon Realty.`;
      return `
      <article class="team-card reveal" style="--d:${(i % 3) * 0.08}s">
        <div class="team-photo">
          <img src="${b.foto}" alt="${b.nome}" loading="lazy">
          <div class="team-langs">${b.idiomas.map((l) => `<span>${l}</span>`).join("")}</div>
        </div>
        <div class="team-info">
          <h3 class="team-name">${b.nome}</h3>
          <p class="team-role">${b.cargo}</p>
          <p class="team-bio">${brokerBio(b)}</p>
          <div class="team-actions">
            <a href="${waUrl(waMsg, b.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>
            <a href="mailto:${b.email}">E-mail</a>
          </div>
        </div>
      </article>`;
    }).join("");
  }

  /* ---------- Depoimentos ---------- */
  function renderQuotes() {
    const wrap = $("#quoteGrid");
    if (!wrap) return;
    wrap.innerHTML = D.testimonials.map((q, i) => `
      <figure class="quote-card reveal" style="--d:${i * 0.1}s">
        <span class="quote-mark">“</span>
        <blockquote class="quote-text">${q.texto}</blockquote>
        <figcaption class="quote-who">
          <div><b>${q.nome}</b><span>${q.contexto}</span></div>
          <span class="quote-stars">${"★".repeat(q.estrelas)}</span>
        </figcaption>
      </figure>`).join("");
  }

  /* ---------- Marquee ---------- */
  function renderMarquee() {
    const track = $("#marqueeTrack");
    if (!track) return;
    const items = D.brand.areas.map((c) => `<span class="marquee-item">${c}</span>`).join("");
    track.innerHTML = items + items;
  }

  /* ---------- WhatsApp box ---------- */
  const waFab = $("#waFab");
  const waBox = $("#waBox");
  if (waFab && waBox) {
    waFab.addEventListener("click", () => {
      const open = waBox.classList.toggle("is-open");
      waFab.classList.toggle("is-open", open);
    });
    document.addEventListener("click", (e) => {
      if (!waBox.contains(e.target) && !waFab.contains(e.target)) {
        waBox.classList.remove("is-open");
        waFab.classList.remove("is-open");
      }
    });
    $$(".wa-chip", waBox).forEach((chip) =>
      chip.addEventListener("click", () => {
        const fallback = lang === "en" ? "Hi!" : lang === "es" ? "¡Hola!" : "Oi!";
        window.open(waUrl(chip.dataset.msg ? t(chip.dataset.msg) + " — Nixon Realty" : fallback), "_blank");
      })
    );
    $("#waOpen").addEventListener("click", () => {
      const msg =
        lang === "en" ? "Hi! I came from the Nixon Realty website."
        : lang === "es" ? "¡Hola! Vengo del sitio de Nixon Realty."
        : "Oi! Vim pelo site da Nixon Realty.";
      window.open(waUrl(msg), "_blank");
    });
    const timeEl = $("#waTime");
    if (timeEl) {
      const now = new Date();
      timeEl.textContent = now.getHours().toString().padStart(2, "0") + ":" + now.getMinutes().toString().padStart(2, "0");
    }
  }

  /* ---------- Formulário ---------- */
  const form = $("#contactForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const nome = $("#fNome").value.trim();
      const tel = $("#fTel").value.trim();
      const email = $("#fEmail").value.trim();
      const ok = $("#formOk");
      if (!nome || (!tel && !email)) {
        ok.textContent = t("form.err");
        ok.classList.add("is-visible");
        ok.style.background = "#F7E8E4";
        ok.style.borderColor = "#E0B7AC";
        ok.style.color = "var(--danger)";
        return;
      }
      const interesse = $("#fInteresse").value;
      const msg = $("#fMsg").value.trim();
      const waMsg =
        lang === "en" ? `Hi! My name is ${nome}. I'm interested in: ${interesse}. ${msg ? "Message: " + msg : ""} (contact: ${tel || email})`
        : lang === "es" ? `¡Hola! Me llamo ${nome}. Interés: ${interesse}. ${msg ? "Mensaje: " + msg : ""} (contacto: ${tel || email})`
        : `Oi! Meu nome é ${nome}. Interesse: ${interesse}. ${msg ? "Mensagem: " + msg : ""} (contato: ${tel || email})`;
      window.open(waUrl(waMsg), "_blank");
      ok.textContent = t("form.ok");
      ok.style.background = "";
      ok.style.borderColor = "";
      ok.style.color = "";
      ok.classList.add("is-visible");
      form.reset();
    });
  }

  /* ---------- Scrollspy do menu ---------- */
  const spyTargets = ["imoveis", "porque", "time", "depoimentos", "contato"]
    .map((id) => document.getElementById(id)).filter(Boolean);
  if (spyTargets.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const id = e.target.id;
        $$(".main-nav .nav-item").forEach((a) =>
          a.classList.toggle("is-active", a.getAttribute("href") === "#" + id)
        );
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    spyTargets.forEach((s) => spy.observe(s));
  }

  /* ---------- Ano no footer ---------- */
  const yEl = $("#year");
  if (yEl) yEl.textContent = new Date().getFullYear();

  /* ---------- Boot ---------- */
  applyI18n();
  renderProps();
  renderTeam();
  renderQuotes();
  renderMarquee();
  bindReveals();
})();
