/* ============================================================
   NIXON REALTY — Portal da Gestora
   Requer js/data.js e js/portal-core.js carregados antes.
   ============================================================ */

(function () {
  const sess = PortalCore.guard("gestor");
  if (!sess) return;

  const P = PortalCore;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  let db = P.db();

  /* ---------- Constantes ---------- */
  const ORIGENS = ["Instagram", "WhatsApp", "Zillow", "Site", "Indicação", "Facebook"];
  const STATUS_VISITA = ["pendente", "confirmada", "realizada", "cancelada"];
  const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const VIS_TAG = {
    pendente: "tag--novo",
    confirmada: "tag--disponivel",
    realizada: "tag--vendido",
    cancelada: "tag--perdido"
  };

  /* ---------- Helpers ---------- */
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

  const broker = (id) => db.corretores.find((b) => b.id === id) || null;
  const brokerName = (id) => { const b = broker(id); return b ? b.nome : "—"; };
  const firstName = (id) => brokerName(id).split(" ")[0];
  const prop = (ref) => db.imoveis.find((p) => p.ref === ref) || null;
  const etapaLabel = (id) => { const e = P.ETAPAS.find((x) => x.id === id); return e ? e.label : id; };
  const statusImovelLabel = (id) => { const s = P.STATUS_IMOVEL.find((x) => x.id === id); return s ? s.label : id; };
  const hasInteresse = (l) => l.interesse && l.interesse !== "—";

  let toastTimer;
  function showToast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-on"), 2200);
  }

  function persist(msg) {
    P.save(db);
    renderAll();
    showToast(msg || "Alterações salvas");
  }

  /* ---------- Navegação entre views ---------- */
  function setView(view) {
    $$(".p-nav a[data-view]").forEach((a) => a.classList.toggle("is-active", a.dataset.view === view));
    $$("[data-view-panel]").forEach((s) => s.classList.toggle("is-visible", s.dataset.viewPanel === view));
  }

  $$(".p-nav a[data-view]").forEach((a) =>
    a.addEventListener("click", (e) => { e.preventDefault(); setView(a.dataset.view); })
  );

  function openForm(panelId, focusSel) {
    const panel = $("#" + panelId);
    panel.hidden = false;
    const field = focusSel ? $(focusSel) : null;
    if (field) field.focus();
  }

  $$("[data-close]").forEach((btn) =>
    btn.addEventListener("click", () => { $("#" + btn.dataset.close).hidden = true; })
  );

  /* ---------- Visão geral ---------- */
  function renderKpis() {
    const ativos = db.imoveis.filter((p) => p.status === "disponivel").length;
    const funil = db.leads.filter((l) => l.etapa !== "fechado" && l.etapa !== "perdido").length;
    const marcadas = db.visitas.filter((v) => v.status !== "realizada").length;
    const volume = db.imoveis
      .filter((p) => p.finalidade === "venda" && p.status !== "vendido")
      .reduce((sum, p) => sum + Number(p.preco || 0), 0);

    $("#kpiGrid").innerHTML = `
      <div class="kpi">
        <small>Imóveis ativos</small>
        <div class="kpi-num">${ativos}</div>
        <div class="kpi-delta">no site agora</div>
      </div>
      <div class="kpi">
        <small>Leads no funil</small>
        <div class="kpi-num">${funil}</div>
        <div class="kpi-delta">no funil hoje</div>
      </div>
      <div class="kpi">
        <small>Visitas marcadas</small>
        <div class="kpi-num">${marcadas}</div>
        <div class="kpi-delta">próximos 7 dias</div>
      </div>
      <div class="kpi">
        <small>Volume em carteira</small>
        <div class="kpi-num">$${(volume / 1e6).toFixed(1)}M</div>
        <div class="kpi-delta">soma dos imóveis à venda</div>
      </div>`;
  }

  function renderBars() {
    const wrap = $("#barsVendas");
    if (!db.vendasMes.length) {
      wrap.innerHTML = '<p class="empty-note">Nada por aqui ainda.</p>';
      return;
    }
    const max = Math.max(...db.vendasMes.map((v) => v.valor), 1);
    const noAnim = wrap.dataset.animated === "1" ? ";animation:none" : "";
    wrap.innerHTML = db.vendasMes.map((v) => `
      <div class="bar-col">
        <div class="bar" style="height:${Math.max(Math.round((v.valor / max) * 100), 4)}%${noAnim}">
          <span class="tip">${P.fmtMoney(v.valor)}</span>
        </div>
        <small>${esc(v.mes)}</small>
      </div>`).join("");
    wrap.dataset.animated = "1";
  }

  function visitasOrdenadas() {
    return db.visitas.slice().sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  }

  function agendaItem(v, tailHtml) {
    const p = prop(v.imovel);
    const parts = v.data.split("-");
    const dia = String(Number(parts[2])).padStart(2, "0");
    const mes = MESES[Number(parts[1]) - 1] || "—";
    return `
      <div class="agenda-item">
        <div class="agenda-date"><b>${dia}</b><small>${mes}</small></div>
        <div class="agenda-info">
          <b>${esc(v.lead)}</b>
          <small>${p ? esc(p.titulo) : esc(v.imovel)} · ${esc(brokerName(v.corretor))} · ${esc(v.hora)}</small>
        </div>
        ${tailHtml}
      </div>`;
  }

  function renderAgendaDash() {
    const wrap = $("#agendaDash");
    const lista = visitasOrdenadas().slice(0, 5);
    if (!lista.length) {
      wrap.innerHTML = '<p class="empty-note">Nada por aqui ainda.</p>';
      return;
    }
    wrap.innerHTML = lista.map((v) =>
      agendaItem(v, `<span class="tag ${VIS_TAG[v.status] || ""}">${esc(cap(v.status))}</span>`)
    ).join("");
  }

  function renderLeadsRecentes() {
    const tbody = $("#tbodyLeadsRecentes");
    const recentes = db.leads.slice()
      .sort((a, b) => String(b.criado).localeCompare(String(a.criado)))
      .slice(0, 6);

    if (!recentes.length) {
      tbody.innerHTML = '<tr><td colspan="6"><p class="empty-note">Nada por aqui ainda.</p></td></tr>';
      return;
    }

    tbody.innerHTML = recentes.map((l) => {
      const p = hasInteresse(l) ? prop(l.interesse) : null;
      const contato = [l.telefone, l.email].filter(Boolean).join(" · ");
      return `
        <tr>
          <td><span class="t-main">${esc(l.nome)}</span><span class="t-sub">${esc(contato) || "—"}</span></td>
          <td>${p
            ? `<span class="t-main">${esc(l.interesse)}</span><span class="t-sub">${esc(p.titulo)}</span>`
            : '<span class="t-sub">—</span>'}</td>
          <td>${esc(brokerName(l.corretor))}</td>
          <td>${esc(l.origem)}</td>
          <td><span class="tag tag--${esc(l.etapa)}">${esc(etapaLabel(l.etapa))}</span></td>
          <td>
            <select class="p-select" data-lead-etapa="${esc(l.id)}">
              ${P.ETAPAS.map((e) => `<option value="${e.id}"${e.id === l.etapa ? " selected" : ""}>${e.label}</option>`).join("")}
            </select>
          </td>
        </tr>`;
    }).join("");
  }

  /* ---------- Leads (kanban) ---------- */
  function renderKanban() {
    const wrap = $("#kanban");
    wrap.innerHTML = P.ETAPAS.map((etapa, idx) => {
      const cards = db.leads.filter((l) => l.etapa === etapa.id);
      return `
        <div class="kb-col">
          <div class="kb-head"><span>${etapa.label}</span><span class="count">${cards.length}</span></div>
          <div class="kb-body">
            ${cards.length ? cards.map((l) => kbCard(l, idx)).join("") : '<p class="empty-note">Nada por aqui ainda.</p>'}
          </div>
        </div>`;
    }).join("");
  }

  function kbCard(l, idx) {
    const interesse = hasInteresse(l) ? l.interesse : "sem imóvel";
    return `
      <div class="kb-card">
        <b>${esc(l.nome)}</b>
        <span class="kb-meta">${esc(l.origem)} · ${esc(interesse)} · ${esc(firstName(l.corretor))}</span>
        ${l.nota ? `<div class="kb-note">${esc(l.nota)}</div>` : ""}
        <div class="kb-actions">
          ${idx > 0 ? `<button type="button" data-move="${esc(l.id)}" data-dir="-1" title="Voltar etapa">&larr;</button>` : ""}
          ${idx < P.ETAPAS.length - 1 ? `<button type="button" data-move="${esc(l.id)}" data-dir="1" title="Avançar etapa">&rarr;</button>` : ""}
        </div>
      </div>`;
  }

  /* ---------- Imóveis ---------- */
  function renderImoveis() {
    const tbody = $("#tbodyImoveis");
    $("#hintImoveis").textContent = db.imoveis.length +
      (db.imoveis.length === 1 ? " imóvel cadastrado" : " imóveis cadastrados");

    if (!db.imoveis.length) {
      tbody.innerHTML = '<tr><td colspan="7"><p class="empty-note">Nada por aqui ainda.</p></td></tr>';
      return;
    }

    tbody.innerHTML = db.imoveis.map((p) => `
      <tr>
        <td><img class="thumb" src="${esc((p.fotos && p.fotos[0]) || "")}" alt="" loading="lazy"></td>
        <td><span class="t-main">${esc(p.titulo)}</span><span class="t-sub">${esc(p.ref)} · ${esc(cap(p.tipo))}</span></td>
        <td>${esc(p.cidade)}</td>
        <td><span class="t-main">${P.fmtMoney(p.preco)}${p.finalidade === "aluguel" ? "/mês" : ""}</span></td>
        <td>${esc(brokerName(p.corretor))}</td>
        <td><input type="checkbox" class="dest-check" data-dest="${esc(p.id)}"${p.destaque ? " checked" : ""} title="Destacar no site"></td>
        <td>
          <div class="status-cell">
            <span class="tag tag--${esc(p.status)}">${esc(statusImovelLabel(p.status))}</span>
            <select class="p-select" data-status="${esc(p.id)}">
              ${P.STATUS_IMOVEL.map((s) => `<option value="${s.id}"${s.id === p.status ? " selected" : ""}>${s.label}</option>`).join("")}
            </select>
          </div>
        </td>
      </tr>`).join("");
  }

  function nextRef() {
    const maior = db.imoveis.reduce((max, p) => {
      const n = parseInt(String(p.ref).replace(/\D/g, ""), 10);
      return isNaN(n) ? max : Math.max(max, n);
    }, 100);
    return "NX-" + (maior + 1);
  }

  /* ---------- Visitas ---------- */
  function renderVisitas() {
    const wrap = $("#agendaVisitas");
    const lista = visitasOrdenadas();
    if (!lista.length) {
      wrap.innerHTML = '<p class="empty-note">Nada por aqui ainda.</p>';
      return;
    }
    wrap.innerHTML = lista.map((v) => agendaItem(v, `
      <select class="p-select" data-vis-status="${esc(v.id)}">
        ${STATUS_VISITA.map((s) => `<option value="${s}"${s === v.status ? " selected" : ""}>${cap(s)}</option>`).join("")}
      </select>`)).join("");
  }

  /* ---------- Time ---------- */
  function renderTime() {
    const wrap = $("#timeGrid");
    if (!db.corretores.length) {
      wrap.innerHTML = '<p class="empty-note">Nada por aqui ainda.</p>';
      return;
    }
    wrap.innerHTML = db.corretores.map((b) => {
      const nImoveis = db.imoveis.filter((p) => p.corretor === b.id).length;
      const nLeads = db.leads.filter((l) => l.corretor === b.id).length;
      return `
        <div class="p-panel">
          <div class="p-panel-body broker-card">
            <div class="bc-top">
              <img src="${esc(b.foto)}" alt="${esc(b.nome)}" loading="lazy">
              <div>
                <h3>${esc(b.nome)}</h3>
                <span class="bc-cargo">${esc(b.cargo)}</span>
                <span class="bc-lic">Licença ${esc(b.licenca)}</span>
              </div>
            </div>
            <div class="bc-tags">${(b.idiomas || []).map((i) => `<span class="tag">${esc(i)}</span>`).join("")}</div>
            <div class="bc-counts">${nImoveis} ${nImoveis === 1 ? "imóvel" : "imóveis"} na carteira · ${nLeads} ${nLeads === 1 ? "lead" : "leads"}</div>
            <a class="p-btn" href="https://wa.me/${esc(b.whatsapp)}" target="_blank" rel="noopener">Chamar no WhatsApp</a>
          </div>
        </div>`;
    }).join("");
  }

  /* ---------- Selects dos formulários ---------- */
  function fillSelect(sel, options) {
    const anterior = sel.value;
    sel.innerHTML = options.map((o) => `<option value="${esc(o.v)}">${esc(o.l)}</option>`).join("");
    if (options.some((o) => String(o.v) === anterior)) sel.value = anterior;
  }

  function fillFormSelects() {
    const corretores = db.corretores.map((b) => ({ v: b.id, l: b.nome }));
    const imoveis = db.imoveis.map((p) => ({ v: p.ref, l: p.ref + " · " + p.titulo }));

    fillSelect($("#lf-origem"), ORIGENS.map((o) => ({ v: o, l: o })));
    fillSelect($("#lf-interesse"), [{ v: "—", l: "Sem imóvel definido" }].concat(imoveis));
    fillSelect($("#lf-corretor"), corretores);
    fillSelect($("#if-corretor"), corretores);
    fillSelect($("#vf-imovel"), imoveis);
    fillSelect($("#vf-corretor"), corretores);
  }

  /* ---------- Render geral ---------- */
  function renderAll() {
    renderKpis();
    renderBars();
    renderAgendaDash();
    renderLeadsRecentes();
    renderKanban();
    renderImoveis();
    renderVisitas();
    renderTime();
    fillFormSelects();
  }

  /* ---------- Eventos: tabelas e listas ---------- */
  $("#tblLeadsRecentes").addEventListener("change", (e) => {
    const sel = e.target.closest("[data-lead-etapa]");
    if (!sel) return;
    const lead = db.leads.find((l) => l.id === sel.dataset.leadEtapa);
    if (!lead) return;
    lead.etapa = sel.value;
    persist("Etapa atualizada");
  });

  $("#kanban").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-move]");
    if (!btn) return;
    const lead = db.leads.find((l) => l.id === btn.dataset.move);
    if (!lead) return;
    const idx = P.ETAPAS.findIndex((et) => et.id === lead.etapa);
    const novo = idx + Number(btn.dataset.dir);
    if (novo < 0 || novo >= P.ETAPAS.length) return;
    lead.etapa = P.ETAPAS[novo].id;
    persist('Lead movido para "' + P.ETAPAS[novo].label + '"');
  });

  $("#tblImoveis").addEventListener("change", (e) => {
    const check = e.target.closest("[data-dest]");
    if (check) {
      const p = db.imoveis.find((x) => x.id === check.dataset.dest);
      if (!p) return;
      p.destaque = check.checked;
      persist(check.checked ? "Imóvel marcado como destaque" : "Destaque removido");
      return;
    }
    const sel = e.target.closest("[data-status]");
    if (sel) {
      const p = db.imoveis.find((x) => x.id === sel.dataset.status);
      if (!p) return;
      p.status = sel.value;
      persist("Status do imóvel atualizado");
    }
  });

  $("#agendaVisitas").addEventListener("change", (e) => {
    const sel = e.target.closest("[data-vis-status]");
    if (!sel) return;
    const v = db.visitas.find((x) => x.id === sel.dataset.visStatus);
    if (!v) return;
    v.status = sel.value;
    persist("Visita atualizada");
  });

  /* ---------- Eventos: formulários ---------- */
  $("#btnToggleLeadForm").addEventListener("click", () => {
    const panel = $("#leadFormPanel");
    panel.hidden = !panel.hidden;
    if (!panel.hidden) $("#lf-nome").focus();
  });

  $("#btnToggleImovelForm").addEventListener("click", () => {
    const panel = $("#imovelFormPanel");
    panel.hidden = !panel.hidden;
    if (!panel.hidden) $("#if-titulo").focus();
  });

  $("#btnToggleVisitaForm").addEventListener("click", () => {
    const panel = $("#visitaFormPanel");
    panel.hidden = !panel.hidden;
    if (!panel.hidden) $("#vf-lead").focus();
  });

  $("#formLead").addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = $("#lf-nome").value.trim();
    if (!nome) { showToast("Informe o nome do lead."); return; }
    db.leads.push({
      id: "lead-" + Date.now(),
      nome,
      telefone: $("#lf-telefone").value.trim(),
      email: $("#lf-email").value.trim(),
      origem: $("#lf-origem").value,
      interesse: $("#lf-interesse").value,
      corretor: $("#lf-corretor").value,
      etapa: "novo",
      nota: $("#lf-nota").value.trim(),
      criado: new Date().toISOString().slice(0, 10)
    });
    e.target.reset();
    $("#leadFormPanel").hidden = true;
    persist("Lead adicionado ao funil");
  });

  $("#formImovel").addEventListener("submit", (e) => {
    e.preventDefault();
    const titulo = $("#if-titulo").value.trim();
    const cidade = $("#if-cidade").value.trim();
    const preco = Number($("#if-preco").value);
    if (!titulo || !cidade || !preco) { showToast("Preencha título, cidade e preço."); return; }
    db.imoveis.push({
      id: "imo-" + Date.now(),
      ref: nextRef(),
      destaque: false,
      titulo,
      tituloEn: titulo,
      tituloEs: titulo,
      tipo: $("#if-tipo").value,
      finalidade: $("#if-finalidade").value,
      status: "disponivel",
      preco,
      cidade,
      bairro: $("#if-bairro").value.trim(),
      estado: "MA",
      quartos: Number($("#if-quartos").value) || 0,
      banheiros: Number($("#if-banheiros").value) || 0,
      vagas: Number($("#if-vagas").value) || 0,
      area: Number($("#if-area").value) || 0,
      ano: new Date().getFullYear(),
      corretor: $("#if-corretor").value,
      fotos: ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80"],
      amenities: [],
      descPt: "",
      descEn: "",
      descEs: ""
    });
    e.target.reset();
    $("#imovelFormPanel").hidden = true;
    persist("Imóvel adicionado à carteira");
  });

  $("#formVisita").addEventListener("submit", (e) => {
    e.preventDefault();
    const lead = $("#vf-lead").value.trim();
    const data = $("#vf-data").value;
    if (!lead || !data) { showToast("Preencha o lead e a data da visita."); return; }
    db.visitas.push({
      id: "vis-" + Date.now(),
      lead,
      imovel: $("#vf-imovel").value,
      corretor: $("#vf-corretor").value,
      data,
      hora: $("#vf-hora").value || "10:00",
      status: "pendente"
    });
    e.target.reset();
    $("#vf-hora").value = "10:00";
    $("#visitaFormPanel").hidden = true;
    persist("Visita marcada");
  });

  /* ---------- Eventos: topo e sidebar ---------- */
  $("#goNovoImovel").addEventListener("click", () => {
    setView("imoveis");
    openForm("imovelFormPanel", "#if-titulo");
  });

  $("#goNovoLead").addEventListener("click", () => {
    setView("leads");
    openForm("leadFormPanel", "#lf-nome");
  });

  $("#btnReset").addEventListener("click", () => {
    db = P.reset();
    renderAll();
    showToast("Dados de exemplo restaurados");
  });

  $("#btnSair").addEventListener("click", () => P.logout());

  /* ---------- Init ---------- */
  const hoje = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  $("#todayLine").textContent = cap(hoje);

  const gestora = P.brokerById("cor-vanessa");
  if (gestora && gestora.foto) $("#uFoto").src = gestora.foto;

  renderAll();
  setView("dashboard");
})();
