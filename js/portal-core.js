/* ============================================================
   NIXON REALTY — Núcleo do portal (auth + store em localStorage)
   Requer js/data.js carregado antes.
   ============================================================ */

(function () {
  const DB_KEY = "nixon:db:v1";
  const SESS_KEY = "nixon:session";

  function seed() {
    const D = window.NIXON;
    return {
      _seedVersion: D.seedVersion || 1,
      imoveis: JSON.parse(JSON.stringify(D.properties)),
      corretores: JSON.parse(JSON.stringify(D.brokers)),
      leads: JSON.parse(JSON.stringify(D.leads)),
      visitas: JSON.parse(JSON.stringify(D.visitas)),
      vendasMes: JSON.parse(JSON.stringify(D.vendasMes))
    };
  }

  function db() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Dados-semente novos (fotos, imóveis etc.) invalidam o banco antigo
        if (parsed._seedVersion === (window.NIXON.seedVersion || 1)) return parsed;
      }
    } catch (e) { /* re-seed */ }
    const fresh = seed();
    localStorage.setItem(DB_KEY, JSON.stringify(fresh));
    return fresh;
  }

  function save(next) {
    localStorage.setItem(DB_KEY, JSON.stringify(next));
  }

  function reset() {
    localStorage.removeItem(DB_KEY);
    return db();
  }

  /* ---- Sessão ---- */
  function login(role, corretorId) {
    const sess = { role, corretorId: corretorId || null, at: Date.now() };
    localStorage.setItem(SESS_KEY, JSON.stringify(sess));
    return sess;
  }
  function logout() {
    localStorage.removeItem(SESS_KEY);
    window.location.href = "portal.html";
  }
  function session() {
    try { return JSON.parse(localStorage.getItem(SESS_KEY)); } catch (e) { return null; }
  }
  function guard(role) {
    const s = session();
    if (!s || s.role !== role) {
      window.location.href = "portal.html";
      return null;
    }
    return s;
  }

  /* ---- Helpers ---- */
  const fmtMoney = (v) => "$" + Number(v).toLocaleString("en-US");
  const fmtDate = (iso) => {
    if (!iso) return "—";
    const [y, m, d] = iso.split("-").map(Number);
    return String(d).padStart(2, "0") + "/" + String(m).padStart(2, "0") + "/" + y;
  };
  const brokerById = (id) => db().corretores.find((b) => b.id === id) || null;
  const propByRef = (ref) => db().imoveis.find((p) => p.ref === ref) || null;

  const ETAPAS = [
    { id: "novo", label: "Novo" },
    { id: "contato", label: "Em contato" },
    { id: "visita", label: "Visita marcada" },
    { id: "proposta", label: "Proposta" },
    { id: "fechado", label: "Fechado" },
    { id: "perdido", label: "Perdido" }
  ];

  const STATUS_IMOVEL = [
    { id: "disponivel", label: "Disponível" },
    { id: "reservado", label: "Reservado" },
    { id: "vendido", label: "Vendido" }
  ];

  window.PortalCore = {
    db, save, reset,
    login, logout, session, guard,
    fmtMoney, fmtDate, brokerById, propByRef,
    ETAPAS, STATUS_IMOVEL
  };
})();
