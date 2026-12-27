/**
 * ============================================================================
 * RUTA DESTINO EN GITHUB: js_core-fito.js
 * MOTOR CENTRAL COMPARTIDO — FITOCOSMÉTICA, PERFUMES, PRODUCTOS Y SERVICIOS AL 100%
 * Arquitectura Modular v29.0 (Firebase, BCV Automático + Manual, Carrito Global,
 * Laboratorio Multi-Ingrediente con Semáforo de Faltantes, Cola de Perfumería,
 * URLs Ligeras para Imágenes y Modo Sin Internet para Aliados)
 * ============================================================================
 */

(function (window) {
  "use strict";

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBg-VEMsVqx27oaEWL05IOrxWnif0XiH5w",
    authDomain: "fitocosmeticacatalogo.firebaseapp.com",
    databaseURL: "https://fitocosmeticacatalogo-default-rtdb.firebaseio.com",
    projectId: "fitocosmeticacatalogo",
    storageBucket: "fitocosmeticacatalogo.firebasestorage.app",
    messagingSenderId: "361356762285",
    appId: "1:361356762285:web:abd5b94bc4a90d3f22ba24",
    measurementId: "G-XJ9R5HN1F8"
  };

  const DEFAULT_SALES_WA = "584164030696";
  const STORAGE_STATE_KEY = "fito_unified_erp_v18";
  const STORAGE_CART_KEY = "fito_shared_cart_v20";
  const STORAGE_AGENT_KEY = "fito_active_advisor_v26";
  const STORAGE_ROUTE_TAKEOVER_KEY = "fito_route_takeover_v26";
  const STORAGE_OFFLINE_KEY = "fito_offline_field_queue_v2";
  const STORAGE_ALLIES_CACHE = "fito_allies_directory_cache_v1";
  const STORAGE_BCV_AUTO_TS = "fito_bcv_last_auto_check_v21";

  let db = null;
  let isInitialized = false;
  let isApplyingRemoteSnapshot = false;
  let isFlushingOfflineQueue = false;
  let lastCartSignature = "";
  let lastCartTimestamp = 0;

  const defaultSystemState = {
    config: {
      brandName: "Fitocosmética, Perfumes, Productos y Servicios al 100%",
      bcvRate: 1000,
      seniatTaxPct: 16.5,
      usdtRate: 1200,
      autoBcvSync: true,
      bcvLastUpdated: "",
      roundingMode: "favorable_050",
      salesWa: DEFAULT_SALES_WA,
      fiscal: {
        modoPrelanzamiento: true,
        bannerTexto: "MODO DEMOSTRACIÓN INTERACTIVA Y PRELANZAMIENTO — Los productos, precios, clientes y movimientos marcados como [DEMO] son ilustrativos para explorar la plataforma",
        razonSocialComercial: "Inversiones Mireglis Fuenmayor 2025, F.P.",
        rifComercial: "",
        mostrarRifPublico: false,
        domicilio: "Ocumare del Tuy, Edo. Miranda, Venezuela."
      },
      margins: {
        Perfumería: { retail: 200, wholesale: 100 },
        Fitocosmética: { retail: 150, wholesale: 80 },
        Alimentos: { retail: 100, wholesale: 50 },
        Variedades: { retail: 80, wholesale: 40 }
      },
      customRubros: ["Perfumería", "Fitocosmética", "Alimentos", "Variedades", "Motos", "Bicicletas", "Electrodomésticos"],
      videoHome: "",
      videoBottles: "",
      videoSupplies: "",
      videoLayering: "",
      videoWholesale: "",
      videoFitoCuotas: "",
      videoCatalogos: "",
      videoFitocosmetica: "",
      videoAlimentos: "",
      videoConstruccionInmob: "",
      videoAgencia: "",
      videoCollectors: "",
      videoSales: "",
      socialLinks: {
        tiktok: "",
        instagram: "",
        youtube: "",
        youtubeAlimentos: "",
        youtubeConstruccion: "",
        facebook: ""
      },
      bank: {
        pmPhone: "0412-3184756",
        cedula: "Por confirmar al activar",
        account: "En actualización bancaria",
        holder: "Titular Autorizado",
        binanceId: "Por asignar"
      },
      branding: {
        logoImg: "",
        qrImg: ""
      }
    },
    rawMaterials: [],
    perfumes: [],
    bottles: [],
    formulas: [],
    multirrubro: [],
    supplierStock: [],
    fitocuotasPlans: [],
    fitocuotasClients: [],
    customCatalogs: [],
    catalogDistributions: [],
    agents: [],
    zones: [],
    clients: [],
    collections: [],
    deliveryReports: [],
    agentDispatches: [],
    agentStock: {},
    agentSettlements: [],
    pendingOrders: [],
    pendingPerfumeBatches: [],
    customerPaymentReports: [],
    cashExpenses: [],
    manualCashIncomes: [],
    movementLog: [],
    taskDeliveries: [],
    construccion_inmobiliaria: {
      entidadOperadora: {
        razonSocial: "Compañía Anónima Aliada (En Desarrollo / Registro Mercantil en Trámite)",
        rif: "En trámite (Persona Jurídica C.A. — Independiente de la Firma Personal)",
        estadoOperativo: "en_desarrollo",
        avisoLegal: "División operada exclusivamente bajo figura de Compañía Anónima independiente, con RIF, contabilidad y cuentas propias en proceso de activación.",
        cuentaBancariaPropia: {
          banco: "Por asignar (Titular C.A.)",
          cuenta: "Pendiente",
          pagoMovil: "Pendiente",
          moneda: "Bs. / Divisas"
        }
      },
      inmueblesVehiculos: [],
      proyectosObra: [],
      presupuestosCotizaciones: [],
      planosDocumentos: [],
      contratosObra: [],
      personalObra: []
    }
  };

  let systemState = JSON.parse(JSON.stringify(defaultSystemState));
  let cart = [];
  let activeAdvisor = null;
  const listeners = [];

  function registerOfflineServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  function normalizeArray(node) {
    if (Array.isArray(node)) return node.filter(Boolean);
    if (node && typeof node === "object") return Object.values(node).filter(Boolean);
    return [];
  }

  function normalizeImageUrl(url) {
    const clean = String(url || "").trim();
    if (!clean) return "";
    if (clean.startsWith("data:image/")) return ""; // Bloquear binarios pesados en Firebase para resguardar espacio
    const matchDrive = clean.match(/\/d\/([a-zA-Z0-9_-]+)/) || clean.match(/id=([a-zA-Z0-9_-]+)/);
    if (clean.includes("drive.google.com") && matchDrive && matchDrive[1]) {
      return `https://drive.google.com/uc?export=view&id=${matchDrive[1]}`;
    }
    return clean;
  }

  function mergeSupplierNodes(rawState) {
    const listA = normalizeArray(rawState.supplierStock);
    const listB = normalizeArray(rawState.supplierProducts);
    const map = new Map();
    [...listA, ...listB].forEach(item => {
      if (item && (item.id || item.name)) {
        const key = String(item.id || item.name.toLowerCase());
        map.set(key, item);
      }
    });
    return Array.from(map.values());
  }

  function applyStateMerge(incoming) {
    if (!incoming || typeof incoming !== "object") return;
    systemState = {
      ...systemState,
      ...incoming,
      config: {
        ...defaultSystemState.config,
        ...(incoming.config || {}),
        fiscal: {
          ...defaultSystemState.config.fiscal,
          ...((incoming.config && incoming.config.fiscal) || {})
        },
        margins: {
          ...defaultSystemState.config.margins,
          ...((incoming.config && incoming.config.margins) || {})
        },
        socialLinks: {
          ...defaultSystemState.config.socialLinks,
          ...((incoming.config && incoming.config.socialLinks) || {})
        },
        bank: {
          ...defaultSystemState.config.bank,
          ...((incoming.config && incoming.config.bank) || {})
        },
        branding: {
          ...defaultSystemState.config.branding,
          ...((incoming.config && incoming.config.branding) || {})
        }
      },
      rawMaterials: normalizeArray(incoming.rawMaterials),
      perfumes: normalizeArray(incoming.perfumes),
      bottles: normalizeArray(incoming.bottles),
      formulas: normalizeArray(incoming.formulas),
      multirrubro: normalizeArray(incoming.multirrubro),
      supplierStock: mergeSupplierNodes(incoming),
      fitocuotasPlans: normalizeArray(incoming.fitocuotasPlans),
      fitocuotasClients: normalizeArray(incoming.fitocuotasClients),
      customCatalogs: normalizeArray(incoming.customCatalogs),
      agents: normalizeArray(incoming.agents),
      zones: normalizeArray(incoming.zones),
      clients: normalizeArray(incoming.clients),
      collections: normalizeArray(incoming.collections),
      agentDispatches: normalizeArray(incoming.agentDispatches),
      agentSettlements: normalizeArray(incoming.agentSettlements),
      pendingOrders: normalizeArray(incoming.pendingOrders),
      pendingPerfumeBatches: normalizeArray(incoming.pendingPerfumeBatches),
      cashExpenses: normalizeArray(incoming.cashExpenses),
      manualCashIncomes: normalizeArray(incoming.manualCashIncomes),
      movementLog: normalizeArray(incoming.movementLog),
      construccion_inmobiliaria: {
        ...defaultSystemState.construccion_inmobiliaria,
        ...(incoming.construccion_inmobiliaria || {}),
        entidadOperadora: {
          ...defaultSystemState.construccion_inmobiliaria.entidadOperadora,
          ...((incoming.construccion_inmobiliaria && incoming.construccion_inmobiliaria.entidadOperadora) || {})
        },
        inmueblesVehiculos: normalizeArray(incoming.construccion_inmobiliaria && incoming.construccion_inmobiliaria.inmueblesVehiculos),
        proyectosObra: normalizeArray(incoming.construccion_inmobiliaria && incoming.construccion_inmobiliaria.proyectosObra),
        presupuestosCotizaciones: normalizeArray(incoming.construccion_inmobiliaria && incoming.construccion_inmobiliaria.presupuestosCotizaciones),
        planosDocumentos: normalizeArray(incoming.construccion_inmobiliaria && incoming.construccion_inmobiliaria.planosDocumentos),
        contratosObra: normalizeArray(incoming.construccion_inmobiliaria && incoming.construccion_inmobiliaria.contratosObra),
        personalObra: normalizeArray(incoming.construccion_inmobiliaria && incoming.construccion_inmobiliaria.personalObra)
      }
    };
  }

  function loadLocalCache() {
    try {
      const saved = localStorage.getItem(STORAGE_STATE_KEY);
      if (saved) applyStateMerge(JSON.parse(saved));
    } catch (e) {}

    try {
      const savedCart = localStorage.getItem(STORAGE_CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) cart = parsed;
      }
    } catch (e) {}

    try {
      localStorage.removeItem("fito_active_advisor_v20");
      const savedAdv = localStorage.getItem(STORAGE_AGENT_KEY);
      if (savedAdv) {
        const parsedAdv = JSON.parse(savedAdv);
        if (parsedAdv && !/david\s+fue\s*mayor/i.test(String(parsedAdv.name || ""))) {
          activeAdvisor = parsedAdv;
        } else {
          localStorage.removeItem(STORAGE_AGENT_KEY);
        }
      }
    } catch (e) {}
  }

  function saveLocalStateOnly() {
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(systemState));
    } catch (e) {}
  }

  function persistState() {
    saveLocalStateOnly();
    if (db && !isApplyingRemoteSnapshot) {
      db.ref("fito_unified_state").set(systemState).catch(() => {
        enqueueOffline("sync_state", "Sincronización general pendiente", null);
      });
    }
  }

  function persistCart() {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch (e) {}
    notifyListeners();
  }

  // =========================================================================
  // COLA OFFLINE PARA TRABAJO EN CAMPO (CLIENTES, ABONOS, PROSPECTOS)
  // =========================================================================
  function getOfflineQueue() {
    try {
      const raw = localStorage.getItem(STORAGE_OFFLINE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function setOfflineQueue(q) {
    try {
      localStorage.setItem(STORAGE_OFFLINE_KEY, JSON.stringify(q || []));
    } catch (e) {}
    window.dispatchEvent(new CustomEvent("fito-offline-queue-updated", { detail: { count: (q || []).length } }));
  }

  function enqueueOffline(type, detail, payload) {
    const q = getOfflineQueue();
    q.push({
      id: "OFF-" + Date.now() + "-" + Math.floor(Math.random() * 999),
      type,
      detail,
      payload,
      date: new Date().toLocaleString("es-VE")
    });
    setOfflineQueue(q);
  }

  async function flushOfflineQueue() {
    if (isFlushingOfflineQueue || !navigator.onLine || !db) return { synced: 0 };
    const queue = getOfflineQueue();
    if (!queue.length) return { synced: 0 };

    isFlushingOfflineQueue = true;
    let syncedCount = 0;
    const remaining = [];

    try {
      for (const op of queue) {
        try {
          if (op.type === "new_street_client" && op.payload) {
            await db.ref("fito_unified_state/fitocuotasClients").transaction((lista) => {
              const arr = normalizeArray(lista);
              if (!arr.some(c => c && c.id === op.payload.id)) {
                arr.unshift(op.payload);
              }
              return arr;
            });
            syncedCount++;
          } else if (op.type === "street_payment" && op.payload) {
            const { clientId, amountUsd, collectionObj } = op.payload;
            await db.ref("fito_unified_state/fitocuotasClients").transaction((lista) => {
              const arr = normalizeArray(lista);
              const idx = arr.findIndex(c => c && c.id === clientId);
              if (idx !== -1) {
                arr[idx].paidUsd = Number((Number(arr[idx].paidUsd || 0) + Number(amountUsd || 0)).toFixed(2));
                arr[idx].paidInstallments = Number(arr[idx].paidInstallments || 0) + 1;
              }
              return arr;
            });
            if (collectionObj) {
              await db.ref("fito_unified_state/collections").transaction((lista) => {
                const arr = normalizeArray(lista);
                if (!arr.some(col => col && col.id === collectionObj.id)) {
                  arr.unshift(collectionObj);
                }
                return arr;
              });
            }
            syncedCount++;
          } else if (op.type === "inmob_lead" && op.payload) {
            await db.ref("fito_unified_state/construccion_inmobiliaria/presupuestosCotizaciones").transaction((lista) => {
              const arr = normalizeArray(lista);
              if (!arr.some(p => p && p.id === op.payload.id)) {
                arr.unshift(op.payload);
              }
              return arr;
            });
            syncedCount++;
          } else if (op.type === "sync_state") {
            await db.ref("fito_unified_state").set(systemState);
            syncedCount++;
          }
        } catch (errOp) {
          remaining.push(op);
        }
      }
      setOfflineQueue(remaining);
    } finally {
      isFlushingOfflineQueue = false;
    }

    return { synced: syncedCount, pending: remaining.length };
  }

  async function fetchOfficialBcvRate(forceUpdate = false) {
    if (!forceUpdate && systemState.config && systemState.config.autoBcvSync === false) {
      return { ok: false, skipped: true };
    }

    try {
      const lastCheck = Number(localStorage.getItem(STORAGE_BCV_AUTO_TS) || 0);
      if (!forceUpdate && Date.now() - lastCheck < 30 * 60 * 1000) {
        return { ok: false, cached: true };
      }
      localStorage.setItem(STORAGE_BCV_AUTO_TS, String(Date.now()));
    } catch (e) {}

    const endpoints = [
      {
        name: "DolarApi Oficial BCV",
        url: "https://ve.dolarapi.com/v1/dolares/oficial",
        extract: data => Number(data && (data.promedio || data.venta || data.compra))
      },
      {
        name: "Pydolarve Oficial BCV",
        url: "https://pydolarve.org/api/v1/dollar?page=bcv",
        extract: data => Number(data && data.monitors && data.monitors.usd && data.monitors.usd.price)
      }
    ];

    for (const ep of endpoints) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6500);
        const res = await fetch(ep.url, { signal: controller.signal, cache: "no-store" });
        clearTimeout(timer);
        if (!res.ok) continue;
        const json = await res.json();
        const rate = ep.extract(json);
        if (rate && !Number.isNaN(rate) && rate > 1) {
          const roundedRate = Number(rate.toFixed(2));
          if (Number(systemState.config.bcvRate) !== roundedRate || forceUpdate) {
            systemState.config.bcvRate = roundedRate;
            systemState.config.bcvLastUpdated = `${new Date().toLocaleString("es-VE")} (${ep.name})`;
            persistState();
            notifyListeners();
          }
          return { ok: true, rate: roundedRate, source: ep.name };
        }
      } catch (err) {}
    }

    return { ok: false };
  }

  function resolveAdvisorFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const code = (params.get("ruta") || params.get("asesor") || params.get("aliado") || "").trim();
    if (!code) return;

    const foundInAgents = (systemState.agents || []).find(
      a => String(a.id).toLowerCase() === code.toLowerCase() || String(a.codigo || "").toLowerCase() === code.toLowerCase()
    );

    if (foundInAgents) {
      activeAdvisor = {
        id: foundInAgents.codigo || foundInAgents.id,
        name: foundInAgents.name,
        phone: String(foundInAgents.phone || "").replace(/\D/g, ""),
        roles: foundInAgents.roles || ["ventas_web"]
      };
      localStorage.setItem(STORAGE_AGENT_KEY, JSON.stringify(activeAdvisor));
    } else {
      try {
        const cachedAllies = JSON.parse(localStorage.getItem(STORAGE_ALLIES_CACHE) || "{}");
        const matchLocal = Object.values(cachedAllies).find(
          emp => String(emp.codigo || "").toLowerCase() === code.toLowerCase() || String(emp.id || "").toLowerCase() === code.toLowerCase()
        );
        if (matchLocal) {
          activeAdvisor = {
            id: matchLocal.codigo || matchLocal.id,
            name: matchLocal.nombre,
            phone: String(matchLocal.whatsapp || "").replace(/\D/g, ""),
            roles: matchLocal.roles || [matchLocal.cargo || "ventas_web"]
          };
          localStorage.setItem(STORAGE_AGENT_KEY, JSON.stringify(activeAdvisor));
        }
      } catch (e) {}

      if (db && navigator.onLine) {
        db.ref("equipo_comercial_activo").once("value").then(snap => {
          const data = snap.val() || {};
          try { localStorage.setItem(STORAGE_ALLIES_CACHE, JSON.stringify(data)); } catch (e) {}
          const match = Object.values(data).find(
            emp => String(emp.codigo || "").toLowerCase() === code.toLowerCase() || String(emp.id || "").toLowerCase() === code.toLowerCase()
          );
          if (match) {
            activeAdvisor = {
              id: match.codigo || match.id,
              name: match.nombre,
              phone: String(match.whatsapp || "").replace(/\D/g, ""),
              roles: match.roles || [match.cargo || "ventas_web"]
            };
            localStorage.setItem(STORAGE_AGENT_KEY, JSON.stringify(activeAdvisor));
            notifyListeners();
          }
        }).catch(() => {});
      }
    }
  }

  function getActiveWhatsAppPhone() {
    if (activeAdvisor && activeAdvisor.phone && activeAdvisor.phone.length >= 10) {
      return activeAdvisor.phone;
    }
    const cfgPhone = String((systemState.config && systemState.config.salesWa) || DEFAULT_SALES_WA).replace(/\D/g, "");
    return cfgPhone.length >= 10 ? cfgPhone : DEFAULT_SALES_WA;
  }

  function calcSeniatSplit(precioVentaTotalUsd, costoProveedorNetoUsd, pctComisionAliado = 20, taxPctOverride = null) {
    const cfgTax = (systemState.config && systemState.config.seniatTaxPct !== undefined)
      ? Number(systemState.config.seniatTaxPct)
      : 16.5;
    const taxPct = taxPctOverride !== null && taxPctOverride !== undefined ? Number(taxPctOverride) : cfgTax;

    const venta = Number(precioVentaTotalUsd) || 0;
    const capitalProveedor = Number(costoProveedorNetoUsd) || 0;
    const margenBrutoIntermediacion = Math.max(0, Number((venta - capitalProveedor).toFixed(2)));

    const reservaSeniatUsd = Number((margenBrutoIntermediacion * (taxPct / 100)).toFixed(2));
    const remanenteNetoRepartibleUsd = Math.max(0, Number((margenBrutoIntermediacion - reservaSeniatUsd).toFixed(2)));

    const margenSobreVentaPct = venta > 0 ? Number(((margenBrutoIntermediacion / venta) * 100).toFixed(1)) : 0;
    const aptoParaComisionistas = remanenteNetoRepartibleUsd >= 0.50 && margenSobreVentaPct >= 10;

    const pctEfectivoAliado = aptoParaComisionistas ? Number(pctComisionAliado) : 0;
    const comisionAliado = Number((remanenteNetoRepartibleUsd * (pctEfectivoAliado / 100)).toFixed(2));
    const utilidadNetaEmpresa = Number((remanenteNetoRepartibleUsd - comisionAliado).toFixed(2));

    return {
      ventaTotalUsd: venta,
      capitalTerceroProveedorUsd: capitalProveedor,
      margenIntermediacionGravableUsd: margenBrutoIntermediacion,
      margenSobreVentaPct,
      seniatTaxPct: taxPct,
      reservaSeniatUsd,
      remanenteNetoRepartibleUsd,
      aptoParaComisionistas,
      pctEfectivoAliado,
      comisionAliadoUsd: comisionAliado,
      utilidadNetaEmpresaUsd: utilidadNetaEmpresa
    };
  }

  function calcDepartmentPrice(costUsdt, dept, isWholesale = false, itemObj = null) {
    const cfg = systemState.config || defaultSystemState.config;
    const bcv = Number(cfg.bcvRate) || 1000;
    const usdt = Number(cfg.usdtRate) || bcv;
    const factor = usdt / bcv;

    const margins = (cfg.margins && cfg.margins[dept]) || { retail: 100, wholesale: 50 };
    let pct = isWholesale ? Number(margins.wholesale) : Number(margins.retail);

    if (itemObj) {
      if (isWholesale && itemObj.customWholesalePct !== undefined && itemObj.customWholesalePct !== "") {
        pct = Number(itemObj.customWholesalePct);
      } else if (!isWholesale && itemObj.customRetailPct !== undefined && itemObj.customRetailPct !== "") {
        pct = Number(itemObj.customRetailPct);
      }
    }

    const baseCost = Number(costUsdt) || 0;
    const usdRaw = baseCost * factor * (1 + pct / 100);
    const usdRounded = Math.ceil(usdRaw * 2) / 2;
    const bs = Number((usdRounded * bcv).toFixed(2));

    return {
      usd: Number(usdRounded.toFixed(2)),
      bs,
      pctApplied: pct,
      bcvRate: bcv
    };
  }

  function formatBs(amount) {
    return Number(amount || 0).toLocaleString("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function addToCart(item) {
    const qty = Math.max(1, parseInt(item.qtyUnits || 1, 10));
    const unitUsd = Number(item.unitUsd || item.usd || 0);
    const bcv = Number(systemState.config.bcvRate) || 1000;

    const existingIdx = cart.findIndex(
      x => x.kind === item.kind && String(x.refId) === String(item.refId) && (x.detail || "") === (item.detail || "")
    );

    if (existingIdx !== -1) {
      cart[existingIdx].qtyUnits += qty;
      cart[existingIdx].usd = Number((cart[existingIdx].qtyUnits * cart[existingIdx].unitUsd).toFixed(2));
      cart[existingIdx].bs = Number((cart[existingIdx].usd * bcv).toFixed(2));
      if (item.labFormula) cart[existingIdx].labFormula = item.labFormula;
    } else {
      cart.push({
        kind: item.kind || "multirrubro",
        refId: item.refId || item.id || Date.now(),
        name: item.name,
        dept: item.dept || "General",
        detail: item.detail || `${qty} und`,
        qtyUnits: qty,
        unitUsd: Number(unitUsd.toFixed(2)),
        usd: Number((unitUsd * qty).toFixed(2)),
        bs: Number((unitUsd * qty * bcv).toFixed(2)),
        labFormula: item.labFormula || null
      });
    }
    persistCart();
  }

  function removeFromCart(idx) {
    cart.splice(idx, 1);
    persistCart();
  }

  function clearCart() {
    cart = [];
    persistCart();
  }

  function clearActiveAdvisor() {
    activeAdvisor = null;
    try {
      localStorage.removeItem(STORAGE_AGENT_KEY);
      localStorage.removeItem("fito_active_advisor_v20");
    } catch (e) {}
    notifyListeners();
  }

  function checkoutCartWhatsApp() {
    if (!cart.length) {
      alert("Tu carrito está vacío.");
      return;
    }

    const sig = cart.map(i => `${i.kind}|${i.refId}|${i.qtyUnits}|${i.usd}`).sort().join(";");
    const now = Date.now();
    if (sig === lastCartSignature && now - lastCartTimestamp < 40000) {
      alert("⚠️ Esta orden ya fue enviada hace unos segundos.");
      return;
    }

    let totalUsd = 0;
    let totalBs = 0;
    const lines = cart.map((item, i) => {
      totalUsd += Number(item.usd) || 0;
      totalBs += Number(item.bs) || 0;
      return `${i + 1}. *${item.name}* (${item.dept}) — ${item.detail} • $${Number(item.usd).toFixed(2)}`;
    });

    const orderId = "ORD-" + now.toString().slice(-6);
    const orderObj = {
      id: orderId,
      date: new Date().toLocaleString("es-VE"),
      agentId: activeAdvisor ? activeAdvisor.id : "",
      agentName: activeAdvisor ? activeAdvisor.name : "Tienda Web Directa",
      items: JSON.parse(JSON.stringify(cart)),
      totalUsd: Number(totalUsd.toFixed(2)),
      totalBs: Number(totalBs.toFixed(2)),
      status: "pendiente"
    };

    systemState.pendingOrders.unshift(orderObj);

    // Enviar automáticamente los pedidos personalizados de perfumería / layering a la Cola de Laboratorio
    if (!Array.isArray(systemState.pendingPerfumeBatches)) systemState.pendingPerfumeBatches = [];
    cart.forEach((item, idx) => {
      if (item && item.labFormula) {
        systemState.pendingPerfumeBatches.unshift({
          id: `LAB-${now.toString().slice(-5)}-${idx + 1}`,
          orderId,
          date: new Date().toLocaleString("es-VE"),
          clientOrAdvisor: activeAdvisor ? activeAdvisor.name : "Cliente Web",
          productName: item.name,
          qtyUnits: Number(item.qtyUnits || 1),
          purityPct: Number(item.labFormula.purityPct || 70),
          bottleId: item.labFormula.bottleId || "",
          bottleName: item.labFormula.bottleName || "",
          bottleMl: Number(item.labFormula.bottleMl || 30),
          perfume1Id: item.labFormula.perfume1Id || "",
          perfume1Name: item.labFormula.perfume1Name || "",
          essence1MlPerUnit: Number(item.labFormula.essence1MlPerUnit || 0),
          perfume2Id: item.labFormula.perfume2Id || "",
          perfume2Name: item.labFormula.perfume2Name || "",
          essence2MlPerUnit: Number(item.labFormula.essence2MlPerUnit || 0),
          vehicleMlPerUnit: Number(item.labFormula.vehicleMlPerUnit || 0),
          status: "pendiente_laboratorio"
        });
      }
    });

    lastCartSignature = sig;
    lastCartTimestamp = now;
    persistState();

    const phone = getActiveWhatsAppPhone();
    const msg = [
      `🌿 *ORDEN DE PEDIDO DIGITAL — FITOCOSMÉTICA, PERFUMES, PRODUCTOS Y SERVICIOS AL 100%* 🇻🇪`,
      `📋 *Orden:* ${orderId}`,
      activeAdvisor ? `👤 *Aliado Comercial:* ${activeAdvisor.name} (${activeAdvisor.id})` : "",
      "",
      ...lines,
      "",
      `💰 *Total Referencial:* $${totalUsd.toFixed(2)}`,
      `🇻🇪 *Total en Bolívares (Tasa BCV):* Bs. ${formatBs(totalBs)}`,
      "",
      `ℹ️ *Nota:* Orden informativa sujeta a disponibilidad y tasa oficial BCV vigente del día.`
    ].filter(Boolean).join("\n");

    clearCart();
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  }

  // =========================================================================
  // LABORATORIO CONEXO: APROBACIÓN DE ÓRDENES DE PERFUMERÍA Y FÓRMULAS
  // =========================================================================
  function fulfillPerfumeLabBatch(batchId) {
    if (!Array.isArray(systemState.pendingPerfumeBatches)) return { ok: false, msg: "Cola vacía." };
    const idx = systemState.pendingPerfumeBatches.findIndex(b => b && String(b.id) === String(batchId));
    if (idx === -1) return { ok: false, msg: "Orden de laboratorio no encontrada." };

    const batch = systemState.pendingPerfumeBatches[idx];
    if (batch.status === "elaborado") return { ok: false, msg: "Esta orden ya fue elaborada y descontada." };

    const qty = Math.max(1, Number(batch.qtyUnits || 1));
    const reqEss1 = Number((Number(batch.essence1MlPerUnit || 0) * qty).toFixed(2));
    const reqEss2 = Number((Number(batch.essence2MlPerUnit || 0) * qty).toFixed(2));
    const reqVeh = Number((Number(batch.vehicleMlPerUnit || 0) * qty).toFixed(2));

    const missing = [];
    const p1 = (systemState.perfumes || []).find(p => p && String(p.id) === String(batch.perfume1Id));
    if (reqEss1 > 0) {
      const disp1 = p1 ? Number(p1.stockMl ?? p1.stock ?? 0) : 0;
      if (disp1 < reqEss1) missing.push(`Esencia ${batch.perfume1Name}: requiere ${reqEss1} ml (disp: ${disp1} ml)`);
    }

    const p2 = batch.perfume2Id ? (systemState.perfumes || []).find(p => p && String(p.id) === String(batch.perfume2Id)) : null;
    if (reqEss2 > 0) {
      const disp2 = p2 ? Number(p2.stockMl ?? p2.stock ?? 0) : 0;
      if (disp2 < reqEss2) missing.push(`Esencia ${batch.perfume2Name}: requiere ${reqEss2} ml (disp: ${disp2} ml)`);
    }

    const bot = (systemState.bottles || []).find(b => b && String(b.id) === String(batch.bottleId));
    if (bot) {
      const dispBot = Number(bot.stock ?? 0);
      if (dispBot < qty) missing.push(`Frasco ${batch.bottleName}: requiere ${qty} und (disp: ${dispBot} und)`);
    }

    if (missing.length) {
      return { ok: false, missing, msg: "Faltan insumos en el almacén de laboratorio:\n• " + missing.join("\n• ") };
    }

    // Descontar del Almacén de Laboratorio
    if (p1 && reqEss1 > 0) {
      const next1 = Math.max(0, Number((Number(p1.stockMl ?? p1.stock ?? 0) - reqEss1).toFixed(2)));
      p1.stockMl = next1;
      p1.stock = next1;
    }
    if (p2 && reqEss2 > 0) {
      const next2 = Math.max(0, Number((Number(p2.stockMl ?? p2.stock ?? 0) - reqEss2).toFixed(2)));
      p2.stockMl = next2;
      p2.stock = next2;
    }
    if (bot) {
      bot.stock = Math.max(0, Number(bot.stock || 0) - qty);
    }

    // Descontar vehículo (Perfumol) si existe en rawMaterials
    if (reqVeh > 0 && Array.isArray(systemState.rawMaterials)) {
      const vehItem = systemState.rawMaterials.find(r => r && /perfumol|alcohol|veh[ií]culo/i.test(String(r.name || "")));
      if (vehItem) {
        const unitStr = String(vehItem.unit || "").toLowerCase();
        const deductVal = unitStr === "lt" ? Number((reqVeh / 1000).toFixed(3)) : reqVeh;
        const curV = Number(vehItem.qty ?? vehItem.stock ?? 0);
        const nextV = Math.max(0, Number((curV - deductVal).toFixed(3)));
        vehItem.qty = nextV;
        vehItem.stock = nextV;
      }
    }

    batch.status = "elaborado";
    batch.fulfilledAt = new Date().toLocaleString("es-VE");

    if (!Array.isArray(systemState.movementLog)) systemState.movementLog = [];
    systemState.movementLog.unshift({
      id: "LAB-DESP-" + Date.now().toString().slice(-6),
      type: "elaboracion_perfume_cliente",
      itemName: `${batch.productName} (${qty}x ${batch.bottleName})`,
      qtyUnits: qty,
      target: batch.clientOrAdvisor || "Pedido Cliente",
      by: "Laboratorio",
      date: new Date().toLocaleString("es-VE"),
      timestamp: Date.now()
    });

    persistState();
    notifyListeners();
    return { ok: true, msg: "✅ Perfume elaborado y materia prima descontada del almacén de laboratorio." };
  }

  function checkFormulaStockAvailability(formulaId, batchUnits = 1) {
    ensureEcosystemNodes();
    const units = Math.max(1, Number(batchUnits || 1));
    const formula = (systemState.formulas || []).find(f => f && String(f.id) === String(formulaId));
    if (!formula) return { ok: false, formula: null, lines: [], missing: [], canProduce: false };

    const allWarehouseItems = [
      ...(systemState.rawMaterials || []).map(x => ({ ...x, _wh: "rawMaterials", _avail: Number(x.qty ?? x.stock ?? 0), _unit: x.unit || "gr" })),
      ...(systemState.perfumes || []).map(x => ({ ...x, _wh: "perfumes", _avail: Number(x.stockMl ?? x.stock ?? 0), _unit: "ml" })),
      ...(systemState.bottles || []).map(x => ({ ...x, _wh: "bottles", _avail: Number(x.stock ?? 0), _unit: "und" }))
    ];

    const lines = [];
    const missing = [];
    let estimatedTotalCost = 0;

    (formula.ingredients || []).forEach(ing => {
      if (!ing) return;
      const qtyPerUnit = Number(ing.qtyPerUnit || 0);
      const totalRequired = Number((qtyPerUnit * units).toFixed(3));
      const found = allWarehouseItems.find(w =>
        (ing.materialId && String(w.id) === String(ing.materialId)) ||
        String(w.name || "").trim().toLowerCase() === String(ing.name || "").trim().toLowerCase()
      );

      const available = found ? found._avail : 0;
      const deficit = Math.max(0, Number((totalRequired - available).toFixed(3)));
      const unitLabel = ing.unit || (found ? found._unit : "gr");
      const lotCost = found ? Number(found.lotCost ?? found.costLot ?? found.costUsdt ?? found.cost ?? 0) : 0;
      const lotQty = found ? Math.max(1, Number(found.qty ?? found.stockMl ?? found.stock ?? 1)) : 1;
      const unitCostEst = (lotCost / lotQty) * totalRequired;
      estimatedTotalCost += unitCostEst;

      const row = {
        materialId: found ? found.id : (ing.materialId || ""),
        warehouseKey: found ? found._wh : (ing.warehouseKey || "rawMaterials"),
        name: ing.name || (found ? found.name : "Insumo"),
        unit: unitLabel,
        qtyPerUnit,
        totalRequired,
        available,
        deficit,
        ok: deficit <= 0
      };
      lines.push(row);
      if (deficit > 0) {
        missing.push(row);
      }
    });

    return {
      ok: true,
      formula,
      batchUnits: units,
      lines,
      missing,
      canProduce: lines.length > 0 && missing.length === 0,
      estimatedBatchCostUsd: Number(estimatedTotalCost.toFixed(2)),
      estimatedUnitCostUsd: Number((estimatedTotalCost / units).toFixed(2))
    };
  }

  function executeFormulaBatchProduction(formulaId, batchUnits = 1, targetCatalogDept = "", customUnitCost = null, imgUrl = "") {
    const check = checkFormulaStockAvailability(formulaId, batchUnits);
    if (!check.ok || !check.formula) return { ok: false, msg: "Fórmula no encontrada." };
    if (!check.canProduce) {
      return {
        ok: false,
        missing: check.missing,
        msg: "Faltan insumos en almacén para elaborar este lote."
      };
    }

    // Descontar todos los ingredientes de sus respectivos almacenes
    check.lines.forEach(line => {
      const list = Array.isArray(systemState[line.warehouseKey]) ? systemState[line.warehouseKey] : [];
      const item = list.find(x => x && (String(x.id) === String(line.materialId) || String(x.name || "").toLowerCase() === String(line.name || "").toLowerCase()));
      if (item) {
        const cur = Number(item.qty ?? item.stockMl ?? item.stock ?? 0);
        const next = Math.max(0, Number((cur - line.totalRequired).toFixed(3)));
        item.stock = next;
        if (item.qty !== undefined) item.qty = next;
        if (item.stockMl !== undefined) item.stockMl = next;
      }
    });

    const dept = String(targetCatalogDept || check.formula.dept || "Fitocosmética").trim();
    addCustomRubro(dept);
    const unitCost = (customUnitCost !== null && customUnitCost > 0) ? Number(customUnitCost) : Math.max(0.5, check.estimatedUnitCostUsd);

    const createdItem = upsertWarehouseRecord("multirrubro", {
      name: check.formula.name,
      dept,
      category: dept,
      rubro: dept,
      costUsdt: unitCost,
      stock: check.batchUnits,
      img: normalizeImageUrl(imgUrl || check.formula.img || ""),
      desc: check.formula.notes || `Elaborado en Laboratorio (${check.batchUnits} und)`,
      origin: "formula_predeterminada"
    });

    if (!Array.isArray(systemState.movementLog)) systemState.movementLog = [];
    systemState.movementLog.unshift({
      id: "LOT-LAB-" + Date.now().toString().slice(-6),
      type: "elaboracion_formula_lote",
      itemName: check.formula.name,
      qtyUnits: check.batchUnits,
      target: `Almacén Multirrubro (${dept})`,
      by: "Laboratorio",
      date: new Date().toLocaleString("es-VE"),
      timestamp: Date.now()
    });

    persistState();
    notifyListeners();
    return {
      ok: true,
      item: createdItem,
      msg: `✅ Lote de ${check.batchUnits} und de "${check.formula.name}" elaborado, materia prima descontada y enviado al catálogo ${dept}.`
    };
  }

  // Motor de reproducción: una sola presentación activa por página.
  const managedVideoBoxes = new WeakMap();
  let activeVideoBox = null;
  let activeVideoObserver = null;

  function videoHttpsUrl(value) {
    try {
      const url = new URL(String(value || "").trim());
      return url.protocol === "https:" && !url.username && !url.password ? url : null;
    } catch (_) { return null; }
  }

  function stopManagedVideo() {
    const entry = activeVideoBox;
    activeVideoBox = null;
    if (activeVideoObserver) { activeVideoObserver.disconnect(); activeVideoObserver = null; }
    if (!entry) return;
    if (entry.player && entry.player.tagName === "VIDEO") {
      try { entry.player.pause(); entry.player.removeAttribute("src"); entry.player.load(); } catch (_) {}
    }
    entry.player = null;
    if (entry.el.isConnected && managedVideoBoxes.get(entry.el) === entry) showVideoPoster(entry);
    else entry.el.replaceChildren();
  }

  function silenceAllMedia(exceptContainerId = "") {
    const except = exceptContainerId ? document.getElementById(exceptContainerId) : null;
    if (activeVideoBox && activeVideoBox.el !== except) stopManagedVideo();
    document.querySelectorAll("video").forEach(v => {
      if (!except || !except.contains(v)) { try { v.pause(); } catch (_) {} }
    });
    document.querySelectorAll("iframe").forEach(ifr => {
      if ((!except || !except.contains(ifr)) && /https:\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com|tiktok\.com|instagram\.com|facebook\.com)\//i.test(ifr.src || "")) {
        // Compatibilidad con reproductores antiguos ajenos al motor.
        const src = ifr.src; ifr.src = "about:blank"; ifr.src = src;
      }
    });
  }

  function showVideoPoster(entry) {
    const poster = document.createElement("div");
    poster.className = "w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center text-xs text-gray-400";
    const title = document.createElement("p");
    title.textContent = entry.label;
    poster.append(title);
    if (entry.url) {
      const start = document.createElement("button");
      start.type = "button";
      start.className = "px-4 py-3 rounded-lg bg-[#d4af37] text-black font-bold";
      start.textContent = "▶ Ver video";
      start.addEventListener("click", () => openManagedVideo(entry));
      poster.append(start);
    } else {
      const hint = document.createElement("span");
      hint.textContent = "Configurable desde la Consola Gerencial";
      poster.append(hint);
    }
    entry.node = poster;
    entry.el.replaceChildren(poster);
  }

  function openManagedVideo(entry) {
    if (!entry.url || !entry.el.isConnected || managedVideoBoxes.get(entry.el) !== entry) return;
    stopManagedVideo();
    silenceAllMedia(entry.el.id);
    const url = entry.url;
    const host = url.hostname.toLowerCase();
    let src = "", vid = "";
    if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(host)) {
      vid = url.searchParams.get("v") || (url.pathname.match(/^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})(?:\/|$)/) || [])[1];
    } else if (host === "youtu.be") vid = url.pathname.split("/")[1];
    if (vid && /^[A-Za-z0-9_-]{11}$/.test(vid)) src = "https://www.youtube-nocookie.com/embed/" + vid + "?playsinline=1&rel=0";
    if (["tiktok.com", "www.tiktok.com"].includes(host)) {
      const match = url.pathname.match(/\/video\/(\d+)(?:\/|$)/);
      if (match) src = "https://www.tiktok.com/embed/v2/" + match[1];
    }
    const player = document.createElement(src ? "iframe" : "video");
    player.src = src || url.href;
    player.className = "w-full h-full object-contain";
    if (src) {
      player.title = entry.label;
      player.allow = "encrypted-media; picture-in-picture; fullscreen";
      player.allowFullscreen = true;
      player.referrerPolicy = "strict-origin-when-cross-origin";
    } else {
      player.controls = true; player.playsInline = true; player.preload = "none";
    }

    const wrapper = document.createElement("div");
    wrapper.className = "relative w-full h-full";
    const stop = document.createElement("button");
    stop.type = "button";
    stop.className = "absolute z-10 top-2 right-2 px-3 py-2 rounded bg-black/90 text-white text-xs font-bold";
    stop.textContent = "■ Detener";
    stop.addEventListener("click", stopManagedVideo);
    wrapper.append(player, stop);
    entry.node = wrapper;
    entry.player = player;
    activeVideoBox = entry;
    entry.el.replaceChildren(wrapper);
    if ("IntersectionObserver" in window) {
      activeVideoObserver = new IntersectionObserver(entries => {
        if (activeVideoBox === entry && entries.some(item => !item.isIntersecting) && !document.fullscreenElement) stopManagedVideo();
      });
      activeVideoObserver.observe(entry.el);
    }
  }

  function renderVideoBox(containerId, url, placeholderText = "Video Informativo Disponible") {
    const el = document.getElementById(containerId);
    if (!el) return;
    const safeUrl = videoHttpsUrl(url);
    const existing = managedVideoBoxes.get(el);
    if (existing && existing.url?.href === safeUrl?.href && existing.label === placeholderText && el.contains(existing.node)) return;
    if (activeVideoBox && activeVideoBox.el === el) stopManagedVideo();
    const entry = { el, url: safeUrl, label: placeholderText, node: null, player: null };
    managedVideoBoxes.set(el, entry);
    showVideoPoster(entry);
  }

  window.addEventListener("pagehide", stopManagedVideo);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopManagedVideo(); });

  function renderFiscalFrame() {
    const fiscal = (systemState.config && systemState.config.fiscal) || defaultSystemState.config.fiscal;
    const bannerEl = document.getElementById("fitoPrelaunchBanner");
    if (bannerEl) {
      bannerEl.textContent = fiscal.bannerTexto || defaultSystemState.config.fiscal.bannerTexto;
      bannerEl.style.display = fiscal.modoPrelanzamiento !== false ? "block" : "none";
    }

    const footerEl = document.getElementById("fitoFiscalFooter");
    if (footerEl) {
      const rifTexto = (fiscal.mostrarRifPublico && fiscal.rifComercial)
        ? ` | RIF: <strong>${fiscal.rifComercial}</strong>`
        : ` | <em>Plataforma en Prelanzamiento (Registro Fiscal en Actualización)</em>`;
      footerEl.innerHTML = `© <strong>${systemState.config.brandName}</strong> — ${fiscal.razonSocialComercial}${rifTexto} | ${fiscal.domicilio}`;
    }

    const bcvEl = document.getElementById("headerBcvDisplay");
    if (bcvEl) {
      bcvEl.textContent = `Bs. ${formatBs(systemState.config.bcvRate)} / $`;
    }
  }

  function onStateReady(cb) {
    if (typeof cb === "function") {
      listeners.push(cb);
      cb(systemState, cart, activeAdvisor);
    }
  }

  function notifyListeners() {
    renderFiscalFrame();
    listeners.forEach(cb => {
      try { cb(systemState, cart, activeAdvisor); } catch (e) {}
    });
  }

  function initFirebaseImmediate() {
    if (window.firebase && window.firebase.initializeApp) {
      if (!window.firebase.apps.length) {
        window.firebase.initializeApp(FIREBASE_CONFIG);
      }
      if (!db) {
        db = window.firebase.database();
        db.ref("fito_unified_state").on("value", snap => {
          const val = snap.val();
          if (val && typeof val === "object") {
            isApplyingRemoteSnapshot = true;
            try {
              applyStateMerge(val);
              saveLocalStateOnly();
              resolveAdvisorFromUrl();
              notifyListeners();
            } finally {
              isApplyingRemoteSnapshot = false;
            }
          }
        });
      }
    }
  }

  function init() {
    registerOfflineServiceWorker();
    loadLocalCache();
    initFirebaseImmediate();
    if (isInitialized) return;
    isInitialized = true;

    resolveAdvisorFromUrl();
    if (!systemState.perfumes.length && !systemState.multirrubro.length && !systemState.bottles.length) {
      seedFullEcosystemDemo(true);
    }
    renderFiscalFrame();

    window.addEventListener("online", () => {
      flushOfflineQueue();
      fetchOfficialBcvRate(false);
    });

    setTimeout(() => {
      if (navigator.onLine) {
        flushOfflineQueue();
        fetchOfficialBcvRate(false);
      }
    }, 1500);

    window.addEventListener("blur", () => {
      setTimeout(() => {
        const active = document.activeElement;
        if (active && active.tagName === "IFRAME") {
          const box = active.closest("[id^='videoContainer']");
          silenceAllMedia(box ? box.id : "");
        }
      }, 60);
    });
  }

  initFirebaseImmediate();

  function setRouteTakeover(zoneName, pausedAgentCode, activeFlag) {
    if (!systemState.config) systemState.config = {};
    systemState.config.routeTakeover = {
      active: Boolean(activeFlag),
      zone: String(zoneName || "").trim(),
      pausedAgentCode: String(pausedAgentCode || "").trim().toUpperCase(),
      takenBy: "Misael Fuenmayor",
      updatedAt: Date.now()
    };
    persistState();
    notifyListeners();
  }

  function getRouteTakeover() {
    return (systemState.config && systemState.config.routeTakeover) || { active: false, zone: "", pausedAgentCode: "" };
  }

  function calcPerfumeCommission(opts) {
    const o = opts || {};
    const collectedUsd = Math.max(0, Number(o.collectedUsd || 0));
    const mode = o.mode || "cobrador_activo";
    const accompanying = Boolean(o.accompanying);
    const newClientsCount = Math.max(0, parseInt(o.newClientsCount || 0, 10));
    const loyalClientsCount = Math.max(0, parseInt(o.loyalClientsCount || 0, 10));
    const noArrearsBonus = Boolean(o.noArrearsBonus);
    const agentCode = String(o.agentCode || "").trim().toUpperCase();

    const takeover = getRouteTakeover();
    const isPausedByTakeover = Boolean(
      takeover.active &&
      agentCode &&
      takeover.pausedAgentCode === agentCode &&
      (!takeover.zone || !o.zone || String(o.zone).toLowerCase().includes(String(takeover.zone).toLowerCase()))
    );

    if (mode === "apertura_con_cobrador" || mode === "apertura_sin_cobrador") {
      const openerCommissionUsd = Number((collectedUsd * 0.20).toFixed(2));
      const openerViaticosUsd = Number((collectedUsd * 0.02).toFixed(2));
      const openerTotalUsd = Number((openerCommissionUsd + openerViaticosUsd).toFixed(2));
      const collectorAccompUsd = (accompanying && !isPausedByTakeover) ? Number((collectedUsd * 0.08).toFixed(2)) : 0;
      const totalDistributedUsd = Number((openerTotalUsd + collectorAccompUsd).toFixed(2));
      return {
        mode,
        isPausedByTakeover,
        openerCommissionUsd,
        openerViaticosUsd,
        openerTotalUsd,
        collectorAccompUsd,
        totalDistributedUsd
      };
    }

    if (isPausedByTakeover) {
      return {
        mode: "cobrador_activo",
        isPausedByTakeover: true,
        baseCommissionUsd: 0,
        newClientBonusUsd: 0,
        loyaltyBonusUsd: 0,
        totalCollectorUsd: 0
      };
    }

    const baseCommissionUsd = Number((collectedUsd * 0.20).toFixed(2));
    const newClientBonusUsd = Number((collectedUsd * (0.02 * newClientsCount)).toFixed(2));
    const loyaltyRatePerClient = noArrearsBonus ? 0.03 : 0.02;
    const loyaltyBonusUsd = Number((collectedUsd * (loyaltyRatePerClient * loyalClientsCount)).toFixed(2));
    const totalCollectorUsd = Number((baseCommissionUsd + newClientBonusUsd + loyaltyBonusUsd).toFixed(2));

    return {
      mode: "cobrador_activo",
      isPausedByTakeover: false,
      baseCommissionUsd,
      newClientBonusUsd,
      loyaltyBonusUsd,
      loyaltyRatePct: loyaltyRatePerClient * 100,
      totalCollectorUsd
    };
  }

  function assignPhysicalStock(itemName, qtyUnits, targetZoneOrAlly, notesText) {
    if (!systemState.movementLog) systemState.movementLog = [];
    const entry = {
      id: "ASIG-" + Date.now().toString().slice(-6),
      type: "asignacion_mercancia_fisica",
      itemName: String(itemName || "").trim(),
      qtyUnits: Number(qtyUnits || 0),
      target: String(targetZoneOrAlly || "").trim(),
      notes: String(notesText || "").trim(),
      by: "Misael Fuenmayor",
      date: new Date().toLocaleString("es-VE"),
      timestamp: Date.now()
    };
    systemState.movementLog.unshift(entry);
    persistState();
    notifyListeners();
    return entry;
  }

  function calcProtectedSalePrice(baseOrCostUsd, marginPct = 20, includeTaxOnTop = true) {
    const base = Math.max(0, Number(baseOrCostUsd || 0));
    const pct = Math.max(0, Number(marginPct || 0));
    const taxPct = Number((systemState.config && systemState.config.seniatTaxPct !== undefined) ? systemState.config.seniatTaxPct : 16.5);
    const subtotalConMargen = Number((base * (1 + pct / 100)).toFixed(2));
    const impuestoUsd = includeTaxOnTop ? Number((subtotalConMargen * (taxPct / 100)).toFixed(2)) : 0;
    const precioFinalClienteUsd = Number((subtotalConMargen + impuestoUsd).toFixed(2));
    const bcv = Number((systemState.config && systemState.config.bcvRate) || 1000);
    return {
      baseUsd: base,
      marginPct: pct,
      taxPct,
      subtotalUsd: subtotalConMargen,
      impuestoUsd,
      precioFinalClienteUsd,
      precioFinalClienteBs: Number((precioFinalClienteUsd * bcv).toFixed(2))
    };
  }

  function ensureEcosystemNodes() {
    if (!systemState.config) systemState.config = {};
    if (!Array.isArray(systemState.config.customRubros)) {
      systemState.config.customRubros = ["Perfumería", "Fitocosmética", "Alimentos", "Variedades", "Motos", "Bicicletas", "Electrodomésticos"];
    }
    if (!Array.isArray(systemState.formulas)) systemState.formulas = [];
    if (!Array.isArray(systemState.taskDeliveries)) systemState.taskDeliveries = [];
    if (!Array.isArray(systemState.collections)) systemState.collections = [];
    if (!Array.isArray(systemState.fitocuotasClients)) systemState.fitocuotasClients = [];
    if (!Array.isArray(systemState.fitocuotasPlans)) systemState.fitocuotasPlans = [];
    if (!Array.isArray(systemState.pendingPerfumeBatches)) systemState.pendingPerfumeBatches = [];
    return systemState.config.customRubros;
  }

  function addCustomRubro(rubroName) {
    const clean = String(rubroName || "").trim();
    if (!clean) return false;
    const rubros = ensureEcosystemNodes();
    if (!rubros.some(r => String(r).toLowerCase() === clean.toLowerCase())) {
      rubros.push(clean);
      if (!systemState.config.margins) systemState.config.margins = {};
      if (!systemState.config.margins[clean]) {
        systemState.config.margins[clean] = { retail: 80, wholesale: 40 };
      }
      persistState();
      notifyListeners();
    }
    return true;
  }

  function evaluateDecisionAlarm(opts) {
    const o = opts || {};
    const costUsd = Math.max(0, Number(o.costUsd || 0));
    const marginPct = Number(o.marginPct);
    const dept = String(o.dept || "Variedades");
    const isSupplier = Boolean(o.isSupplier);
    const taxPct = Number((systemState.config && systemState.config.seniatTaxPct !== undefined) ? systemState.config.seniatTaxPct : 16.5);
    const marginsDept = (systemState.config && systemState.config.margins && systemState.config.margins[dept]) || { retail: 100, wholesale: 50 };
    const refPct = Number(marginsDept.retail || 100);

    const pctVal = Number.isFinite(marginPct) ? marginPct : refPct;
    const salePriceUsd = Number((costUsd * (1 + Math.max(0, pctVal) / 100)).toFixed(2));
    const grossMarginUsd = Math.max(0, Number((salePriceUsd - costUsd).toFixed(2)));
    const seniatReserveUsd = Number((grossMarginUsd * (taxPct / 100)).toFixed(2));
    const netAfterTaxUsd = Math.max(0, Number((grossMarginUsd - seniatReserveUsd).toFixed(2)));
    const split = calcSeniatSplit(salePriceUsd, costUsd, 20, taxPct);

    const alarms = [];
    let level = "ok";

    if (costUsd <= 0) {
      alarms.push("Indica un costo base mayor a $0.00 para evaluar rentabilidad real.");
      level = "warn";
    }
    if (pctVal < 0) {
      alarms.push("🚫 Decisión de alto riesgo: un porcentaje negativo vende por debajo del costo y genera pérdida directa.");
      level = "block";
    } else if (pctVal < 15) {
      alarms.push(`⚠️ Alerta de margen estrecho (${pctVal}%): tras reservar ${taxPct}% SENIAT ($${seniatReserveUsd.toFixed(2)}), tu utilidad neta queda en $${netAfterTaxUsd.toFixed(2)}.`);
      level = "warn";
    } else if (pctVal > refPct * 1.6 && pctVal > 120) {
      alarms.push(`⚠️ Alerta de competitividad: ${pctVal}% supera ampliamente la referencia del rubro (${refPct}%) y puede frenar la rotación.`);
      if (level !== "block") level = "warn";
    }

    if (isSupplier && !split.aptoParaComisionistas && costUsd > 0) {
      alarms.push(`⚠️ Stock de proveedor: el remanente neto ($${split.remanenteNetoRepartibleUsd.toFixed(2)}) es ajustado para pagar comisiones a vendedores; evalúa subir el % o vender en combo.`);
      if (level === "ok") level = "warn";
    }

    return {
      level,
      pctVal,
      refPct,
      salePriceUsd,
      grossMarginUsd,
      seniatReserveUsd,
      netAfterTaxUsd,
      aptoParaComisionistas: split.aptoParaComisionistas,
      alarms
    };
  }

  function saveLabFormula(formulaObj) {
    ensureEcosystemNodes();
    const f = formulaObj || {};
    const normalizedIngredients = Array.isArray(f.ingredients)
      ? f.ingredients.map(ing => {
          if (typeof ing === "string") return { name: ing, qtyPerUnit: 1, unit: "gr", warehouseKey: "rawMaterials" };
          return {
            materialId: ing.materialId || "",
            warehouseKey: ing.warehouseKey || "rawMaterials",
            name: String(ing.name || "").trim(),
            qtyPerUnit: Number(ing.qtyPerUnit || 0),
            unit: ing.unit || "gr"
          };
        }).filter(x => x.name && x.qtyPerUnit > 0)
      : [];

    const entry = {
      id: f.id || ("FOR-" + Date.now().toString().slice(-6)),
      name: String(f.name || "").trim(),
      dept: f.dept || "Fitocosmética",
      purityPct: Number(f.purityPct || 100),
      volumeMl: Number(f.volumeMl || 30),
      ingredients: normalizedIngredients,
      notes: String(f.notes || "").trim(),
      img: normalizeImageUrl(f.img || ""),
      isDemo: Boolean(f.isDemo),
      updatedAt: new Date().toLocaleString("es-VE")
    };
    const idx = systemState.formulas.findIndex(x => x && String(x.id) === String(entry.id));
    if (idx !== -1) systemState.formulas[idx] = { ...systemState.formulas[idx], ...entry };
    else systemState.formulas.unshift(entry);
    persistState();
    notifyListeners();
    return entry;
  }

  function upsertWarehouseRecord(warehouseKey, recordObj) {
    const allowed = ["rawMaterials", "perfumes", "bottles", "multirrubro", "supplierStock"];
    const target = allowed.includes(warehouseKey) ? warehouseKey : "multirrubro";
    if (!Array.isArray(systemState[target])) systemState[target] = [];

    const r = recordObj || {};
    const qtyNum = Number(r.stock ?? r.qty ?? r.stockMl ?? 0);
    const costNum = Number(r.costUsdt ?? r.cost ?? r.lotCost ?? r.costLot ?? 0);
    const pctNum = (r.customRetailPct !== undefined && r.customRetailPct !== "") ? Number(r.customRetailPct) : "";
    const comNum = (r.comisionPct !== undefined && r.comisionPct !== "") ? Number(r.comisionPct) : "";

    const entry = {
      ...r,
      id: r.id || (target.slice(0, 3) + "_" + Date.now().toString().slice(-6)),
      name: String(r.name || "").trim(),
      dept: r.dept || r.category || r.rubro || "Variedades",
      category: r.category || r.dept || r.rubro || "Variedades",
      rubro: r.rubro || r.dept || r.category || "Variedades",
      stock: qtyNum,
      costUsdt: costNum,
      cost: costNum,
      customRetailPct: pctNum,
      comisionPct: comNum,
      img: normalizeImageUrl(r.img || ""),
      desc: String(r.desc || r.notes || "").trim(),
      isDemo: Boolean(r.isDemo),
      updatedAt: new Date().toLocaleString("es-VE")
    };

    if (target === "perfumes") {
      entry.stockMl = Number(r.stockMl ?? qtyNum);
      entry.stock = entry.stockMl;
      entry.costLot = Number(r.costLot ?? costNum);
      entry.cost = entry.costLot;
      entry.gender = r.gender || "Unisex";
      entry.notes = r.notes || entry.desc || "Fragancia concentrada";
    } else if (target === "rawMaterials") {
      entry.qty = Number(r.qty ?? qtyNum);
      entry.stock = entry.qty;
      entry.lotCost = Number(r.lotCost ?? costNum);
      entry.cost = entry.lotCost;
      entry.unit = r.unit || "und";
    } else if (target === "bottles") {
      entry.ml = Number(r.ml ?? 30);
    }

    const idx = systemState[target].findIndex(x => x && String(x.id) === String(entry.id));
    if (idx !== -1) systemState[target][idx] = { ...systemState[target][idx], ...entry };
    else systemState[target].unshift(entry);

    persistState();
    notifyListeners();
    return entry;
  }

  function deleteWarehouseRecord(warehouseKey, recordId) {
    const allowed = ["rawMaterials", "perfumes", "bottles", "multirrubro", "supplierStock", "formulas"];
    const target = allowed.includes(warehouseKey) ? warehouseKey : "multirrubro";
    if (!Array.isArray(systemState[target])) return false;
    systemState[target] = systemState[target].filter(x => x && String(x.id) !== String(recordId));
    persistState();
    notifyListeners();
    return true;
  }

  function registerTaskDelivery(deliveryObj) {
    ensureEcosystemNodes();
    const d = deliveryObj || {};
    const entry = {
      id: d.id || ("ENT-" + Date.now().toString().slice(-6)),
      moduleId: d.moduleId || "general",
      moduleName: d.moduleName || "Operación",
      assignedTo: String(d.assignedTo || "").trim(),
      keyCode: String(d.keyCode || "").trim(),
      taskSummary: String(d.taskSummary || "").trim(),
      deliverableLinkOrNote: String(d.deliverableLinkOrNote || "").trim(),
      amountUsd: Number(d.amountUsd || 0),
      status: d.status || "entregado_pendiente_conformidad",
      conformityNote: String(d.conformityNote || "").trim(),
      isDemo: Boolean(d.isDemo),
      createdAt: new Date().toLocaleString("es-VE"),
      confirmedAt: d.status === "recibi_conforme" ? new Date().toLocaleString("es-VE") : ""
    };
    systemState.taskDeliveries.unshift(entry);
    persistState();
    notifyListeners();
    return entry;
  }

  function markTaskConformity(deliveryId, noteText = "") {
    ensureEcosystemNodes();
    const idx = systemState.taskDeliveries.findIndex(x => x && String(x.id) === String(deliveryId));
    if (idx === -1) return false;
    systemState.taskDeliveries[idx].status = "recibi_conforme";
    systemState.taskDeliveries[idx].conformityNote = noteText || systemState.taskDeliveries[idx].conformityNote || "Recibí conforme validado";
    systemState.taskDeliveries[idx].confirmedAt = new Date().toLocaleString("es-VE");
    persistState();
    notifyListeners();
    return true;
  }

  function seedFullEcosystemDemo(silent = false) {
    ensureEcosystemNodes();
    if (!systemState.config.fiscal) systemState.config.fiscal = {};
    systemState.config.fiscal.modoPrelanzamiento = true;
    systemState.config.fiscal.bannerTexto = "MODO DEMOSTRACIÓN INTERACTIVA Y PRELANZAMIENTO — Los productos, precios, clientes y movimientos marcados como [DEMO] son ilustrativos para explorar la plataforma";

    if (!systemState.config.videoHome) systemState.config.videoHome = "https://www.youtube.com/watch?v=M7lc1UVf-VE";
    if (!systemState.config.videoLayering) systemState.config.videoLayering = "https://www.youtube.com/watch?v=M7lc1UVf-VE";
    if (!systemState.config.videoAgencia) systemState.config.videoAgencia = "https://www.youtube.com/watch?v=M7lc1UVf-VE";

    const demoPerfumes = [
      { id: "demo_perf_1", name: "[DEMO] Cedro Dorado & Ámbar", gender: "Caballero", notes: "Cedro, ámbar, especias cálidas", stockMl: 800, stock: 800, costLot: 35, cost: 35, costUsdt: 35, rawCostPerMl: 0.035, isDemo: true, img: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80" },
      { id: "demo_perf_2", name: "[DEMO] Jazmín Botánico & Vainilla", gender: "Dama", notes: "Jazmín blanco, vainilla suave, almizcle", stockMl: 800, stock: 800, costLot: 32, cost: 32, costUsdt: 32, rawCostPerMl: 0.032, isDemo: true, img: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=600&q=80" },
      { id: "demo_perf_3", name: "[DEMO] Cítrico Neroli & Vetiver", gender: "Unisex", notes: "Neroli, bergamota, vetiver limpio", stockMl: 750, stock: 750, costLot: 30, cost: 30, costUsdt: 30, rawCostPerMl: 0.03, isDemo: true, img: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=600&q=80" },
      { id: "demo_perf_4", name: "[DEMO] Oud Real & Cuero Dulce", gender: "Caballero", notes: "Oud intenso, cuero suave, cardamomo", stockMl: 600, stock: 600, costLot: 38, cost: 38, costUsdt: 38, rawCostPerMl: 0.038, isDemo: true, img: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=600&q=80" }
    ];

    const demoBottles = [
      { id: "demo_bot_1", name: "[DEMO] Frasco Cilíndrico Vidrio 30ml", ml: 30, cost: 1.2, costUsdt: 1.2, stock: 60, isDemo: true, img: "https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=500&q=80" },
      { id: "demo_bot_2", name: "[DEMO] Frasco Luxury Atomizador 50ml", ml: 50, cost: 1.8, costUsdt: 1.8, stock: 40, isDemo: true, img: "https://images.unsplash.com/photo-1588405740880-dd54927cf23c?auto=format&fit=crop&w=500&q=80" },
      { id: "demo_bot_3", name: "[DEMO] Roll-On Bolsillo 5ml", ml: 5, cost: 0.45, costUsdt: 0.45, stock: 120, isDemo: true, img: "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=500&q=80" }
    ];

    const demoRaw = [
      { id: "demo_raw_1", name: "[DEMO] Extracto HG Caléndula & Árnica", rubro: "Fitocosmética", unit: "ml", qty: 1000, stock: 1000, lotCost: 18, cost: 18, costUsdt: 18, isDemo: true, img: "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=500&q=80" },
      { id: "demo_raw_2", name: "[DEMO] Perfumol Vehículo Base", rubro: "Perfumería", unit: "lt", qty: 10, stock: 10, lotCost: 22, cost: 22, costUsdt: 22, isDemo: true, img: "https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=500&q=80" },
      { id: "demo_raw_3", name: "[DEMO] Aceite Esencial Rosa Mosqueta", rubro: "Fitocosmética", unit: "ml", qty: 500, stock: 500, lotCost: 25, cost: 25, costUsdt: 25, isDemo: true, img: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=500&q=80" }
    ];

    const demoMulti = [
      { id: "demo_multi_fito1", name: "[DEMO] Crema Bio-Regeneradora Rosa Mosqueta 30ml", dept: "Fitocosmética", category: "Fitocosmética", costUsdt: 3.5, cost: 3.5, customRetailPct: 120, stock: 25, desc: "Demostración de ficha botánica con foto ampliable.", isDemo: true, img: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80" },
      { id: "demo_multi_fito2", name: "[DEMO] Sérum Capilar Proteína de Seda", dept: "Fitocosmética", category: "Fitocosmética", costUsdt: 4.0, cost: 4.0, customRetailPct: 110, stock: 20, desc: "Demostración línea capilar natural.", isDemo: true, img: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80" },
      { id: "demo_multi_alim1", name: "[DEMO] Yogurt Artesanal Fresa Natural 16oz", dept: "Alimentos", category: "Alimentos", costUsdt: 2.0, cost: 2.0, customRetailPct: 90, stock: 30, desc: "Demostración de alimento artesanal con cadena de frío.", isDemo: true, img: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=600&q=80" },
      { id: "demo_multi_alim2", name: "[DEMO] Quesillo Artesanal Caramelo", dept: "Alimentos", category: "Alimentos", costUsdt: 2.5, cost: 2.5, customRetailPct: 95, stock: 15, desc: "Demostración de postre artesanal fresco bajo pedido.", isDemo: true, img: "https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=600&q=80" },
      { id: "demo_multi_moto", name: "[DEMO] Moto Urbana 150cc (Catálogo Demo)", dept: "Motos", category: "Motos", costUsdt: 920, cost: 920, customRetailPct: 25, stock: 4, desc: "Demostración de rubro independiente nuevo en almacén.", isDemo: true, img: "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=600&q=80" },
      { id: "demo_multi_bici", name: "[DEMO] Bicicleta Montañera Rin 29", dept: "Bicicletas", category: "Bicicletas", costUsdt: 180, cost: 180, customRetailPct: 45, stock: 8, desc: "Demostración de movilidad deportiva en variedades.", isDemo: true, img: "https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?auto=format&fit=crop&w=600&q=80" }
    ];

    const demoSup = [
      { id: "demo_sup_nev", name: "[DEMO] Nevera Ejecutiva 10 Pies (Proveedor Aliado)", dept: "Electrodomésticos", category: "Electrodomésticos", supplier: "Distribuidora Aliada Demo", costUsdt: 260, cost: 260, customRetailPct: 30, comisionPct: 20, stock: 6, desc: "Demostración de stock de proveedor tercero con foto ampliable.", isDemo: true, img: "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=600&q=80" },
      { id: "demo_sup_hog", name: "[DEMO] Set Organizador Hogar Multifunción", dept: "Variedades", category: "Variedades", supplier: "Aliado Hogar Demo", costUsdt: 6.5, cost: 6.5, customRetailPct: 65, comisionPct: 20, stock: 20, desc: "Demostración de mercancía de aliado comercial.", isDemo: true, img: "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=600&q=80" }
    ];

    const demoFcPlans = [
      { id: "demo_fc_1", name: "[DEMO] Combo 3 Perfumes 30ml al 70%", rubro: "Perfumería", installments: 4, frequency: "Semanal", totalUsd: 36, deliveryInstallment: 2, available: true, isDemo: true, img: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=500&q=80" },
      { id: "demo_fc_2", name: "[DEMO] Bicicleta Montañera Rin 29 (Plan Cuotas)", rubro: "Bicicletas", installments: 6, frequency: "Quincenal", totalUsd: 300, deliveryInstallment: 3, available: true, isDemo: true, img: "https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?auto=format&fit=crop&w=500&q=80" },
      { id: "demo_fc_3", name: "[DEMO] Nevera Ejecutiva (Apartado FitoCuotas)", rubro: "Electrodomésticos", installments: 8, frequency: "Quincenal", totalUsd: 420, deliveryInstallment: 4, available: true, isDemo: true, img: "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=500&q=80" }
    ];

    const demoFormulas = [
      {
        id: "demo_for_1",
        name: "[DEMO] Crema Bio-Regeneradora Rosa Mosqueta 30ml",
        dept: "Fitocosmética",
        purityPct: 100,
        volumeMl: 30,
        ingredients: [
          { materialId: "demo_raw_3", warehouseKey: "rawMaterials", name: "[DEMO] Aceite Esencial Rosa Mosqueta", qtyPerUnit: 1.5, unit: "ml" },
          { materialId: "demo_raw_1", warehouseKey: "rawMaterials", name: "[DEMO] Extracto HG Caléndula & Árnica", qtyPerUnit: 1.5, unit: "ml" }
        ],
        notes: "Fórmula predeterminada de laboratorio",
        isDemo: true,
        img: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80"
      }
    ];

    const demoClients = [
      { id: "DEMO-CLI-01", name: "[DEMO] Carmen Rodríguez (Cliente Prueba)", cedula: "V-15000001", phone: "584120000001", zone: "Ocumare Centro", planName: "[DEMO] Combo 3 Perfumes", totalUsd: 36, paidUsd: 18, totalInstallments: 4, paidInstallments: 2, agentCode: "FITO-DEMO", agentName: "Aliado Demostración", isDemo: true, createdAt: "Demo Sistema" }
    ];

    const demoCollections = [
      { id: "DEMO-REC-01", date: "Demostración", timestamp: Date.now(), clientId: "DEMO-CLI-01", clientName: "[DEMO] Carmen Rodríguez", clientPhone: "584120000001", zone: "Ocumare Centro", amountUsd: 18, commissionUsd: 3.6, balanceAfterUsd: 18, agentCode: "FITO-DEMO", agentName: "Aliado Demostración", isDemo: true }
    ];

    const demoDeliveries = [
      { id: "DEMO-ENT-01", moduleId: "contabilidad", moduleName: "Contabilidad y SENIAT", assignedTo: "Contador SENIAT [DEMO]", taskSummary: "[DEMO] Conciliación de margen proveedores e IGTF", deliverableLinkOrNote: "Acta de revisión demostrativa", amountUsd: 25, status: "entregado_pendiente_conformidad", isDemo: true, createdAt: "Demo Sistema" },
      { id: "DEMO-ENT-02", moduleId: "redes", moduleName: "Agencia Digital & IA", assignedTo: "Especialista Web/IA [DEMO]", taskSummary: "[DEMO] Renderizado de catálogo de motos y bienes raíces", deliverableLinkOrNote: "Muestra en sala Agencia IA", amountUsd: 30, status: "recibi_conforme", conformityNote: "Recibí conforme [DEMO]", isDemo: true, createdAt: "Demo Sistema", confirmedAt: "Demo Sistema" }
    ];

    if (!systemState.construccion_inmobiliaria) systemState.construccion_inmobiliaria = { entidadOperadora: {}, inmueblesVehiculos: [] };
    if (!Array.isArray(systemState.construccion_inmobiliaria.inmueblesVehiculos)) systemState.construccion_inmobiliaria.inmueblesVehiculos = [];
    const demoAssets = [
      { id: "demo_ca_1", tipo: "Inmueble", titulo: "[DEMO] Quinta Familiar con Jardín y Estacionamiento", ubicacion: "Ocumare del Tuy", precioUsd: 48000, descripcion: "Demostración de ficha inmobiliaria con foto ampliable.", disponible: true, isDemo: true, img: "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=700&q=80" },
      { id: "demo_ca_2", tipo: "Vehiculo", titulo: "[DEMO] Vehículo Sedán Ejecutivo", ubicacion: "Miranda / Caracas", precioUsd: 9500, descripcion: "Demostración de activo vehicular en vitrina C.A.", disponible: true, isDemo: true, img: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=700&q=80" }
    ];

    const mergeById = (arr, demos) => {
      const base = Array.isArray(arr) ? arr.filter(Boolean) : [];
      demos.forEach(d => {
        if (!base.some(x => x && String(x.id) === String(d.id))) base.unshift(d);
      });
      return base;
    };

    systemState.perfumes = mergeById(systemState.perfumes, demoPerfumes);
    systemState.bottles = mergeById(systemState.bottles, demoBottles);
    systemState.rawMaterials = mergeById(systemState.rawMaterials, demoRaw);
    systemState.multirrubro = mergeById(systemState.multirrubro, demoMulti);
    systemState.supplierStock = mergeById(systemState.supplierStock, demoSup);
    systemState.fitocuotasPlans = mergeById(systemState.fitocuotasPlans, demoFcPlans);
    systemState.formulas = mergeById(systemState.formulas, demoFormulas);
    systemState.fitocuotasClients = mergeById(systemState.fitocuotasClients, demoClients);
    systemState.collections = mergeById(systemState.collections, demoCollections);
    systemState.taskDeliveries = mergeById(systemState.taskDeliveries, demoDeliveries);
    systemState.construccion_inmobiliaria.inmueblesVehiculos = mergeById(systemState.construccion_inmobiliaria.inmueblesVehiculos, demoAssets);

    persistState();
    notifyListeners();
  }

  function clearAllEcosystemDemo() {
    const stripDemo = arr => (Array.isArray(arr) ? arr.filter(Boolean).filter(x => !x.isDemo && !String(x.id || "").startsWith("demo") && !String(x.id || "").startsWith("DEMO") && !String(x.name || x.titulo || x.clientName || x.taskSummary || "").includes("[DEMO]")) : []);
    systemState.perfumes = stripDemo(systemState.perfumes);
    systemState.bottles = stripDemo(systemState.bottles);
    systemState.rawMaterials = stripDemo(systemState.rawMaterials);
    systemState.multirrubro = stripDemo(systemState.multirrubro);
    systemState.supplierStock = stripDemo(systemState.supplierStock);
    systemState.fitocuotasPlans = stripDemo(systemState.fitocuotasPlans);
    systemState.formulas = stripDemo(systemState.formulas);
    systemState.fitocuotasClients = stripDemo(systemState.fitocuotasClients);
    systemState.collections = stripDemo(systemState.collections);
    systemState.taskDeliveries = stripDemo(systemState.taskDeliveries);
    if (systemState.construccion_inmobiliaria && Array.isArray(systemState.construccion_inmobiliaria.inmueblesVehiculos)) {
      systemState.construccion_inmobiliaria.inmueblesVehiculos = stripDemo(systemState.construccion_inmobiliaria.inmueblesVehiculos);
    }
    if (systemState.config && systemState.config.fiscal) {
      systemState.config.fiscal.bannerTexto = "Sitio en etapa de prelanzamiento / Catálogo informativo — Próximamente apertura oficial";
    }
    persistState();
    notifyListeners();
  }

  function produceFromLabToMultirrubro(prodObj) {
    ensureEcosystemNodes();
    const p = prodObj || {};
    const qtyProduced = Math.max(1, Number(p.qtyProduced || 1));
    const costUsd = Math.max(0, Number(p.costUsd || 0));
    const dept = String(p.dept || "Fitocosmética").trim();
    const name = String(p.name || "").trim();
    if (!name) return null;

    if (p.rawMaterialId && Number(p.rawUsedQty || 0) > 0) {
      const usedQty = Number(p.rawUsedQty);
      const rIdx = (systemState.rawMaterials || []).findIndex(r => r && String(r.id) === String(p.rawMaterialId));
      if (rIdx !== -1) {
        const curQty = Number(systemState.rawMaterials[rIdx].qty ?? systemState.rawMaterials[rIdx].stock ?? 0);
        const nextQty = Math.max(0, Number((curQty - usedQty).toFixed(2)));
        systemState.rawMaterials[rIdx].qty = nextQty;
        systemState.rawMaterials[rIdx].stock = nextQty;
      }
    }

    const entry = upsertWarehouseRecord("multirrubro", {
      name,
      dept,
      category: dept,
      rubro: dept,
      costUsdt: costUsd,
      stock: qtyProduced,
      img: normalizeImageUrl(p.img || ""),
      desc: String(p.desc || "Elaborado en Laboratorio y enviado a Almacén Multirrubro").trim(),
      origin: "laboratorio"
    });

    if (!Array.isArray(systemState.movementLog)) systemState.movementLog = [];
    systemState.movementLog.unshift({
      id: "LAB-PROD-" + Date.now().toString().slice(-6),
      type: "elaboracion_lab_a_multirrubro",
      itemName: name,
      qtyUnits: qtyProduced,
      target: "Almacén Multirrubro (" + dept + ")",
      by: "Laboratorio",
      date: new Date().toLocaleString("es-VE"),
      timestamp: Date.now()
    });

    persistState();
    notifyListeners();
    return entry;
  }

  window.FitoCore = {
    init,
    getState: () => systemState,
    saveLocalStateOnly,
    getCart: () => cart,
    getAdvisor: () => activeAdvisor,
    getWhatsAppPhone: getActiveWhatsAppPhone,
    persistState,
    normalizeImageUrl,
    getOfflineQueue,
    enqueueOffline,
    flushOfflineQueue,
    fetchOfficialBcvRate,
    calcDepartmentPrice,
    calcSeniatSplit,
    calcProtectedSalePrice,
    formatBs,
    addToCart,
    removeFromCart,
    clearCart,
    clearActiveAdvisor,
    setRouteTakeover,
    getRouteTakeover,
    assignPhysicalStock,
    calcPerfumeCommission,
    ensureEcosystemNodes,
    addCustomRubro,
    evaluateDecisionAlarm,
    saveLabFormula,
    checkFormulaStockAvailability,
    executeFormulaBatchProduction,
    fulfillPerfumeLabBatch,
    produceFromLabToMultirrubro,
    upsertWarehouseRecord,
    deleteWarehouseRecord,
    registerTaskDelivery,
    markTaskConformity,
    seedFullEcosystemDemo,
    clearAllEcosystemDemo,
    checkoutCartWhatsApp,
    renderVideoBox,
    silenceAllMedia,
    onStateReady
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
