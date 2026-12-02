/**
 * ============================================================================
 * RUTA DESTINO EN GITHUB: js_core-fito.js
 * MOTOR CENTRAL COMPARTIDO — FITOCOSMÉTICA, PERFUMES, PRODUCTOS Y SERVICIOS AL 100%
 * Arquitectura Modular v28.0 (Firebase, BCV Automático + Manual, Carrito Global,
 * Modo Sin Internet con Service Worker + Cola Auto-Sincronizable para Aliados)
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
        bannerTexto: "Sitio en etapa de prelanzamiento / Catálogo informativo — Próximamente apertura oficial",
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
    construccion_inmobiliaria: {
      entidadOperadora: {
        razonSocial: "Compañía Anónima Aliada (En Desarrollo / Registro Mercantil en Trámite)",
        rif: "En trámite (Persona Jurídica C.A. — Independiente de la Firma Personal)",
        estadoOperativo: "en_desarrollo",
        avisoLegal: "División operada exclusivamente bajo figura de Compañía Anónima independiente, con RIF, contabilidad y cuentas bancarias propias en proceso de activación.",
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

  /**
   * Consulta la tasa oficial del BCV en tiempo real con respaldo multi-fuente
   */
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

    // Descuento de reserva fiscal SENIAT (16.5% por defecto) sobre el ingreso/margen gravable
    const reservaSeniatUsd = Number((margenBrutoIntermediacion * (taxPct / 100)).toFixed(2));
    const remanenteNetoRepartibleUsd = Math.max(0, Number((margenBrutoIntermediacion - reservaSeniatUsd).toFixed(2)));

    // Disparador de rentabilidad mínima: si el remanente neto es < $0.50 o < 10% del precio público, no soporta comisionistas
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
        bs: Number((unitUsd * qty * bcv).toFixed(2))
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

  function silenceAllMedia(exceptContainerId = "") {
    document.querySelectorAll("video").forEach(v => {
      if (!exceptContainerId || !v.closest(`#${exceptContainerId}`)) {
        try { v.pause(); } catch (e) {}
      }
    });
    document.querySelectorAll("iframe").forEach(ifr => {
      if (!exceptContainerId || !ifr.closest(`#${exceptContainerId}`)) {
        if (ifr.src && (ifr.src.includes("youtube.com") || ifr.src.includes("tiktok.com") || ifr.src.includes("instagram.com") || ifr.src.includes("facebook.com"))) {
          const src = ifr.src;
          ifr.src = "";
          ifr.src = src;
        }
      }
    });
  }

  function renderVideoBox(containerId, url, placeholderText = "Video Informativo Disponible") {
    const el = document.getElementById(containerId);
    if (!el) return;
    silenceAllMedia(containerId);
    el.innerHTML = "";

    const cleanUrl = (url || "").trim();
    if (!cleanUrl) {
      el.innerHTML = `<div class="p-6 text-center text-xs text-gray-400"><i class="fa-solid fa-film text-xl text-[#d4af37] mb-2 block"></i>${placeholderText}<br><span class="text-[11px] opacity-75">Configurable desde la Consola Gerencial</span></div>`;
      return;
    }

    if (cleanUrl.includes("youtube.com") || cleanUrl.includes("youtu.be")) {
      let vid = "";
      if (cleanUrl.includes("watch?v=")) vid = cleanUrl.split("watch?v=")[1].split("&")[0];
      else if (cleanUrl.includes("youtu.be/")) vid = cleanUrl.split("youtu.be/")[1].split("?")[0];
      else if (cleanUrl.includes("/shorts/")) vid = cleanUrl.split("/shorts/")[1].split("?")[0];
      else if (cleanUrl.includes("/embed/")) vid = cleanUrl.split("/embed/")[1].split("?")[0];
      if (vid) {
        el.innerHTML = `<iframe src="https://www.youtube.com/embed/${vid}?enablejsapi=1&playsinline=1&rel=0" class="w-full h-full" frameborder="0" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
        return;
      }
    }

    if (cleanUrl.includes("tiktok.com")) {
      const m = cleanUrl.match(/\/video\/(\d+)/);
      if (m && m[1]) {
        el.innerHTML = `<iframe src="https://www.tiktok.com/embed/v2/${m[1]}" class="w-full h-full" frameborder="0" allowfullscreen></iframe>`;
        return;
      }
    }

    el.innerHTML = `<video src="${cleanUrl}" controls playsinline preload="metadata" onplay="FitoCore.silenceAllMedia('${containerId}')" class="w-full h-full object-contain"></video>`;
  }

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
    const mode = o.mode || "cobrador_activo"; // "apertura_con_cobrador" | "apertura_sin_cobrador" | "cobrador_activo"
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

  window.FitoCore = {
    init,
    getState: () => systemState,
    saveLocalStateOnly,
    getCart: () => cart,
    getAdvisor: () => activeAdvisor,
    getWhatsAppPhone: getActiveWhatsAppPhone,
    persistState,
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
