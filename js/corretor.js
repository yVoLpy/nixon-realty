/* ============================================================
   NIXON REALTY — Portal do Corretor
   Requer js/data.js e js/portal-core.js carregados antes.
   ============================================================ */

(function () {
  const PC = window.PortalCore;
  const sess = PC.guard("corretor");
  if (!sess) return;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const me = PC.brokerById(sess.corretorId) || PC.db().corretores[0];

  const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const STATUS_VISITA = [
    { id: "pendente", label: "Pendente" },
    { id: "confirmada", label: "Confirmada" },
    { id: "realizada", label: "Realizada" },
    { id: "cancelada", label: "Cancelada" }
  ];

  const ICONS = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 9V5m0 4h20v10M2 9v10m20-6H2m4-4h5a3 3 0 0 1 3 3"/></svg>',
    bath: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2Zm2 0V5a2 2 0 0 1 4 0M7 21l-1 1m11-1 1 1"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 16v2m14-2v2M3 12l2-6h14l2 6M3 12h18v4H3v-4Zm4 2h.01M17 14h.01"/></svg>',
    area: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h16v16H4V4Zm0 5h5V4m11 11h-5v5"/></svg>'
  };

  /* ---------- Helpers ---------- */
  const meusImoveis = (db) => db.imoveis.filter((p) => p.corretor === me.id);
  const meusLeads = (db) => db.leads.filter((l) => l.corretor === me.id);
  const minhasVisitas = (db) => db.visitas.filter((v) => v.corretor === me.id);

  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const waLead = (tel) => { const d = String(tel || "").replace(/\D/g, ""); return d ? "https://wa.me/" + (d.length === 10 ? "1" + d : d) : ""; };
  const byDataHora = (a, b) => (a.data + a.hora).localeCompare(b.data + b.hora);

  const statusVisitaLabel = (id) => {
    const s = STATUS_VISITA.find((x) => x.id === id);
    return s ? s.label : id;
  };

  let toastTimer;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), 2200);
  }

  function etapaOptions(atual) {
    return PC.ETAPAS.map((e) =>
      `<option value="${e.id}" ${e.id === atual ? "selected" : ""}>${e.label}</option>`
    ).join("");
  }

  function agendaItem(v, comSelect) {
    const partes = v.data.split("-").map(Number);
    const p = PC.propByRef(v.imovel);
    const local = p ? p.titulo + " · " + p.cidade : v.imovel;
    const direita = comSelect
      ? `<select class="p-select" data-visita="${esc(v.id)}" aria-label="Status da visita">` +
        STATUS_VISITA.map((s) => `<option value="${s.id}" ${s.id === v.status ? "selected" : ""}>${s.label}</option>`).join("") +
        `</select>`
      : `<span class="tag tag--${esc(v.status)}">${esc(statusVisitaLabel(v.status))}</span>`;
    return `
      <div class="agenda-item">
        <div class="agenda-date"><b>${String(partes[2]).padStart(2, "0")}</b><small>${MESES[partes[1] - 1]}</small></div>
        <div class="agenda-info">
          <b>${esc(v.lead)}</b>
          <small>${esc(v.hora)} · ${esc(v.imovel)} — ${esc(local)}</small>
        </div>
        ${direita}
      </div>`;
  }

  /* ---------- Meu dia ---------- */
  function renderDia() {
    const db = PC.db();
    const imv = meusImoveis(db);
    const lds = meusLeads(db);
    const vis = minhasVisitas(db);

    const ativos = imv.filter((p) => p.status !== "vendido").length;
    const funil = lds.filter((l) => l.etapa !== "fechado" && l.etapa !== "perdido").length;
    const marcadas = vis.filter((v) => v.status !== "realizada").length;
    const base = imv
      .filter((p) => p.status === "reservado" || p.status === "vendido")
      .reduce((s, p) => s + p.preco, 0);

    $("#kpiGrid").innerHTML = `
      <div class="kpi"><small>Meus imóveis ativos</small><div class="kpi-num">${ativos}</div></div>
      <div class="kpi"><small>Meus leads no funil</small><div class="kpi-num">${funil}</div></div>
      <div class="kpi"><small>Visitas marcadas</small><div class="kpi-num">${marcadas}</div></div>
      <div class="kpi">
        <small>Comissão estimada</small>
        <div class="kpi-num">${PC.fmtMoney(Math.round(base * 0.025))}</div>
        <div class="kpi-delta">sobre reservados e vendidos</div>
      </div>`;

    const ordenadas = vis.slice().sort(byDataHora);
    $("#diaAgendaHint").textContent = ordenadas.length
      ? ordenadas.length + (ordenadas.length === 1 ? " visita" : " visitas")
      : "";
    $("#diaAgenda").innerHTML = ordenadas.length
      ? ordenadas.map((v) => agendaItem(v, false)).join("")
      : '<div class="empty">Nenhuma visita na sua agenda.<small>Marque uma em “Minha agenda”.</small></div>';

    const quentes = lds.filter((l) => l.etapa === "visita" || l.etapa === "proposta");
    $("#hotLeads").innerHTML = quentes.length
      ? quentes.map((l) => {
        const wa = waLead(l.telefone);
        return `
        <div class="kb-card">
          <b>${esc(l.nome)}</b>
          <span class="kb-meta">${esc(l.origem)} · ${esc(l.interesse)}</span>
          ${l.nota ? `<div class="kb-note">${esc(l.nota)}</div>` : ""}
          <div class="kb-actions">
            ${wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
            <select class="p-select" data-lead="${esc(l.id)}" aria-label="Etapa do lead">${etapaOptions(l.etapa)}</select>
          </div>
        </div>`;
      }).join("")
      : '<div class="empty">Nenhum lead quente agora.<small>Leads em visita ou proposta aparecem aqui.</small></div>';

    $$("#hotLeads [data-lead]").forEach((sel) =>
      sel.addEventListener("change", () => {
        const db2 = PC.db();
        const lead = db2.leads.find((x) => x.id === sel.dataset.lead);
        if (!lead) return;
        lead.etapa = sel.value;
        PC.save(db2);
        renderDia();
        showToast("Etapa atualizada");
      })
    );
  }

  /* ---------- Meus imóveis ---------- */
  function propCard(p) {
    const aluguel = p.finalidade === "aluguel";
    const preco = PC.fmtMoney(p.preco) + (aluguel ? "<small>/mês</small>" : "");
    const badges = [];
    if (p.status === "reservado") badges.push('<span class="badge badge--pine">Reservado</span>');
    if (p.status === "vendido") badges.push('<span class="badge">Vendido</span>');
    if (aluguel) badges.push('<span class="badge">Aluguel</span>');
    if (p.destaque && p.status === "disponivel") badges.push('<span class="badge badge--bronze">Destaque</span>');
    return `
      <article class="prop-card">
        <div class="prop-media">
          <img src="${esc(p.fotos[0])}" alt="${esc(p.titulo)}" loading="lazy">
          <div class="prop-badges">${badges.join("")}</div>
        </div>
        <div class="prop-body">
          <div class="prop-price">${preco}</div>
          <h3 class="prop-title">${esc(p.titulo)}</h3>
          <p class="prop-loc">${ICONS.pin} ${esc(p.bairro)} · ${esc(p.cidade)}, ${esc(p.estado)}</p>
          <div class="prop-specs">
            <span>${ICONS.bed} ${esc(p.quartos)}</span>
            <span>${ICONS.bath} ${esc(p.banheiros)}</span>
            <span>${ICONS.car} ${esc(p.vagas)}</span>
            <span>${ICONS.area} ${Number(p.area || 0).toLocaleString("en-US")} sqft</span>
          </div>
        </div>
        <div class="mi-controls">
          <select class="p-select" data-status="${esc(p.id)}" aria-label="Status do imóvel">
            ${PC.STATUS_IMOVEL.map((s) => `<option value="${s.id}" ${s.id === p.status ? "selected" : ""}>${s.label}</option>`).join("")}
          </select>
          <label class="mi-check">
            <input type="checkbox" data-destaque="${esc(p.id)}" ${p.destaque ? "checked" : ""}> Destaque
          </label>
        </div>
      </article>`;
  }

  function renderImoveis() {
    const db = PC.db();
    const imv = meusImoveis(db);
    $("#imoveisSub").textContent = imv.length
      ? imv.length + (imv.length === 1 ? " anúncio sob sua responsabilidade" : " anúncios sob sua responsabilidade")
      : "Nenhum anúncio na sua carteira";

    const wrap = $("#imoveisWrap");
    if (!imv.length) {
      wrap.innerHTML = `
        <div class="p-panel">
          <div class="empty">Você ainda não tem imóveis sob sua responsabilidade.<small>Fale com a gestora para receber anúncios.</small></div>
        </div>`;
      return;
    }

    wrap.innerHTML = '<div class="prop-grid">' + imv.map(propCard).join("") + "</div>";

    $$("#imoveisWrap [data-status]").forEach((sel) =>
      sel.addEventListener("change", () => {
        const db2 = PC.db();
        const p = db2.imoveis.find((x) => x.id === sel.dataset.status);
        if (!p) return;
        p.status = sel.value;
        PC.save(db2);
        renderImoveis();
        showToast("Alterações salvas");
      })
    );

    $$("#imoveisWrap [data-destaque]").forEach((chk) =>
      chk.addEventListener("change", () => {
        const db2 = PC.db();
        const p = db2.imoveis.find((x) => x.id === chk.dataset.destaque);
        if (!p) return;
        p.destaque = chk.checked;
        PC.save(db2);
        renderImoveis();
        showToast("Alterações salvas");
      })
    );
  }

  /* ---------- Meus leads (kanban) ---------- */
  function kbCard(l, idx) {
    const setas =
      (idx > 0 ? `<button type="button" data-move="${esc(l.id)}" data-dir="-1" aria-label="Etapa anterior">←</button>` : "") +
      (idx < PC.ETAPAS.length - 1 ? `<button type="button" data-move="${esc(l.id)}" data-dir="1" aria-label="Próxima etapa">→</button>` : "");
    const wa = waLead(l.telefone);
    return `
      <div class="kb-card">
        <b>${esc(l.nome)}</b>
        <span class="kb-meta">${esc(l.origem)} · ${esc(l.interesse)}</span>
        ${l.nota ? `<div class="kb-note">${esc(l.nota)}</div>` : ""}
        <div class="kb-actions">
          ${setas}
          ${wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
        </div>
      </div>`;
  }

  function renderLeads() {
    const db = PC.db();
    const lds = meusLeads(db);
    $("#leadsSub").textContent = lds.length
      ? lds.length + (lds.length === 1 ? " lead na sua carteira" : " leads na sua carteira")
      : "Nenhum lead na sua carteira";

    $("#meuKanban").innerHTML = PC.ETAPAS.map((et, idx) => {
      const col = lds.filter((l) => l.etapa === et.id);
      return `
        <div class="kb-col">
          <div class="kb-head"><span>${et.label}</span><span class="count">${col.length}</span></div>
          <div class="kb-body">
            ${col.map((l) => kbCard(l, idx)).join("") || '<div class="kb-empty">Sem leads aqui</div>'}
          </div>
        </div>`;
    }).join("");

    $$("#meuKanban [data-move]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const db2 = PC.db();
        const lead = db2.leads.find((x) => x.id === btn.dataset.move);
        if (!lead) return;
        const idx = PC.ETAPAS.findIndex((e) => e.id === lead.etapa);
        const alvo = PC.ETAPAS[idx + Number(btn.dataset.dir)];
        if (!alvo) return;
        lead.etapa = alvo.id;
        PC.save(db2);
        renderLeads();
        showToast("Lead movido para “" + alvo.label + "”");
      })
    );
  }

  /* ---------- Minha agenda ---------- */
  function renderAgenda() {
    const db = PC.db();
    const vis = minhasVisitas(db).slice().sort(byDataHora);
    $("#agendaSub").textContent = vis.length
      ? vis.length + (vis.length === 1 ? " visita na sua agenda" : " visitas na sua agenda")
      : "Nenhuma visita agendada";

    $("#agendaLista").innerHTML = vis.length
      ? vis.map((v) => agendaItem(v, true)).join("")
      : '<div class="empty">Nenhuma visita agendada.<small>Use “+ Nova visita” para marcar a primeira.</small></div>';

    $$("#agendaLista [data-visita]").forEach((sel) =>
      sel.addEventListener("change", () => {
        const db2 = PC.db();
        const v = db2.visitas.find((x) => x.id === sel.dataset.visita);
        if (!v) return;
        v.status = sel.value;
        PC.save(db2);
        renderAgenda();
        showToast("Alterações salvas");
      })
    );

    const selImovel = $("#nvImovel");
    const atual = selImovel.value;
    const imv = meusImoveis(db);
    selImovel.innerHTML = imv.length
      ? imv.map((p) => `<option value="${esc(p.ref)}">${esc(p.ref)} — ${esc(p.titulo)}</option>`).join("")
      : '<option value="">Sem imóveis na carteira</option>';
    if (atual && imv.some((p) => p.ref === atual)) selImovel.value = atual;
  }

  $("#btnNovaVisita").addEventListener("click", () => {
    const form = $("#formVisita");
    form.hidden = !form.hidden;
    if (!form.hidden) $("#nvLead").focus();
  });

  $("#nvCancelar").addEventListener("click", () => {
    $("#formVisita").hidden = true;
  });

  $("#nvSalvar").addEventListener("click", () => {
    const nome = $("#nvLead").value.trim();
    const imovel = $("#nvImovel").value;
    const data = $("#nvData").value;
    const hora = $("#nvHora").value;
    if (!nome || !imovel || !data || !hora) {
      showToast("Preencha lead, imóvel, data e hora");
      return;
    }
    const db = PC.db();
    db.visitas.push({
      id: "vis-" + Date.now(),
      lead: nome,
      imovel: imovel,
      corretor: me.id,
      data: data,
      hora: hora,
      status: "pendente"
    });
    PC.save(db);
    $("#nvLead").value = "";
    $("#nvData").value = "";
    $("#nvHora").value = "";
    $("#formVisita").hidden = true;
    renderAgenda();
    showToast("Visita agendada");
  });

  /* ---------- Navegação entre views ---------- */
  const RENDER = { dia: renderDia, imoveis: renderImoveis, leads: renderLeads, agenda: renderAgenda };

  function setView(v) {
    $$(".p-nav a[data-view]").forEach((a) => a.classList.toggle("is-active", a.dataset.view === v));
    $$(".view").forEach((s) => s.classList.toggle("is-active", s.id === "view-" + v));
    RENDER[v]();
  }

  $$(".p-nav a[data-view]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      setView(a.dataset.view);
    })
  );

  $("#navSair").addEventListener("click", () => PC.logout());

  /* ---------- Boot ---------- */
  $("#uFoto").src = me.foto;
  $("#uFoto").alt = me.nome;
  $("#uNome").textContent = me.nome;
  $("#uCargo").textContent = me.cargo;
  $("#diaTitulo").textContent = "Olá, " + me.nome.split(" ")[0];
  $("#btnWa").href = "https://wa.me/" + me.whatsapp;

  setView("dia");
})();
