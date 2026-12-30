const authSessionKey = "ashkana-auth-session-v1";
const pageParams = new URLSearchParams(location.search);
const testMode = pageParams.get("test") === "1";
// Preserve the requested destination before startup renderers update the URL.
const workspaceRouteStorageKey = "oimo-last-workspace-route";
const startupWorkspaceRoute = location.hash.slice(1) || sessionStorage.getItem(workspaceRouteStorageKey) || "";
if (location.hash) sessionStorage.setItem(workspaceRouteStorageKey, startupWorkspaceRoute);
window.addEventListener("hashchange", () => {
  if (location.hash) sessionStorage.setItem(workspaceRouteStorageKey, location.hash.slice(1));
});

function loadAuthSession() {
  if (testMode && pageParams.get("role") === "branch") {
    return { login: "test-branch", role: "branch", staffRole: "branch_manager", name: "Столовая №1", roleLabel: "Управляющий точки", scope: "Столовая №1 — Манаса", initials: "М1", branchId: "b1", tenantSlug: "ashkana" };
  }
  if (testMode) return { login: "test", role: "owner", name: "Тест", roleLabel: "Главный администратор", scope: "Все точки", initials: "Т" };
  try {
    const savedSession = JSON.parse(sessionStorage.getItem(authSessionKey));
    return ["owner", "branch"].includes(savedSession?.role) ? savedSession : null;
  } catch {
    return null;
  }
}

const authSession = loadAuthSession();
if (!authSession && !testMode) location.replace("/login");
const currentSession = authSession || { role: "owner", name: "Дастан", roleLabel: "Главный администратор", scope: "Все точки", initials: "ДА" };
const currentRole = currentSession.role;
const hasRole = (...roles) => roles.includes(currentRole);

window.addEventListener("pageshow", (event) => {
  if (!event.persisted || testMode) return;
  if (serverMode) { refreshServerWorkspace({ silent: false }); return; }
  let liveSession = null;
  try { liveSession = JSON.parse(sessionStorage.getItem(authSessionKey)); } catch {}
  if (!liveSession || liveSession.role !== currentRole) location.reload();
});

function signOutRevokedBranch() {
  sessionStorage.removeItem(authSessionKey);
  location.replace("/login?access=changed");
}

function checkCurrentBranchAccess() {
  if (currentRole !== "branch" || testMode) return true;
  if (serverMode) return true;
  const managedAccount = loadManagedAccounts()[currentSession.login];
  if (!managedAccount) return true;
  const revoked = managedAccount.isActive === false
    || managedAccount.branchId !== currentSession.branchId
    || Number(managedAccount.accountVersion || 1) !== Number(currentSession.accountVersion || 1);
  if (revoked) signOutRevokedBranch();
  else {
    const { password, route, ...updatedSession } = managedAccount;
    Object.assign(currentSession, updatedSession);
    sessionStorage.setItem(authSessionKey, JSON.stringify({ ...currentSession, login: currentSession.login }));
    if (document.querySelector("#sessionName")) $("#sessionName").textContent = currentSession.name;
    if (document.querySelector("#sessionInitials")) $("#sessionInitials").textContent = currentSession.initials;
    if (document.querySelector("#branchNavLabel")) $("#branchNavLabel").textContent = currentSession.scope;
    if (document.querySelector("#workspaceLabel")) $("#workspaceLabel").textContent = currentSession.scope.toLowerCase();
  }
  return !revoked;
}

const baseIngredients = [
  { id: "rice", name: "Рис лазер", category: "Крупы", unit: "кг", stock: 68, averageCost: 96, limit: 25 },
  { id: "beef", name: "Говядина", category: "Мясо", unit: "кг", stock: 32, averageCost: 520, limit: 20 },
  { id: "carrot", name: "Морковь", category: "Овощи", unit: "кг", stock: 25, averageCost: 55, limit: 10 },
  { id: "onion", name: "Лук репчатый", category: "Овощи", unit: "кг", stock: 18, averageCost: 45, limit: 10 },
  { id: "oil", name: "Масло растительное", category: "Бакалея", unit: "л", stock: 12, averageCost: 145, limit: 10 },
  { id: "salt", name: "Соль", category: "Бакалея", unit: "кг", stock: 8, averageCost: 30, limit: 3 },
  { id: "spices", name: "Специи для плова", category: "Бакалея", unit: "кг", stock: 2, averageCost: 760, limit: 1 },
  { id: "potato", name: "Картофель", category: "Овощи", unit: "кг", stock: 52, averageCost: 48, limit: 20 },
  { id: "flour", name: "Мука высший сорт", category: "Бакалея", unit: "кг", stock: 76, averageCost: 54, limit: 25 },
  { id: "chicken", name: "Курица", category: "Мясо", unit: "кг", stock: 24, averageCost: 260, limit: 15 },
  { id: "tomato", name: "Помидоры", category: "Овощи", unit: "кг", stock: 15, averageCost: 130, limit: 8 },
  { id: "tea", name: "Чай чёрный", category: "Напитки", unit: "кг", stock: 1.2, averageCost: 680, limit: 1.5 }
];

const baseRecipes = [
  { id: 201, name: "Плов праздничный", category: "Горячее", price: 230, color: "#e39a3d", yield: 380, components: [
    { ingredientId: "rice", gross: 150, net: 150 }, { ingredientId: "beef", gross: 115, net: 100 },
    { ingredientId: "carrot", gross: 82, net: 70 }, { ingredientId: "onion", gross: 35, net: 30 },
    { ingredientId: "oil", gross: 25, net: 25, measure: "мл" }, { ingredientId: "salt", gross: 3, net: 3 },
    { ingredientId: "spices", gross: 2, net: 2 }
  ]},
  { id: 203, name: "Лагман", category: "Горячее", price: 250, color: "#bd6557", yield: 450, components: [
    { ingredientId: "beef", gross: 130, net: 110 }, { ingredientId: "flour", gross: 150, net: 150 },
    { ingredientId: "onion", gross: 45, net: 40 }, { ingredientId: "tomato", gross: 90, net: 80 },
    { ingredientId: "oil", gross: 18, net: 18, measure: "мл" }, { ingredientId: "spices", gross: 2, net: 2 }
  ]},
  { id: 101, name: "Шорпо с говядиной", category: "Первые", price: 210, color: "#62a56f", yield: 420, components: [
    { ingredientId: "beef", gross: 120, net: 100 }, { ingredientId: "potato", gross: 150, net: 125 },
    { ingredientId: "carrot", gross: 35, net: 30 }, { ingredientId: "onion", gross: 30, net: 26 },
    { ingredientId: "salt", gross: 3, net: 3 }, { ingredientId: "spices", gross: 1, net: 1 }
  ]},
  { id: 205, name: "Курица запечённая", category: "Горячее", price: 180, color: "#cc7c58", yield: 210, components: [
    { ingredientId: "chicken", gross: 260, net: 200 }, { ingredientId: "oil", gross: 7, net: 7, measure: "мл" },
    { ingredientId: "salt", gross: 3, net: 3 }, { ingredientId: "spices", gross: 2, net: 2 }
  ]},
  { id: 401, name: "Салат Ачичук", category: "Салаты", price: 85, color: "#4e9b8d", yield: 160, components: [
    { ingredientId: "tomato", gross: 130, net: 120 }, { ingredientId: "onion", gross: 45, net: 38 },
    { ingredientId: "salt", gross: 2, net: 2 }
  ]}
];

const baseProducts = [
  { id: "p-1", name: "Вода 0,5 л", category: "Напитки", barcode: "4860001123456", averageCost: 28, price: 40, stock: 86, unit: "шт", limit: 20 },
  { id: "p-2", name: "Coca-Cola 0,5 л", category: "Напитки", barcode: "5449000054227", averageCost: 52, price: 80, stock: 48, unit: "шт", limit: 12 },
  { id: "p-3", name: "Сок яблочный 0,2 л", category: "Напитки", barcode: "4860012345678", averageCost: 36, price: 60, stock: 34, unit: "шт", limit: 10 },
  { id: "p-4", name: "Шоколад молочный", category: "Сладости", barcode: "4607065000781", averageCost: 45, price: 70, stock: 22, unit: "шт", limit: 8 },
  { id: "p-5", name: "Салфетки влажные", category: "Дополнительно", barcode: "4860098765432", averageCost: 12, price: 20, stock: 120, unit: "шт", limit: 25 }
];

const basePreparations = [
  { id: "pf-1", name: "Тесто для лагмана", category: "Заготовки кухни", station: "Кухня", yield: 1000, cost: 62, usedIn: "Лагман" },
  { id: "pf-2", name: "Бульон говяжий", category: "Заготовки кухни", station: "Кухня", yield: 5000, cost: 310, usedIn: "Шорпо, супы" },
  { id: "pf-3", name: "Заправка для салата", category: "Холодный цех", station: "Холодный цех", yield: 800, cost: 145, usedIn: "Салаты" }
];

const baseStations = [
  { name: "Кухня", warehouse: "Склад точки Манаса", recipes: 4, destination: "Экран кухни №1" },
  { name: "Холодный цех", warehouse: "Склад точки Манаса", recipes: 1, destination: "Принтер холодного цеха" },
  { name: "Бар", warehouse: "Склад точки Манаса", recipes: 0, destination: "Без печати" }
];

const branchesKey = "ashkana-branches-v1";
const accessAccountsKey = "ashkana-access-accounts-v1";
const baseBranches = [
  { id: "b1", number: 1, short: "Манаса", name: "Столовая №1 — Манаса", address: "Бишкек, ул. Манаса", phone: "", managerName: "Управляющий точки", login: "manasa", status: "active", route: "Поставщики → Манаса" }
];
let branches = loadBranches();

const baseSuppliers = [
  { id: "supplier-frunze", name: "Фрунзе Маркет", inn: "", contact: "Отдел поставок", phone: "+996 555 120 120", email: "", address: "Бишкек", comment: "", status: "active", locations: ["b1"] },
  { id: "supplier-alamedin", name: "Аламедин Агро", inn: "", contact: "Бакыт", phone: "+996 700 240 240", email: "", address: "Бишкек, Аламединский рынок", comment: "Овощи и бакалея", status: "active", locations: ["b1"] },
  { id: "supplier-meat", name: "Мясной двор", inn: "", contact: "Отдел продаж", phone: "+996 777 310 310", email: "", address: "Бишкек", comment: "Мясная продукция", status: "active", locations: ["b1"] }
];

const stateKey = "ashkana-admin-ingredients-v1";
const recipesKey = "ashkana-admin-recipes-v1";
const preparationsKey = "ashkana-admin-preparations-v1";
const productsKey = "ashkana-admin-products-v1";
const menuCategoriesKey = "ashkana-menu-categories-v1";
const recipeCategoriesKey = "ashkana-recipe-categories-v1";
const productCategoriesKey = "ashkana-product-categories-v1";
const ingredientCategoriesKey = "ashkana-ingredient-categories-v1";
const stationsKey = "ashkana-stations-v1";
const documentsKey = "ashkana-stock-documents-v1";
const logisticsKey = "ashkana-production-logistics-v3";
const suppliersKey = "ashkana-stock-suppliers-v1";
const financeKey = "ashkana-finance-v1";
const notificationReadKey = `ashkana-notifications-read-v1-${currentSession.login || currentRole}`;
const categoryPalette = ["#e39a3d", "#62a56f", "#4e9b8d", "#5b8fbd", "#bd6557", "#7b69d4"];
const $ = (selector) => document.querySelector(selector);
let companyCurrency = "KGS";
let companyGeneralSettings = {};
const money = (value) => window.CompanySettings.currency(value, companyCurrency);
const decimal = (value, digits = 1) => Number(value).toLocaleString("ru-RU", { maximumFractionDigits: digits });
const pluralRu = (value, one, few, many) => {
  const number = Math.abs(Number(value)) % 100;
  const last = number % 10;
  if (number > 10 && number < 20) return many;
  if (last === 1) return one;
  if (last > 1 && last < 5) return few;
  return many;
};
let ingredients = loadIngredients();
let recipes = loadRecipes();
let preparations = loadPreparations();
let products = loadProducts();
let modifierSets = [];
let menuCategories = loadMenuCategories();
let recipeCategories = loadScopedCategories(recipeCategoriesKey, recipes);
let productCategories = loadScopedCategories(productCategoriesKey, products);
let ingredientCategories = loadIngredientCategories();
let ingredientCategoryCovers = (()=>{try{return JSON.parse(localStorage.getItem("oimo-ingredient-category-covers") || "{}");}catch{return {};}})();
let stations = loadStations();
let stockDocuments = loadDocuments();
let logisticsState = loadLogisticsState();
let suppliers = loadSuppliers();
let financeState = loadFinanceState();
let currentRecipeId = null;
let currentPreparationId = null;
let editingRecipeId = null;
let editingPreparationId = null;
let editingCategoryKind = null;
let editingCategoryName = null;
let editingStationName = null;
let editingIngredientId = null;
let editingProductId = null;
let pendingCatalogDelete = null;
let editingSupplierId = null;
let editingPackingId = null;
let supplierReturnToSupply = false;
let editingBranchId = null;
let branchLoginEdited = false;
let lastBranchAccessText = "";
let employees = [];
let posRegisters = [];
let posShifts = [];
let editingRegisterId = null;
let lastRegisterAccessText = "";
let editingEmployeeId = null;
let pendingEmployeeDeleteId = null;
let deletingEmployee = false;
let employeeDeleteTrigger = null;
let employeeLoginEdited = false;
let lastEmployeeAccessText = "";
let recipeDraftComponents = [];
let preparationDraftComponents = [];
let requestDraftItems = [];
let supplyDraftItems = [];
let supplyDraftPayments = [];
let editingSupplyId = null;
let supplyEditRequestSignature = "";
let supplyEditRequestId = "";
let directOrderDraftItems = [];
let pointTransferDraftItems = [];
let currentReceivingId = null;
let currentDirectReceivingId = null;
let currentDirectSendId = null;
let currentPointTransferReceivingId = null;
let currentInventoryId = null;
let currentServingBatchId = null;
let currentServingCloseId = null;
let stockDisplayScope = "branch";
let pendingOwnerObjectScope = branches[0]?.id || "b1";
let readNotificationIds = loadReadNotificationIds();
let activeDocumentFilterTab = null;
let activeAnalyticsTab = "sales";
let activeFinanceTab = "pnl";
let financeFiltersInitialized = false;
let editingFinanceAccountId = null;
let editingFinanceCategoryId = null;
let reportFiltersInitialized = false;
let serverMode = false;
let serverSales = [];
let workspaceVersion = 0;
let workspaceRefreshTimer = null;
let serverWorkspaceState = null;
const catalogSavesInProgress = new Set();
const catalogEditRevisions = {recipe:null,preparation:null,ingredient:null,product:null,supplier:null,category:null};
const catalogNewIds = {};

function recoverCatalogGroups(rows) {
  const result = rows.map(row=>({...row}));
  const identities = new Set(result.map(row=>String(row.id))), groups = new Map();
  for(const row of result) {
    if(row.parentId == null || identities.has(String(row.parentId)))continue;
    const key=String(row.parentId);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(row);
  }
  for(const members of groups.values()) {
    const root=[...members].sort((a,b)=>Number(a.is_active===false)-Number(b.is_active===false)||(String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0))[0];
    members.forEach(row=>row.parentId=row===root?null:root.id);
  }
  return result;
}

function hydrateServerWorkspace(response) {
  const state = response?.state;
  if (!state) return false;
  serverWorkspaceState = state;
  document.body.dataset.serviceMode = state.serviceMode || "canteen";
  workspaceVersion = Number(response.version || workspaceVersion || 0);
  branches = Array.isArray(state.branches) ? state.branches : [];
  suppliers = Array.isArray(state.suppliers) ? state.suppliers : [];
  ingredients = Array.isArray(state.ingredients) ? state.ingredients : [];
  recipes = recoverCatalogGroups(Array.isArray(state.recipes) ? state.recipes : []);
  products = recoverCatalogGroups(Array.isArray(state.products) ? state.products : []);
  modifierSets = Array.isArray(state.modifierSets) ? state.modifierSets : [];
  preparations = Array.isArray(state.preparations) ? state.preparations : [];
  menuCategories = mergeMenuCategoryRegistries(state.menuCategories || [], state.recipeCategories || [], state.productCategories || [], normalizeMenuCategories([], [...recipes, ...products]));
  recipeCategories = productCategories = menuCategories;
  ingredientCategories = normalizeIngredientCategories(state.ingredientCategories);
  ingredientCategoryCovers = state.ingredientCategoryCovers || {};
  stations = normalizeStations(state.stations, false);
  logisticsState = state.logisticsState || defaultLogisticsState();
  stockDocuments = [...stockDocuments.filter(row=>row.type!=='writeoff'), ...(logisticsState.writeoffs||[])];
  logisticsState.stockLedger ||= [];
  logisticsState.supplies ||= [];
  logisticsState.packings ||= [];
  serverSales = Array.isArray(state.sales) ? state.sales : [];
  financeState = normalizeFinanceState(state.financeState);
  companyGeneralSettings = state.companySettings?.general || {};
  companyCurrency = companyGeneralSettings.currency || "KGS";
  window.CompanySettings.receive(state.companySettings, currentSession);
  pendingOwnerObjectScope = currentSession.branchId || branches[0]?.id;
  return true;
}

async function runServerAction(action, payload, successMessage = "") {
  let response;
  const savingPrefix = ['recipe','preparation','ingredient','product','supplier','category'].find(prefix=>action.startsWith(prefix+'.')&&action.endsWith('.upsert')) || null;
  let expectedRevision=null;
  if(savingPrefix){
    const modal=document.getElementById(savingPrefix+'Modal');
    if(modal&&!modal.classList.contains('hidden'))expectedRevision=catalogEditRevisions[savingPrefix];
    else if(savingPrefix==='category')expectedRevision=payload.originalName ? serverWorkspaceState?.categoryRevisions?.[payload.kind==='ingredient'?'ingredient':'menu']?.[payload.originalName] || null : 'new';
    else {
      const collection={recipe:recipes,preparation:preparations,ingredient:ingredients,product:products,supplier:suppliers}[savingPrefix];
      const row=collection.find(row=>String(row.id)===String(payload.id));
      expectedRevision=row?.editRevision || (row?null:'new');
    }
  }
  if(expectedRevision==='new'&&savingPrefix!=='category'&&savingPrefix&&document.getElementById(savingPrefix+'Modal')&&!document.getElementById(savingPrefix+'Modal').classList.contains('hidden')){
    if(!Object.hasOwn(catalogNewIds,savingPrefix))catalogNewIds[savingPrefix]=payload.id;
    payload={...payload,id:catalogNewIds[savingPrefix]};
  }
  try {
    response = await window.AshkanaApi.action(action, payload, {
      compactCatalog: Boolean(serverWorkspaceState) && Boolean(savingPrefix),
      expectedRevision,
    });
  } catch (error) {
    if (error.status === 401) {
      sessionStorage.removeItem(authSessionKey);
      location.replace("/login?access=changed");
      return null;
    }
    showToast(error.message || "Не удалось сохранить данные на сервере");
    if (catalogSavesInProgress.has(savingPrefix)) setCatalogSaveStatus(savingPrefix, error.message || 'Не удалось подтвердить сохранение');
    return null;
  }
  if (catalogSavesInProgress.has(savingPrefix)) setCatalogSaveStatus(savingPrefix, 'Сохранено. Обновляем список…');
  await new Promise(resolve => setTimeout(resolve, 0));
  // The server has confirmed the write. Rendering errors must not imply a failed save.
  try {
    if (response.statePatch) {
      if (Number(response.baseVersion) !== workspaceVersion || !serverWorkspaceState) {
        const latest = await window.AshkanaApi.workspace();
        hydrateServerWorkspace(latest);
      } else {
        hydrateServerWorkspace({version: response.version, state: applyWorkspacePatch(serverWorkspaceState, response.statePatch)});
      }
    } else hydrateServerWorkspace(response);
    renderAll();
  } catch (error) {
    console.error('Saved operation: workspace refresh failed', error);
    showToast('Изменения сохранены. Не удалось обновить экран — обновите страницу.');
    response.refreshFailed = true;
  }
  if (successMessage && !response.refreshFailed) showToast(typeof successMessage === "function" ? successMessage(response) : successMessage);
  return response;
}

function applyWorkspacePatch(state, patch) {
  const result = {...state, ...patch.replace};
  for (const key of patch.remove) delete result[key];
  for (const [key, changes] of Object.entries(patch.collections)) {
    const items = new Map((state[key] || []).map(item => [String(item.id), item]));
    for (const item of changes.upsert) items.set(String(item.id), item);
    result[key] = changes.order.map(id => {
      if (!items.has(id)) throw new Error('Workspace patch references an unknown item');
      return items.get(id);
    });
  }
  return result;
}

function setCatalogSaveStatus(prefix, message) {
  const status = document.getElementById(`${prefix}SaveStatus`);
  if (status) { status.hidden = !message; status.textContent = message; }
}

async function withCatalogSave(prefix, save) {
  if (catalogSavesInProgress.has(prefix) || !CatalogCover.ready(prefix)) return;
  catalogSavesInProgress.add(prefix);
  const modal = document.getElementById(`${prefix}Modal`);
  const button = document.getElementById({recipe:'saveRecipeButton',preparation:'savePreparationButton',category:'saveCategoryButton',ingredient:'saveIngredientButton',supplier:'saveSupplierButton'}[prefix]);
  const controls = [...modal.querySelectorAll('button, input, select, textarea')].map(control => [control, control.disabled]);
  const label = button.innerHTML;
  controls.forEach(([control]) => { control.disabled = true; });
  modal.setAttribute('aria-busy', 'true');
  button.innerHTML = '<span class="admin-loading-spinner" aria-hidden="true"></span><span>Сохраняем…</span>';
  setCatalogSaveStatus(prefix, 'Сохраняем изменения…');
  const slow = setTimeout(() => {
    if (document.getElementById(`${prefix}SaveStatus`)?.textContent === 'Сохраняем изменения…') setCatalogSaveStatus(prefix, 'Сохранение занимает больше времени. Дождитесь ответа сервера.');
  }, 8000);
  try {
    await new Promise(resolve => setTimeout(resolve, 0));
    await save();
  } catch (error) {
    console.error('Catalog form processing failed', error);
    const confirmed = document.getElementById(`${prefix}SaveStatus`)?.textContent.startsWith('Сохранено.');
    const message = confirmed ? 'Изменения сохранены. Обновите страницу, чтобы обновить список.' : 'Не удалось обработать форму. Обновите страницу и проверьте сохранённую карточку.';
    setCatalogSaveStatus(prefix, message);
    showToast(message);
  } finally {
    clearTimeout(slow);
    catalogSavesInProgress.delete(prefix);
    modal.removeAttribute('aria-busy');
    button.innerHTML = label;
    controls.forEach(([control, disabled]) => { control.disabled = disabled; });
    if (!modal.classList.contains('hidden') && document.getElementById(`${prefix}SaveStatus`)?.textContent === 'Сохраняем изменения…') setCatalogSaveStatus(prefix, 'Проверьте поля формы и повторите сохранение.');
  }
}

let workspaceRefreshInFlight = false;
async function refreshServerWorkspace({ silent = true } = {}) {
  if (workspaceRefreshInFlight || catalogSavesInProgress.size || !serverMode || document.querySelector(".modal-backdrop:not(.hidden), .side-drawer-backdrop:not(.hidden)")) return;
  workspaceRefreshInFlight = true;
  try {
    const response = await window.AshkanaApi.workspace(workspaceVersion);
    if (!response.unchanged && Number(response.version) > workspaceVersion) {
      hydrateServerWorkspace(response);
      renderAll();
      if (!silent) showToast("Данные обновлены с сервера");
    }
  } catch (error) {
    if (error.status === 401) {
      sessionStorage.removeItem(authSessionKey);
      location.replace("/login?access=changed");
    } else if (!silent) showToast(error.message);
  } finally {
    workspaceRefreshInFlight = false;
  }
}

function initialPointStock() {
  return Object.fromEntries([...baseIngredients, ...baseProducts].map((entity) => [entity.id, Number(entity.stock || 0)]));
}

function initialPointCosts() {
  return Object.fromEntries([...baseIngredients, ...baseProducts].map((entity) => [entity.id, Number(entity.averageCost || 0)]));
}

function defaultLogisticsState() {
  const branchStocks = {};
  const branchCosts = {};
  branches.forEach((branch) => {
    const isSeedPoint = branch.id === "b1";
    branchStocks[branch.id] = Object.fromEntries([...baseIngredients, ...baseProducts].map((entity) => [entity.id, isSeedPoint ? Number(entity.stock || 0) : 0]));
    branchCosts[branch.id] = Object.fromEntries([...baseIngredients, ...baseProducts].map((entity) => [entity.id, isSeedPoint ? Number(entity.averageCost || 0) : 0]));
  });
  return {
    requests: [],
    branchStocks,
    branchCosts,
    directOrders: [],
    supplies: [],
    packings: [],
    pointTransfers: [],
    inventories: [],
    batches: [],
    supplyModel: "poster"
  };
}

function loadLogisticsState() {
  try {
    const saved = JSON.parse(localStorage.getItem(logisticsKey));
    if (!saved?.requests || !saved?.branchStocks || !saved?.batches) return defaultLogisticsState();
    saved.branchCosts ||= { b1: {} };
    saved.directOrders ||= [];
    saved.supplies ||= [];
    saved.packings ||= [];
    saved.pointTransfers ||= [];
    saved.inventories ||= [];
    saved.supplyModel = "poster";
    branches.forEach((branch) => {
      saved.branchStocks[branch.id] ||= {};
      saved.branchCosts[branch.id] ||= {};
      [...ingredients, ...products].forEach((entity) => {
        if (!(entity.id in saved.branchStocks[branch.id])) saved.branchStocks[branch.id][entity.id] = branch.id === "b1" ? Number(entity.stock || 0) : 0;
        if (saved.branchCosts[branch.id][entity.id] == null) saved.branchCosts[branch.id][entity.id] = branch.id === "b1" ? Number(entity.averageCost || 0) : 0;
      });
    });
    return saved;
  } catch {
    return defaultLogisticsState();
  }
}

function saveLogisticsState() {
  if (serverMode) return;
  localStorage.setItem(logisticsKey, JSON.stringify(logisticsState));
}

function defaultFinanceState() {
  return normalizeFinanceState({ transactions: [] });
}

function normalizeFinanceState(raw = {}) {
  const finance = {
    transactions: Array.isArray(raw?.transactions) ? raw.transactions : [],
    accounts: Array.isArray(raw?.accounts) ? raw.accounts : [
      { id: "finance-bank", name: "Расчётный счёт", type: "bank", branchId: null, openingBalance: 0, status: "active" },
      { id: "finance-safe", name: "Сейф", type: "safe", branchId: null, openingBalance: 0, status: "active" }
    ],
    categories: Array.isArray(raw?.categories) ? raw.categories : [
      { id: "finance-income-other", name: "Прочие доходы", kind: "income", status: "active" },
      { id: "finance-expense-payroll", name: "Заработная плата", kind: "expense", status: "active" },
      { id: "finance-expense-rent", name: "Аренда и коммунальные", kind: "expense", status: "active" },
      { id: "finance-expense-supplies", name: "Хозяйственные расходы", kind: "expense", status: "active" },
      { id: "finance-expense-marketing", name: "Маркетинг", kind: "expense", status: "active" },
      { id: "finance-expense-tax", name: "Налоги и комиссии", kind: "expense", status: "active" },
      { id: "finance-expense-other", name: "Прочие расходы", kind: "expense", status: "active" }
    ]
  };
  branches.forEach((branch) => {
    if (!finance.accounts.some((account) => account.id === `finance-cash-${branch.id}`)) {
      finance.accounts.push({ id: `finance-cash-${branch.id}`, name: `Касса · ${branch.short}`, type: "cash", branchId: branch.id, openingBalance: 0, status: "active" });
    }
  });
  return finance;
}

function loadFinanceState() {
  try { return normalizeFinanceState(JSON.parse(localStorage.getItem(financeKey)) || {}); }
  catch { return defaultFinanceState(); }
}

function saveFinanceState() {
  if (!serverMode) localStorage.setItem(financeKey, JSON.stringify(financeState));
}

function loadIngredients() {
  try {
    const saved = JSON.parse(localStorage.getItem(stateKey));
    return Array.isArray(saved) && saved.length ? saved : structuredClone(baseIngredients);
  } catch {
    return JSON.parse(JSON.stringify(baseIngredients));
  }
}

function saveIngredients() {
  if (serverMode) return;
  localStorage.setItem(stateKey, JSON.stringify(ingredients));
}

function loadRecipes() {
  try {
    const saved = JSON.parse(localStorage.getItem(recipesKey));
    return Array.isArray(saved) && saved.length ? saved : structuredClone(baseRecipes);
  } catch {
    return JSON.parse(JSON.stringify(baseRecipes));
  }
}

function saveRecipes() {
  if (serverMode) return;
  localStorage.setItem(recipesKey, JSON.stringify(recipes));
}

function loadPreparations() {
  try {
    const saved = JSON.parse(localStorage.getItem(preparationsKey));
    return Array.isArray(saved) && saved.length ? saved : structuredClone(basePreparations);
  } catch {
    return JSON.parse(JSON.stringify(basePreparations));
  }
}

function savePreparations() {
  if (serverMode) return;
  localStorage.setItem(preparationsKey, JSON.stringify(preparations));
}

function loadProducts() {
  try {
    const saved = JSON.parse(localStorage.getItem(productsKey));
    return Array.isArray(saved) && saved.length ? saved : structuredClone(baseProducts);
  } catch {
    return JSON.parse(JSON.stringify(baseProducts));
  }
}

function saveProducts() {
  if (serverMode) return;
  localStorage.setItem(productsKey, JSON.stringify(products));
}

function normalizeMenuCategories(saved, linkedItems = [...recipes, ...products]) {
  const normalized = Array.isArray(saved) ? saved.map((entry, index) => {
    const name = String(typeof entry === "string" ? entry : entry?.name || "").trim();
    const color = String(typeof entry === "object" ? entry?.color || "" : "");
    return name ? { name, image: typeof entry === "object" ? entry.image || "" : "", is_active: typeof entry === "object" ? entry.is_active !== false : true, color: /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : categoryPalette[index % categoryPalette.length] } : null;
  }).filter(Boolean) : [];
  linkedItems.forEach((entry) => {
    const name = String(entry.category || "Без категории").trim() || "Без категории";
    if (normalized.some((category) => category.name.toLowerCase() === name.toLowerCase())) return;
    const recipeColor = recipes.find((recipe) => recipe.category === name)?.color;
    normalized.push({ name, color: /^#[0-9a-f]{6}$/i.test(recipeColor || "") ? recipeColor : categoryPalette[normalized.length % categoryPalette.length] });
  });
  return normalized;
}

function normalizeScopedCategories(saved, linkedItems, fallbackCategories = menuCategories) {
  return mergeMenuCategoryRegistries(fallbackCategories || [], saved || [], normalizeMenuCategories([], [...recipes, ...products]));
}

function syncMenuCategoryRegistries() {
  menuCategories = mergeMenuCategoryRegistries(menuCategories, recipeCategories, productCategories, normalizeMenuCategories([], [...recipes, ...products]));
  const names = new Map(menuCategories.map(category => [category.name.toLowerCase(), category.name]));
  [...recipes, ...products].forEach(item => { item.category = names.get((String(item.category || 'Без категории').trim() || 'Без категории').toLowerCase()); });
  recipeCategories = productCategories = menuCategories;
}

function mergeMenuCategoryRegistries(...registries) {
  const merged = [];
  registries.flat().forEach((category) => {
    if (!category) return;
    if (typeof category === 'string') category = {name: category};
    if (!category.name) return;
    const existing = merged.find(entry => entry.name.trim().toLowerCase() === category.name.trim().toLowerCase());
    if (!existing) merged.push({...category});
    else {
      if (!existing.image && category.image) existing.image = category.image;
      if (category.is_active === false) existing.is_active = false;
    }
  });
  return normalizeMenuCategories(merged, []);
}

function ingredientCategoryAppearance(name) {
  const key=Object.keys(ingredientCategoryCovers).find(key=>key.trim().toLocaleLowerCase('ru')===String(name||'').trim().toLocaleLowerCase('ru'));
  return ingredientCategoryCovers[key]||{};
}
function normalizeIngredientCategories(saved) {
  const normalized = Array.isArray(saved) ? saved.map((entry) => String(typeof entry === "string" ? entry : entry?.name || "").trim()).filter(Boolean) : [];
  ingredients.forEach((ingredient) => {
    const name = String(ingredient.category || "Без категории").trim() || "Без категории";
    if (!normalized.some((category) => category.toLowerCase() === name.toLowerCase())) normalized.push(name);
  });
  return normalized;
}

function loadMenuCategories() {
  try {
    return normalizeMenuCategories(JSON.parse(localStorage.getItem(menuCategoriesKey)), []);
  } catch {
    return normalizeMenuCategories([], []);
  }
}

function loadScopedCategories(key, linkedItems) {
  try {
    return normalizeScopedCategories(JSON.parse(localStorage.getItem(key)), linkedItems);
  } catch {
    return normalizeScopedCategories([], linkedItems);
  }
}

function loadIngredientCategories() {
  try {
    return normalizeIngredientCategories(JSON.parse(localStorage.getItem(ingredientCategoriesKey)));
  } catch {
    return normalizeIngredientCategories([]);
  }
}

function saveCategoryRegistries() {
  if (serverMode) return;
  syncMenuCategoryRegistries();
  localStorage.setItem(menuCategoriesKey, JSON.stringify(menuCategories));
  localStorage.setItem(recipeCategoriesKey, JSON.stringify(recipeCategories));
  localStorage.setItem(productCategoriesKey, JSON.stringify(productCategories));
  localStorage.setItem(ingredientCategoriesKey, JSON.stringify(ingredientCategories));
  localStorage.setItem("oimo-ingredient-category-covers", JSON.stringify(ingredientCategoryCovers));
}

function normalizeStations(saved, useDefaults = true) {
  const source = Array.isArray(saved) && saved.length ? saved : useDefaults ? baseStations : [];
  const normalized = [];
  source.forEach((raw) => {
    const name = String(raw?.name || "").trim();
    if (!name || normalized.some((station) => station.name.toLowerCase() === name.toLowerCase())) return;
    const matchedBranch = branches.find((branch) => String(raw?.warehouse || "").includes(branch.short) || String(raw?.warehouse || "").includes(branch.name));
    const branchId = branchById(raw?.branchId)?.id || matchedBranch?.id || branches[0]?.id || "";
    normalized.push({
      name,
      branchId,
      warehouse: String(raw?.warehouse || stationWarehouseLabel({ branchId })),
      destination: String(raw?.destination || "Без печати")
    });
  });
  return normalized;
}

function loadStations() {
  try {
    return normalizeStations(JSON.parse(localStorage.getItem(stationsKey)));
  } catch {
    return normalizeStations([]);
  }
}

function saveStations() {
  if (serverMode) return;
  localStorage.setItem(stationsKey, JSON.stringify(stations));
}

function stationWarehouseLabel(station) {
  const branch = branchById(station?.branchId);
  return branch ? `Склад · ${branch.name}` : String(station?.warehouse || "Склад точки");
}

function stationNamesWithLegacy() {
  const names = stations.map((station) => station.name).filter(Boolean);
  [...recipes.map(recipeStation), ...preparations.map((preparation) => preparation.station)].filter(Boolean).forEach((name) => {
    if (!names.some((entry) => entry.toLowerCase() === String(name).toLowerCase())) names.push(String(name));
  });
  return names;
}

function loadDocuments() {
  try {
    const saved = JSON.parse(localStorage.getItem(documentsKey));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveDocuments() {
  if (serverMode) return;
  localStorage.setItem(documentsKey, JSON.stringify(stockDocuments));
}

function loadSuppliers() {
  try {
    const saved = JSON.parse(localStorage.getItem(suppliersKey));
    if (!Array.isArray(saved)) return baseSuppliers.map((supplier) => ({ ...supplier, locations: [...supplier.locations] }));
    return saved.map((supplier) => {
      const seeded = baseSuppliers.find((entry) => entry.id === supplier.id);
      const pointLocations = (Array.isArray(supplier.locations) ? supplier.locations : []).filter((location) => branches.some((branch) => branch.id === location));
      return { ...supplier, locations: pointLocations.length ? pointLocations : [...(seeded?.locations || (branches[0]?.id ? [branches[0].id] : []))] };
    });
  } catch {
    return baseSuppliers.map((supplier) => ({ ...supplier, locations: [...supplier.locations] }));
  }
}

function saveSuppliers() {
  if (serverMode) return;
  localStorage.setItem(suppliersKey, JSON.stringify(suppliers));
}

function loadBranches() {
  try {
    const saved = JSON.parse(localStorage.getItem(branchesKey));
    if (!Array.isArray(saved) || !saved.length) return structuredClone(baseBranches);
    const valid = saved.filter((branch) => branch?.id && branch?.name).map((branch, index) => ({
      number: index + 1,
      short: branch.name,
      address: "Бишкек",
      phone: "",
      managerName: "Управляющий точки",
      login: "",
      status: "active",
      route: `Поставщики → ${branch.short || branch.name}`,
      ...branch
    }));
    return valid.length ? valid : structuredClone(baseBranches);
  } catch {
    return structuredClone(baseBranches);
  }
}

function saveBranches() {
  if (serverMode) return;
  localStorage.setItem(branchesKey, JSON.stringify(branches));
}

function loadManagedAccounts() {
  return {};
}

function saveBranchAccount() { return true; }

function loadReadNotificationIds() {
  try {
    const saved = JSON.parse(localStorage.getItem(notificationReadKey));
    return new Set(Array.isArray(saved) ? saved : []);
  } catch {
    return new Set();
  }
}

function saveReadNotificationIds() {
  localStorage.setItem(notificationReadKey, JSON.stringify([...readNotificationIds]));
}

function supplierById(id) {
  return suppliers.find((supplier) => String(supplier.id) === String(id));
}

function addDocument(type, details) {
  const typeCount = stockDocuments.filter((document) => document.type === type).length + 1;
  const prefixes = { supply: "ПСТ", writeoff: "СПС", production: "ПРД", inventory: "ИНВ", transfer: "ПРМ" };
  const document = {
    id: `${type}-${Date.now()}`,
    type,
    number: `${prefixes[type] || "ДОК"}-${String(typeCount).padStart(4, "0")}`,
    createdAt: new Date().toISOString(),
    actor: currentSession.login || currentSession.name,
    actorName: currentSession.name,
    actorRole: currentSession.roleLabel,
    status: "Проведён",
    ...details
  };
  stockDocuments.unshift(document);
  saveDocuments();
  return document;
}

function getSales() {
  if (serverMode) return serverSales;
  try { return JSON.parse(localStorage.getItem("ashkana-pos-sales")) || []; } catch { return []; }
}

function ingredientById(id) { return ingredients.find((ingredient) => ingredient.id === id); }
function componentGross(component) { return Math.max(0, Number(component.gross ?? component.net ?? 0)); }
function storedComponentQuantity(component, quantity) { return catalogStoredQuantity(quantity,stockEntityById(component.ingredientId)?.unit || 'кг'); }
function compositionState() { return {ingredients, preparations}; }
function rawRecipeComponents(recipe) { return CatalogComposition.flatten(recipe, compositionState()); }
function stockRecipeComponents(recipe) { return CatalogComposition.flatten(recipe, compositionState(), [], true); }
function componentSource(component) {
  if (component.preparationId != null) {
    const preparation = preparationById(component.preparationId);
    return preparation ? {...preparation, id:'preparation:'+preparation.id, unit:preparation.yieldUnit === 'л' ? 'л' : 'кг', preparationId:preparation.id, averageCost:preparation.stockMode==='produced'?catalogStockUnitCost('preparation:'+preparation.id):Number(preparation.yield)>0 ? preparationCost(preparation)*1000/Number(preparation.yield) : 0} : null;
  }
  const ingredient=ingredientById(component.ingredientId);
  return ingredient?{...ingredient,averageCost:catalogStockUnitCost(ingredient.id)}:null;
}
function componentSourceByValue(value) {
  return String(value).startsWith('preparation:') ? componentSource({preparationId:String(value).slice(12)}) : componentSource({ingredientId:value});
}
function componentSelectionValue(component) { return component.preparationId != null ? 'preparation:'+component.preparationId : component.ingredientId; }
function catalogStockUnitCost(identity) {
  if(currentSession.branchId)return branchUnitCost(currentSession.branchId,identity);
  let quantity=0,value=0;
  const known=[];
  for(const branch of branches){
    if(branch.status && branch.status!=='active')continue;
    const amount=Math.max(0,branchStock(branch.id,identity)),cost=branchUnitCost(branch.id,identity);
    quantity+=amount;value+=amount*cost;if(cost>0)known.push(cost);
  }
  return quantity>0?value/quantity:known.length?known.reduce((sum,value)=>sum+value,0)/known.length:Number(ingredientById(identity)?.averageCost||0);
}
function componentCost(component) { if (!componentSource(component)) return 0; return stockRecipeComponents({components:[component]}).reduce((sum,row)=>sum+row.gross/1000*CatalogUnits.price(catalogStockUnitCost(row.ingredientId),stockEntityById(row.ingredientId)?.unit || 'кг'),0); }
function recipeCost(recipe) { return stockRecipeComponents(recipe).reduce((sum,row)=>sum+row.gross/1000*CatalogUnits.price(catalogStockUnitCost(row.ingredientId),stockEntityById(row.ingredientId)?.unit || 'кг'),0); }
function foodCost(recipe) { return recipe.price ? recipeCost(recipe) / recipe.price * 100 : 0; }
function markup(recipe) { const cost = recipeCost(recipe); return cost ? (recipe.price - cost) / cost * 100 : 0; }
function recipeStation(recipe) { return recipe.station || (recipe.category === "Салаты" ? "Холодный цех" : recipe.category === "Напитки" ? "Бар" : "Кухня"); }

function soldQuantity(productId, branchId = null) {
  return getSales()
    .filter((sale) => !branchId || sale.branchId === branchId)
    .flatMap((sale) => sale.items || [])
    .filter((item) => String(item.id) === String(productId))
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function producedQuantity(productId) {
  return stockDocuments.filter((document) => document.type === "production" && document.recipeId === productId).reduce((sum, document) => sum + document.quantity, 0);
}

function finishedStock(productId) {
  return Math.max(0, producedQuantity(productId) - soldQuantity(productId));
}

function consumedQuantity(ingredientId) {
  return recipes.reduce((sum, recipe) => {
    const component = rawRecipeComponents(recipe).find((entry) => entry.ingredientId === ingredientId);
    const salesWithoutProduction = Math.max(0, soldQuantity(recipe.id) - producedQuantity(recipe.id));
    return sum + (component ? storedComponentQuantity(component,componentGross(component) / 1000 * salesWithoutProduction) : 0);
  }, 0);
}

function availableStock(ingredient) { return Math.max(0, ingredient.stock - consumedQuantity(ingredient.id)); }
function availableProductStock(product) { return Math.max(0, product.stock - soldQuantity(product.id)); }
function producedStockSources() { if(serverMode && serverWorkspaceState?.producedStockItems)return serverWorkspaceState.producedStockItems; return preparations.filter(row=>row.stockMode==='produced').map(row=>({...row,id:'preparation:'+row.id,preparationId:row.id,name:row.name+' [п/ф]',unit:'кг',averageCost:0,itemType:'preparation'})); }
function allStockSources() { return [...ingredients,...products,...producedStockSources()]; }
function stockEntityById(id) { return ingredientById(id) || productById(id) || producedStockSources().find(row=>row.id===String(id)); }
function isProductEntity(entity) { return products.some((product) => product.id === entity?.id); }
function availableEntityStock(entity) { return isProductEntity(entity) ? availableProductStock(entity) : availableStock(entity); }

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[character]));
}

function uiIcon(name) {
  return `<svg class="ui-icon" aria-hidden="true"><use href="#ui-${name}"></use></svg>`;
}

function branchById(id) { return branches.find((branch) => branch.id === id); }
function personInitials(name, fallbackNumber = "") {
  const value = String(name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return value || `Т${fallbackNumber}`;
}
function nextBranchNumber() { return Math.max(0, ...branches.map((branch) => Number(branch.number) || 0)) + 1; }
function nextBranchId() {
  let number = nextBranchNumber();
  while (branchById(`b${number}`)) number += 1;
  return `b${number}`;
}
function slugifyBranchLogin(value) {
  const map = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
  return String(value || "").toLowerCase().split("").map((character) => map[character] ?? character).join("").replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);
}
function generateTemporaryPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const values = new Uint32Array(10);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(values);
  else values.forEach((_, index) => { values[index] = Math.floor(Math.random() * 100000); });
  return [...values].map((value) => alphabet[value % alphabet.length]).join("");
}
function addConfiguredBranch(branch, openingStock = {}, openingCosts = {}) {
  if (!branch?.id || !branch?.name || branchById(branch.id)) return false;
  branches.push({ number: nextBranchNumber(), short: branch.name, address: "Бишкек", phone: "", managerName: "Управляющий точки", login: "", status: "active", route: "Поставщики → точка", ...branch });
  logisticsState.branchStocks[branch.id] = Object.fromEntries([...ingredients, ...products].map((entity) => [entity.id, Number(openingStock[entity.id] || 0)]));
  logisticsState.branchCosts[branch.id] = Object.fromEntries([...ingredients, ...products].map((entity) => [entity.id, Number(openingCosts[entity.id] ?? 0)]));
  saveBranches();
  saveLogisticsState();
  return true;
}
function logisticsRequestById(id) { return logisticsState.requests.find((request) => request.id === id); }
function logisticsBatchById(id) { return logisticsState.batches.find((batch) => batch.id === id); }
function directOrderById(id) { return logisticsState.directOrders.find((order) => order.id === id); }
function pointTransferById(id) { return logisticsState.pointTransfers.find((transfer) => transfer.id === id); }
function inventoryById(id) { return logisticsState.inventories.find((inventory) => inventory.id === id); }
function logisticsItem(itemId) { return stockEntityById(itemId); }
function branchStock(branchId, itemId) { return Number(logisticsState.branchStocks[branchId]?.[itemId] || 0); }
function branchUnitCost(branchId, itemId) { return Number(logisticsState.branchCosts?.[branchId]?.[itemId] ?? stockEntityById(itemId)?.averageCost ?? 0); }
function catalogDisplayUnit(unit) { return CatalogUnits.label(unit || 'кг'); }
function catalogDisplayQuantity(value, unit) { return CatalogUnits.quantity(value, unit || 'кг'); }
function catalogDisplayPrice(value, unit) { return CatalogUnits.price(value, unit || 'кг'); }
function catalogStoredQuantity(value, unit) { return CatalogUnits.stockQuantity(value, unit || 'кг'); }
function catalogStoredPrice(value, unit) { return CatalogUnits.stockPrice(value, unit || 'кг'); }
function recipeCostForBranch(recipe, branchId) { return stockRecipeComponents(recipe).reduce((sum,row)=>sum+row.gross/1000*catalogDisplayPrice(branchUnitCost(branchId,row.ingredientId),stockEntityById(row.ingredientId)?.unit || 'кг'),0); }
function requestItemQuantity(item, field = "requested") { return Number(item[field] ?? item.requested ?? 0); }
function requestTotalQuantity(request, field = "requested") { return request.items.reduce((sum, item) => sum + requestItemQuantity(item, field), 0); }
function requestStatusLabel(status) { return ({ submitted: "Подана", approved: "К комплектации", shipped: "В пути", received: "Принята" })[status] || status; }
function directOrderStatusLabel(status) { return ({ submitted: "На согласовании", approved: "Согласован", ordered: "Отправлен поставщику", received: "Принят точкой", cancelled: "Отменён" })[status] || status; }
function supplyPaymentStatusLabel(status) { return ({ paid: "Оплачена", partial: "Частично оплачена", unpaid: "Не оплачена" })[status] || status; }
function pointTransferStatusLabel(status) { return ({ submitted: "На согласовании", approved: "К отгрузке", shipped: "В пути", received: "Принято", cancelled: "Отменено" })[status] || status; }
function inventoryStatusLabel(status) { return ({ counting: "Идёт подсчёт", submitted: "На проверке", returned: "На пересчёте", posted: "Проведена", cancelled: "Отменена" })[status] || status; }
function inventoryScopeLabel(inventory) { return inventory.scope === "category" ? inventory.category : ({selected:"Выбранные позиции",serving:"Раздача"}[inventory.scope] || "Полная"); }
function inventoryTotals(inventory) {
  return (inventory?.items || []).reduce((totals, item) => {
    if (item.actual == null) return totals;
    const difference = Math.round(Number(item.actual) * 1000) === Math.round(Number(item.book || 0) * 1000) ? 0 : Number(item.actual) - Number(item.book || 0);
    const amount = difference * Number(item.unitCost || 0);
    if (amount > 0) totals.surplus += amount;
    else totals.shortage += Math.abs(amount);
    totals.net += amount;
    totals.counted += 1;
    return totals;
  }, { surplus: 0, shortage: 0, net: 0, counted: 0 });
}
function inventoryLockForBranch(branchId) {
  return logisticsState.inventories.find((inventory) => inventory.branchId === branchId && ["counting", "submitted", "returned"].includes(inventory.status));
}
function ensureBranchStockUnlocked(branchId) {
  const inventory = inventoryLockForBranch(branchId);
  if (!inventory) return true;
  showToast(`${inventory.number}: складские движения приостановлены до завершения инвентаризации`);
  return false;
}
function pointTransferQuantity(transfer, field = "requested") { return transfer.items.reduce((sum, item) => sum + Number(item[field] ?? item.requested ?? 0), 0); }
function nextDocumentNumber(prefix, collection) { return `${prefix}-${String(collection.length + 1).padStart(4, "0")}`; }

function buildNotifications() {
  const notifications = [];
  if (document.body.dataset.serviceMode !== "restaurant" && (currentRole === "owner" || currentSession.staffRole === "branch_manager")) {
    (logisticsState.custodyDocuments || []).filter(doc => ((["writeoff","surplus"].includes(doc.kind) && doc.status === "pending") || doc.status === "review") && (currentRole === "owner" || doc.branchId === currentSession.branchId)).forEach(doc => {
      const recipe = recipes.find(recipe => String(recipe.id) === String(doc.recipeId));
      const amount = Number(doc.weight || 0);
      const portions = recipe?.yield > 0 ? amount * 1000 / recipe.yield : null;
      const quantity = portions && Math.abs(portions - Math.round(portions)) < .000001 ? `${Math.round(portions)} порц. · ${decimal(amount,3)} кг` : `${decimal(amount,3)} кг`;
      notifications.push({id:`custody-${doc.kind}-${doc.id}`,icon:"alert",tone:"warning",title:doc.status === "review" ? `Расхождение: ${doc.name || recipe?.name || "Остатки"}` : `${doc.kind === "surplus" ? "Излишек" : "Списание"}: ${recipe?.name || "Блюдо"} — ${quantity}`,text:`${branchById(doc.branchId)?.name || "Заведение"} · ${doc.actor?.name || "Сотрудник"}. ${doc.reason || "Причина не указана"}. Ожидает подтверждения.`,time:doc.createdAt,route:"logistics",custodyId:doc.id,branchId:doc.branchId});
    });
  }

  (logisticsState.supplies || []).forEach((supply) => {
    if (currentRole === "branch" && supply.branchId !== currentSession.branchId) return;
    if (Number(supply.debt || 0) <= 0) return;
    const branch = branchById(supply.branchId);
    notifications.push({ id: `${supply.id}-debt-${supply.debt}`, icon: "alert", tone: "warning", title: `Не оплачена поставка ${supply.number}`, text: `${supply.supplier} · ${branch?.short || "Заведение"} · долг ${money(supply.debt)}.`, time: supply.receivedAt || supply.createdAt, route: "inventory/supplies" });
  });

  logisticsState.pointTransfers.forEach((transfer) => {
    const source = branchById(transfer.sourceBranchId);
    const destination = branchById(transfer.destinationBranchId);
    if (transfer.status === "submitted" && currentRole === "owner") {
      notifications.push({ id: `${transfer.id}-submitted`, icon: "transfer", title: `${transfer.number} ждёт согласования`, text: `${destination?.short || "Точка"} запрашивает продукты у ${source?.short || "другой точки"}.`, time: transfer.createdAt, route: "inventory/point-transfers" });
    }
    if (transfer.status === "approved" && currentRole === "branch" && currentSession.branchId === transfer.sourceBranchId) {
      notifications.push({ id: `${transfer.id}-approved`, icon: "transfer", title: `${transfer.number} готово к отгрузке`, text: `${destination?.name || "Точка-получатель"}: подтвердите передачу товара.`, time: transfer.approvedAt, route: "inventory/point-transfers" });
    }
    if (transfer.status === "shipped" && currentRole === "branch" && currentSession.branchId === transfer.destinationBranchId) {
      notifications.push({ id: `${transfer.id}-shipped`, icon: "receive", title: `${transfer.number} отправлено на вашу точку`, text: `${source?.name || "Точка-отправитель"}: проведите фактическую приёмку.`, time: transfer.shippedAt, route: "inventory/point-transfers" });
    }
    if (transfer.status === "received" && Number(transfer.variance || 0) && currentRole === "owner") {
      notifications.push({ id: `${transfer.id}-variance-${transfer.variance}`, icon: "alert", tone: "danger", title: `Расхождение по ${transfer.number}`, text: `${destination?.short || "Точка"}: ${Number(transfer.variance) > 0 ? "+" : ""}${decimal(transfer.variance, 3)} ед.`, time: transfer.receivedAt, route: "inventory/point-transfers" });
    }
  });

  logisticsState.inventories.forEach((inventory) => {
    const branch = branchById(inventory.branchId);
    const totals = inventoryTotals(inventory);
    if (inventory.status === "submitted" && currentRole === "owner") {
      notifications.push({ id: `${inventory.id}-submitted`, icon: "checklist", title: `${inventory.number} ждёт проверки`, text: `${branch?.name || "Точка"}: расхождение ${totals.net >= 0 ? "+" : "−"}${money(Math.abs(totals.net))}.`, time: inventory.submittedAt, route: "inventory/inventories" });
    }
    if (inventory.status === "returned" && currentRole === "branch" && currentSession.branchId === inventory.branchId) {
      notifications.push({ id: `${inventory.id}-returned-${inventory.returnedAt}`, icon: "checklist", tone: "warning", title: `${inventory.number} возвращена на пересчёт`, text: inventory.reviewComment || "Главный администратор запросил повторный подсчёт.", time: inventory.returnedAt, route: "inventory/inventories" });
    }
    if (inventory.status === "posted" && currentRole === "branch" && currentSession.branchId === inventory.branchId) {
      notifications.push({ id: `${inventory.id}-posted`, icon: "checklist", title: `${inventory.number} проведена`, text: `Остатки точки скорректированы. Итог: ${totals.net >= 0 ? "+" : "−"}${money(Math.abs(totals.net))}.`, time: inventory.postedAt, route: "inventory/inventories" });
    }
  });

  const branchId = currentSession.branchId || pendingOwnerObjectScope || branches[0]?.id;
  const lowStock = [...ingredients, ...products].filter((entity) => branchStock(branchId, entity.id) <= Number(entity.limit || 0));
  if (lowStock.length) notifications.push({ id: `branch-low-${branchId}-${lowStock.map((entity) => entity.id).sort().join("-")}`, icon: "alert", tone: "warning", title: `На точке заканчиваются продукты`, text: `${lowStock.length} ${pluralRu(lowStock.length, "позиция", "позиции", "позиций")} ниже минимального остатка.`, route: "inventory/overview" });

  return notifications.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));
}

function notificationTimeLabel(value) {
  if (!value) return "Требует внимания";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  return sameDay ? `Сегодня, ${date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}` : date.toLocaleString("ru-RU", { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" });
}

function renderNotifications() {
  const notifications = buildNotifications();
  const unread = notifications.filter((notification) => !readNotificationIds.has(notification.id));
  const badge = $("#notificationBadge");
  badge.textContent = unread.length > 99 ? "99+" : unread.length;
  badge.classList.toggle("hidden", unread.length === 0);
  $("#notificationSummary").textContent = unread.length ? `${unread.length} ${pluralRu(unread.length, "непрочитанное", "непрочитанных", "непрочитанных")}` : "Новых нет";
  $("#markNotificationsRead").classList.toggle("hidden", unread.length === 0);
  $("#notificationList").innerHTML = notifications.length ? notifications.map((notification) => `<button class="notification-item ${notification.tone || ""} ${readNotificationIds.has(notification.id) ? "" : "unread"}" data-notification-id="${escapeHtml(notification.id)}" data-notification-route="${escapeHtml(notification.route)}" type="button"><span class="notification-item-icon">${uiIcon(notification.icon)}</span><strong>${escapeHtml(notification.title)}</strong><small>${escapeHtml(notification.text)}</small><time>${notificationTimeLabel(notification.time)}</time></button>`).join("") : `<div class="notification-empty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18M10 21h4" /></svg><strong>Всё спокойно</strong><small>Новых событий пока нет</small></div>`;
}

function closeNotifications() {
  $("#notificationPanel").classList.add("hidden");
  $("#notificationButton").setAttribute("aria-expanded", "false");
}
function plannedRecipePortions(recipe, branchId) {
  if (serverMode) return soldQuantity(recipe.id, branchId);
  const branchIndex = Math.max(0, branches.findIndex((branch) => branch.id === branchId));
  const recipeIndex = Math.max(0, recipes.findIndex((entry) => entry.id === recipe.id));
  return Math.max(24, 92 - branchIndex * 5 - recipeIndex * 9);
}

function reservedQuantity(itemId, excludedRequestId = null) {
  return logisticsState.requests
    .filter((request) => request.id !== excludedRequestId && request.status === "approved")
    .flatMap((request) => request.items)
    .filter((item) => item.itemId === itemId)
    .reduce((sum, item) => sum + requestItemQuantity(item, "approved"), 0);
}

function populateBranchSelect(select, includeAll = false) {
  if (!select) return;
  const current = select.value;
  const availableBranches = currentRole === "branch" ? branches.filter((branch) => branch.id === currentSession.branchId) : branches;
  select.innerHTML = `${includeAll && currentRole === "owner" ? '<option value="all">Все точки</option>' : ""}${availableBranches.map((branch) => `<option value="${branch.id}">${branch.name}</option>`).join("")}`;
  if ([...select.options].some((option) => option.value === current)) select.value = current;
  else if (currentRole === "branch" && [...select.options].some((option) => option.value === currentSession.branchId)) select.value = currentSession.branchId;
}

function renderProductionRecord() {
  populateBranchSelect($("#productionBranchSelect"));
  const branchId = $("#productionBranchSelect").value || branches[0]?.id;
  if (!branchId) {
    $("#productionRecordTable").innerHTML = '<tr class="table-empty"><td colspan="10">Сначала создайте точку в разделе «Точки»</td></tr>';
    $("#productionPlanWeight").textContent = "0 кг";
    $("#productionPlanPortions").textContent = "расчёт на 0 порц.";
    $("#productionMadeWeight").textContent = "0 кг";
    $("#productionMadePercent").textContent = "0% от плана";
    $("#productionServingWeight").textContent = "0 кг";
    $("#productionServedPortions").textContent = "0 порц.";
    $("#productionLeftoverWeight").textContent = "остаток 0 кг";
    return;
  }
  const query = $("#productionSearch").value.trim().toLowerCase();
  const station = $("#productionStationFilter").value;
  const visibleRecipes = recipes.filter((recipe) => (!query || recipe.name.toLowerCase().includes(query)) && (station === "Все цеха" || recipeStation(recipe) === station));
  let totalPlanPortions = 0;
  let totalPlanWeight = 0;
  let totalMade = 0;
  let totalTransferred = 0;
  let totalServed = 0;
  let totalLeftover = 0;

  $("#productionRecordTable").innerHTML = visibleRecipes.map((recipe) => {
    const yieldUnit = recipe.yieldUnit === 'л' ? 'л' : 'кг';
    const planPortions = plannedRecipePortions(recipe, branchId);
    const planWeight = planPortions * recipe.yield / 1000;
    const batches = logisticsState.batches.filter((batch) => batch.branchId === branchId && Number(batch.recipeId) === Number(recipe.id));
    const made = batches.reduce((sum, batch) => sum + Number(batch.actualWeight || 0), 0);
    const transferred = batches.reduce((sum, batch) => sum + Number(batch.transferredWeight || 0), 0);
    const served = batches.reduce((sum, batch) => sum + Number(batch.servedPortions || 0), 0);
    const leftover = batches.reduce((sum, batch) => sum + Number(batch.availableWeight ?? batch.remainingWeight ?? 0), 0);
    const activeBatch = batches.find((batch) => batch.status !== "closed");
    let status = "К приготовлению";
    let statusClass = "submitted";
    let action = currentRole === "branch" || testMode ? `<button class="operation-action secondary-action" data-plan-batch="${recipe.id}" type="button">Выпустить</button>` : "—";
    if (activeBatch) {
      const remainingToTransfer = Math.max(0, activeBatch.kitchenAvailableWeight != null ? Number(activeBatch.kitchenAvailableWeight) : Number(activeBatch.actualWeight) - Number(activeBatch.transferredWeight || 0));
      if (remainingToTransfer > .001) {
        status = activeBatch.transferredWeight ? "Передаётся" : "Готово на кухне";
        statusClass = "approved";
        action = currentRole === "branch" || testMode ? `<button class="operation-action primary primary-action" data-serving-transfer="${activeBatch.id}" type="button">На раздачу</button>` : "—";
      } else {
        status = "На раздаче";
        statusClass = "serving";
        action = currentRole === "branch" || testMode ? `<button class="operation-action secondary-action" data-serving-close="${activeBatch.id}" type="button">Закрыть</button>` : "—";
      }
    } else if (batches.length) {
      status = made >= planWeight ? "Завершено" : "Нужен довыпуск";
      statusClass = made >= planWeight ? "received" : "shipped";
    }
    totalPlanPortions += planPortions;
    totalPlanWeight += planWeight;
    totalMade += made;
    totalTransferred += transferred;
    totalServed += served;
    totalLeftover += leftover;
    return `<tr><td><strong>${escapeHtml(recipe.name)}</strong><small>${recipeStation(recipe)}</small></td><td><strong>${decimal(planWeight, 2)} кг</strong></td><td>${planPortions} порц.</td><td>${decimal(Number(recipe.yield || 0)/1000,3)} ${yieldUnit}</td><td><span class="production-value ${made ? "good" : "pending"}">${made ? `${decimal(made, 2)} кг` : "—"}</span></td><td><span class="production-value ${transferred ? "good" : "pending"}">${transferred ? `${decimal(transferred, 2)} кг` : "—"}</span></td><td>${served ? `<strong>${served} порц.</strong>` : "—"}</td><td>${leftover ? `<span class="production-leftover">${decimal(leftover, 2)} кг</span>` : "—"}</td><td><span class="operation-status ${statusClass}">${status}</span></td><td>${action}</td></tr>`;
  }).join("");

  $("#productionPlanWeight").textContent = `${decimal(totalPlanWeight, 1)} кг`;
  $("#productionPlanPortions").textContent = `расчёт на ${totalPlanPortions} порц.`;
  $("#productionMadeWeight").textContent = `${decimal(totalMade, 1)} кг`;
  $("#productionMadePercent").textContent = `${decimal(totalPlanWeight ? totalMade / totalPlanWeight * 100 : 0)}% от плана`;
  $("#productionServingWeight").textContent = `${decimal(totalTransferred, 1)} кг`;
  $("#productionServedPortions").textContent = `${totalServed} порц.`;
  $("#productionLeftoverWeight").textContent = `остаток ${decimal(totalLeftover, 1)} кг`;
}

function renderProductionJournal() {
  const branchId = $("#productionBranchSelect").value || branches[0]?.id;
  if (!branchId) {
    $("#productionJournalTable").innerHTML = '<tr class="table-empty"><td colspan="7">Сначала создайте точку</td></tr>';
    return;
  }
  const batches = logisticsState.batches.filter((batch) => batch.branchId === branchId && listMatches("production-journal",batch));
  $("#productionJournalTable").innerHTML = batches.length ? batches.map((batch) => {
    const recipe = recipes.find((entry) => Number(entry.id) === Number(batch.recipeId));
    const status = batch.status === "closed" ? "Закрыт" : batch.transferredWeight ? "На раздаче" : "На кухне";
    return `<tr><td><span class="document-number">${batch.number}</span><small>акт приготовления</small></td><td>${new Date(batch.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</td><td><strong>${escapeHtml(recipe?.name || "Блюдо")}</strong><small>${recipeStation(recipe || {})}</small></td><td>${decimal(batch.actualWeight, 3)} кг</td><td>${decimal(batch.transferredWeight || 0, 3)} кг</td><td>${batch.servingTemperature != null ? `${decimal(batch.servingTemperature, 1)} °C` : "—"}</td><td><span class="operation-status ${batch.status === "closed" ? "received" : batch.transferredWeight ? "serving" : "approved"}">${status}</span></td></tr>`;
  }).join("") : '<tr class="table-empty"><td colspan="7">На выбранную дату выпусков пока нет</td></tr>';
  listResult("production-journal",batches.length,logisticsState.batches.filter(row=>row.branchId===branchId).length);
}

function renderLogistics() {
  [$("#requestBranch"), $("#batchBranch"), $("#productionBranchSelect")].forEach((select) => populateBranchSelect(select));
  renderProductionRecord();
  renderProductionJournal();
}

function switchProductionTab(tab) {
  document.querySelectorAll("[data-production-tab]").forEach((button) => button.classList.toggle("active", button.dataset.productionTab === tab));
  document.querySelectorAll(".production-pane").forEach((pane) => pane.classList.toggle("active", pane.id === `production-pane-${tab}`));
  if (tab === "journal") renderProductionJournal();
}

function approveRequest(requestId, silent = false) {
  if (!hasRole("owner", "warehouse")) { showToast("Внутренние заявки больше не используются"); return false; }
  const request = logisticsRequestById(requestId);
  if (!request || request.status !== "submitted") return false;
  let hasShortage = false;
  request.items.forEach((item) => {
    const entity = logisticsItem(item.itemId);
    const free = Math.max(0, (entity ? availableStock(entity) : 0) - reservedQuantity(item.itemId, request.id));
    item.approved = Math.min(requestItemQuantity(item), free);
    if (item.approved + .0001 < requestItemQuantity(item)) hasShortage = true;
  });
  request.status = "approved";
  request.approvedAt = new Date().toISOString();
  request.approvedBy = currentSession.name;
  saveLogisticsState();
  if (!silent) {
    renderAll();
    showToast(hasShortage ? `${request.number}: комплектация сформирована с дефицитом` : `${request.number}: количество подтверждено складом`);
  }
  return hasShortage;
}

function approveAllRequests() {
  const pending = logisticsState.requests.filter((request) => request.status === "submitted");
  if (!pending.length) { showToast("Нет новых заявок для комплектации"); return; }
  let hasShortage = false;
  pending.forEach((request) => { if (approveRequest(request.id, true)) hasShortage = true; });
  renderAll();
  switchView("inventory");
  switchStockTab("requests");
  showToast(hasShortage ? "Комплектация сформирована, дефицит отмечен в строках" : `Сформирована комплектация по ${pending.length} заявкам`);
}

function dispatchRequest(requestId) {
  if (!hasRole("owner", "warehouse")) { showToast("Внутренние перемещения больше не используются"); return; }
  const request = logisticsRequestById(requestId);
  if (!request || request.status !== "approved") return;
  const shippedTotal = requestTotalQuantity(request, "approved");
  if (!shippedTotal) { showToast("По заявке нечего отгружать: все позиции в дефиците"); return; }
  request.items.forEach((item) => {
    const quantity = requestItemQuantity(item, "approved");
    const entity = logisticsItem(item.itemId);
    if (entity) entity.stock = Math.max(0, entity.stock - quantity);
    item.shipped = quantity;
  });
  saveIngredients();
  request.status = "shipped";
  request.shippedAt = new Date().toISOString();
  request.shippedBy = currentSession.name;
  request.transferNumber = nextDocumentNumber("ВП", logisticsState.requests.filter((entry) => entry.transferNumber));
  addDocument("transfer", { warehouse: `Архивный маршрут → ${branchById(request.branchId)?.name}`, total: request.items.reduce((sum, item) => sum + requestItemQuantity(item, "shipped") * (logisticsItem(item.itemId)?.averageCost || 0), 0), description: `${request.transferNumber} · ${decimal(shippedTotal, 2)} кг · ${request.items.length} позиций`, items: request.items.map((item) => ({ itemId: item.itemId, quantity: requestItemQuantity(item, "shipped") })) });
  saveLogisticsState();
  renderAll();
  switchView("inventory");
  switchStockTab("transfer");
  showToast(`${request.transferNumber}: архивное перемещение проведено`);
}

function openReceiving(requestId) {
  if (!hasRole("owner", "branch")) { showToast("Приёмку подтверждает сотрудник точки"); return; }
  const request = logisticsRequestById(requestId);
  if (!request || request.status !== "shipped") return;
  currentReceivingId = request.id;
  const branch = branchById(request.branchId);
  $("#receivingModalTitle").textContent = `Приёмка ${request.transferNumber}`;
  $("#receivingMeta").innerHTML = `<div><span>Отправитель</span><strong>Архивный маршрут</strong></div><div><span>Получатель</span><strong>${escapeHtml(branch?.name)}</strong></div><div><span>Отгружено</span><strong>${new Date(request.shippedAt).toLocaleString("ru-RU")}</strong></div>`;
  $("#receivingItemsEditor").innerHTML = `<div class="receiving-item-head"><span>Продукт</span><span>Отправлено</span><span>Фактически</span><span>Разница</span><span>Температура</span></div>${request.items.map((item) => {
    const entity = logisticsItem(item.itemId);
    const shipped = catalogDisplayQuantity(requestItemQuantity(item, "shipped"), entity?.unit);
    const unit = catalogDisplayUnit(entity?.unit || "ед.");
    const defaultTemperature = ["Мясо", "Молочные продукты"].includes(entity?.category) ? 4 : 18;
    return `<div class="receiving-item-row" data-receiving-item="${item.itemId}" data-shipped="${shipped}" data-unit="${escapeHtml(unit)}"><div><strong>${escapeHtml(entity?.name || item.itemId)}</strong><small>${escapeHtml(entity?.category || "")}</small></div><span>${decimal(shipped, 3)} ${escapeHtml(unit)}</span><input class="receiving-actual" type="number" min="0" step="0.001" value="${shipped}" /><strong class="receiving-row-variance">0 ${escapeHtml(unit)}</strong><div class="unit-input"><input class="receiving-temperature" type="number" step="0.1" value="${defaultTemperature}" /><b>°C</b></div></div>`;
  }).join("")}`;
  $("#receivingComment").value = "";
  updateReceivingVariance();
  $("#receivingModal").classList.remove("hidden");
}

function updateReceivingVariance() {
  const variances = new Map();
  let problems = 0;
  document.querySelectorAll(".receiving-item-row").forEach((row) => {
    const shipped = Number(row.dataset.shipped);
    const actual = Math.max(0, Number(row.querySelector(".receiving-actual").value || 0));
    const variance = actual - shipped;
    const unit = row.dataset.unit || "ед.";
    const output = row.querySelector(".receiving-row-variance");
    output.textContent = `${variance > 0 ? "+" : ""}${decimal(variance, 3)} ${unit}`;
    output.className = `receiving-row-variance ${variance ? "deficit-value" : "available-value"}`;
    variances.set(unit, (variances.get(unit) || 0) + variance);
    if (Math.abs(variance) > .0001) problems += 1;
  });
  const nonzero = [...variances].filter(([, value]) => Math.abs(value) > .0001);
  $("#receivingVariance").textContent = nonzero.map(([unit, value]) => `${value > 0 ? "+" : ""}${decimal(value, 3)} ${unit}`).join(" · ") || "0";
  $("#receivingVariance").className = nonzero.length ? "deficit-value" : "available-value";
  $("#receivingProblemCount").textContent = problems;
}

function saveReceiving() {
  if (!hasRole("owner", "branch")) return;
  const request = logisticsRequestById(currentReceivingId);
  if (!request || request.status !== "shipped") return;
  if (!ensureBranchStockUnlocked(request.branchId)) return;
  logisticsState.branchStocks[request.branchId] ||= {};
  logisticsState.branchCosts[request.branchId] ||= {};
  let variance = 0;
  document.querySelectorAll(".receiving-item-row").forEach((row) => {
    const item = request.items.find((entry) => entry.itemId === row.dataset.receivingItem);
    const entity = logisticsItem(item.itemId);
    const shipped = requestItemQuantity(item, "shipped");
    const received = catalogStoredQuantity(Math.max(0, Number(row.querySelector(".receiving-actual").value || 0)), entity?.unit);
    const oldQuantity = branchStock(request.branchId, item.itemId);
    const oldCost = branchUnitCost(request.branchId, item.itemId);
    const incomingCost = logisticsItem(item.itemId)?.averageCost || oldCost;
    item.received = received;
    item.temperature = Number(row.querySelector(".receiving-temperature").value || 0);
    logisticsState.branchStocks[request.branchId][item.itemId] = oldQuantity + received;
    if (received > 0) logisticsState.branchCosts[request.branchId][item.itemId] = (oldQuantity * oldCost + received * incomingCost) / (oldQuantity + received);
    variance += received - shipped;
  });
  request.status = "received";
  request.receivedAt = new Date().toISOString();
  request.receivedBy = currentSession.name;
  request.variance = variance;
  request.receivingComment = $("#receivingComment").value.trim();
  saveLogisticsState();
  $("#receivingModal").classList.add("hidden");
  renderAll();
  switchView("inventory");
  switchStockTab("transfer");
  showToast(`${request.transferNumber}: приёмка проведена${variance ? ", есть расхождение" : " без расхождений"}`);
}

function openRequestForm() {
  showToast("Создайте заказ непосредственно поставщику");
  if (currentRole === "branch" || testMode) {
    switchView("inventory");
    switchStockTab("direct-orders");
    openDirectOrderForm();
  }
  return;
  populateBranchSelect($("#requestBranch"));
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  $("#requestNeededAt").value = tomorrow.toISOString().slice(0, 10);
  $("#requestComment").value = "";
  requestDraftItems = [{ itemId: ingredients[0]?.id, quantity: 5 }, { itemId: ingredients[1]?.id, quantity: 3 }];
  renderRequestItemsEditor();
  $("#requestModal").classList.remove("hidden");
}

function renderRequestItemsEditor() {
  $("#requestItemsEditor").innerHTML = `<div class="request-item-head"><span>Продукт</span><span>Количество</span><span>Ед.</span><span></span></div>${requestDraftItems.map((item, index) => {
    const entity = logisticsItem(item.itemId) || ingredients[0];
    return `<div class="request-item-row" data-request-item-index="${index}"><select class="request-item-product">${ingredients.map((ingredient) => `<option value="${ingredient.id}" ${ingredient.id === entity?.id ? "selected" : ""}>${escapeHtml(ingredient.name)}</option>`).join("")}</select><input class="request-item-quantity" type="number" min="0.001" step="0.001" value="${item.quantity}" /><b>${entity?.unit || "ед."}</b><button class="icon-button danger-button" data-remove-request-item="${index}" type="button" aria-label="Удалить позицию">${uiIcon("close")}</button></div>`;
  }).join("")}`;
}

function syncRequestDraft() {
  requestDraftItems = [...document.querySelectorAll(".request-item-row")].map((row) => ({ itemId: row.querySelector(".request-item-product").value, quantity: Math.max(0, Number(row.querySelector(".request-item-quantity").value || 0)) }));
}

function saveRequest() {
  if (!hasRole("owner", "branch")) return;
  syncRequestDraft();
  const itemsById = new Map();
  requestDraftItems.filter((item) => item.quantity > 0).forEach((item) => itemsById.set(item.itemId, (itemsById.get(item.itemId) || 0) + item.quantity));
  if (!itemsById.size) { showToast("Добавьте хотя бы один продукт и количество"); return; }
  const number = nextDocumentNumber("ЗТ", logisticsState.requests);
  logisticsState.requests.unshift({ id: `request-${Date.now()}`, number, branchId: $("#requestBranch").value, neededAt: $("#requestNeededAt").value, status: "submitted", createdAt: new Date().toISOString(), createdBy: currentSession.name, comment: $("#requestComment").value.trim(), items: [...itemsById].map(([itemId, requested]) => ({ itemId, requested })) });
  saveLogisticsState();
  $("#requestModal").classList.add("hidden");
  renderAll();
  switchView("inventory");
  switchStockTab("requests");
  showToast(`${number}: архивная заявка сохранена`);
}

function eligibleDirectSuppliers(branchId) {
  return suppliers.filter((supplier) => supplier.status === "active" && supplier.locations?.includes(branchId));
}

function directSupplierPrice(supplier, branchId, itemId) {
  return Number(supplier?.prices?.[branchId]?.[itemId] ?? branchUnitCost(branchId, itemId));
}

function populateDirectOrderSuppliers(branchId, selectedId = null) {
  const available = eligibleDirectSuppliers(branchId);
  $("#directOrderSupplier").innerHTML = available.length
    ? available.map((supplier) => `<option value="${supplier.id}">${escapeHtml(supplier.name)}</option>`).join("")
    : '<option value="">Нет поставщиков для этой точки</option>';
  if (available.some((supplier) => supplier.id === selectedId)) $("#directOrderSupplier").value = selectedId;
  return available;
}

function openDirectOrderForm() {
  if (currentRole !== "branch" && !testMode) { showToast("Прямой заказ создаёт сотрудник точки"); return; }
  populateBranchSelect($("#directOrderBranch"));
  const branchId = currentSession.branchId || branches[0]?.id;
  $("#directOrderBranch").value = branchId;
  const availableSuppliers = populateDirectOrderSuppliers(branchId);
  if (!availableSuppliers.length) { showToast("Главный администратор должен разрешить поставщика для этой точки"); return; }
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  $("#directOrderNeededAt").value = tomorrow.toISOString().slice(0, 10);
  $("#directOrderComment").value = "";
  const supplier = supplierById($("#directOrderSupplier").value);
  const firstStockItem = [...ingredients, ...products][0];
  directOrderDraftItems = firstStockItem ? [{ itemId: firstStockItem.id, quantity: catalogStoredQuantity(1,firstStockItem.unit), price: directSupplierPrice(supplier, branchId, firstStockItem.id) }] : [];
  renderDirectOrderItemsEditor();
  updateDirectOrderCalculation();
  $("#directOrderModal").classList.remove("hidden");
}

function directOrderItemOptions(selectedId) {
  return `<optgroup label="Ингредиенты">${ingredients.map((ingredient) => `<option value="${ingredient.id}" ${ingredient.id === selectedId ? "selected" : ""}>${escapeHtml(ingredient.name)}</option>`).join("")}</optgroup><optgroup label="Готовые товары">${products.map((product) => `<option value="${product.id}" ${product.id === selectedId ? "selected" : ""}>${escapeHtml(product.name)}</option>`).join("")}</optgroup>`;
}

function syncDirectOrderDraft() {
  directOrderDraftItems = [...document.querySelectorAll(".direct-order-item-row")].map((row) => ({
    itemId: row.querySelector(".direct-order-item-product").value,
    quantity: catalogStoredQuantity(Math.max(0, Number(row.querySelector(".direct-order-item-quantity").value || 0)),logisticsItem(row.querySelector(".direct-order-item-product").value)?.unit),
    price: catalogStoredPrice(Math.max(0, Number(row.querySelector(".direct-order-item-price").value || 0)),logisticsItem(row.querySelector(".direct-order-item-product").value)?.unit)
  }));
}

function renderDirectOrderItemsEditor() {
  $("#directOrderItemsEditor").innerHTML = `<div class="direct-order-item-head"><span>Продукт</span><span>Количество</span><span>Ед.</span><span>Ожидаемая цена</span><span>Сумма</span><span></span></div>${directOrderDraftItems.map((item, index) => {
    const entity = logisticsItem(item.itemId) || ingredients[0];
    return `<div class="direct-order-item-row" data-direct-order-item-index="${index}"><select class="direct-order-item-product">${directOrderItemOptions(entity?.id)}</select><input class="direct-order-item-quantity" type="number" min="0.001" step="0.001" value="${catalogDisplayQuantity(item.quantity,entity?.unit)}" /><b>${escapeHtml(catalogDisplayUnit(entity?.unit || "ед."))}</b><input class="direct-order-item-price" type="number" min="0.01" step="0.01" value="${catalogDisplayPrice(item.price,entity?.unit)}" /><strong class="direct-order-item-total">${money(item.quantity * item.price)}</strong><button class="icon-button danger-button" data-remove-direct-order-item="${index}" type="button" aria-label="Удалить позицию">${uiIcon("close")}</button></div>`;
  }).join("")}`;
}

function updateDirectOrderCalculation() {
  let total = 0;
  document.querySelectorAll(".direct-order-item-row").forEach((row) => {
    const entity = logisticsItem(row.querySelector(".direct-order-item-product").value);
    const quantity = Math.max(0, Number(row.querySelector(".direct-order-item-quantity").value || 0));
    const price = Math.max(0, Number(row.querySelector(".direct-order-item-price").value || 0));
    row.querySelector("b").textContent = catalogDisplayUnit(entity?.unit || "ед.");
    row.querySelector(".direct-order-item-total").textContent = money(quantity * price);
    total += quantity * price;
  });
  $("#directOrderPositionsCount").textContent = document.querySelectorAll(".direct-order-item-row").length;
  $("#directOrderEstimatedTotal").textContent = money(total);
}

async function saveDirectOrder() {
  if (currentRole !== "branch" && !testMode) return;
  syncDirectOrderDraft();
  const branchId = $("#directOrderBranch").value;
  const supplier = supplierById($("#directOrderSupplier").value);
  const items = directOrderDraftItems.filter((item) => logisticsItem(item.itemId) && item.quantity > 0 && item.price >= 0);
  if (!supplier || !supplier.locations?.includes(branchId)) { showToast("Поставщик не обслуживает выбранную точку"); return; }
  if (!items.length || items.length !== directOrderDraftItems.length) { showToast("Заполните количество у каждой позиции"); return; }
  if (new Set(items.map((item) => item.itemId)).size !== items.length) { showToast("Одна позиция добавлена дважды — объедините количество"); return; }
  if (serverMode) {
    const response = await runServerAction("order.create", {
      supplierId: supplier.id,
      neededAt: $("#directOrderNeededAt").value,
      comment: $("#directOrderComment").value.trim(),
      items: items.map((item) => ({ itemId: item.itemId, requested: item.quantity, estimatedPrice: item.price })),
    });
    if (!response) return;
    $("#directOrderModal").classList.add("hidden");
    switchView("inventory");
    switchStockTab("direct-orders");
    showToast("Заказ отправлен главному администратору");
    return;
  }
  const number = nextDocumentNumber("ЗП", logisticsState.directOrders);
  logisticsState.directOrders.unshift({
    id: `direct-order-${Date.now()}`,
    number,
    branchId,
    supplierId: supplier.id,
    supplier: supplier.name,
    neededAt: $("#directOrderNeededAt").value,
    comment: $("#directOrderComment").value.trim(),
    items: items.map((item) => ({ itemId: item.itemId, requested: item.quantity, estimatedPrice: item.price })),
    total: items.reduce((sum, item) => sum + item.quantity * item.price, 0),
    status: "submitted",
    createdAt: new Date().toISOString(),
    createdBy: currentSession.name
  });
  saveLogisticsState();
  $("#directOrderModal").classList.add("hidden");
  renderAll();
  switchView("inventory");
  switchStockTab("direct-orders");
  showToast(`${number}: заказ отправлен на согласование`);
}

async function approveDirectOrder(orderId) {
  if (currentRole !== "owner" && !testMode) { showToast("Согласование доступно главному администратору"); return; }
  const order = directOrderById(orderId);
  if (!order || order.status !== "submitted") return;
  if (serverMode) {
    const response = await runServerAction("order.approve", { id: orderId });
    if (!response) return;
    switchView("inventory");
    switchStockTab("direct-orders");
    showToast(`${order.number}: заказ согласован`);
    return;
  }
  order.status = "approved";
  order.approvedAt = new Date().toISOString();
  order.approvedBy = currentSession.name;
  saveLogisticsState();
  renderAll();
  switchView("inventory");
  switchStockTab("direct-orders");
  showToast(`${order.number}: заказ согласован`);
}

function directOrderSendMethodLabel(method) {
  return { whatsapp: "WhatsApp", email: "Email", manual: "PDF / вручную" }[method] || "Вручную";
}

function directOrderShareText(order) {
  const branch = branchById(order.branchId);
  const lines = order.items.map((item, index) => {
    const entity = logisticsItem(item.itemId);
    return `${index + 1}. ${entity?.name || item.itemId} — ${decimal(catalogDisplayQuantity(item.requested,entity?.unit), 3)} ${catalogDisplayUnit(entity?.unit || "ед.")} × ${money(catalogDisplayPrice(item.estimatedPrice,entity?.unit))} = ${money(item.requested * item.estimatedPrice)}`;
  });
  return [
    `ЗАКАЗ ПОСТАВЩИКУ ${order.number}`,
    `Получатель: ${branch?.name || "Точка"}`,
    `Поставщик: ${order.supplier}`,
    `Доставить к: ${new Date(order.neededAt).toLocaleDateString("ru-RU")}`,
    "",
    ...lines,
    "",
    `ИТОГО: ${money(order.total || 0)}`,
    order.comment ? `Условия: ${order.comment}` : "",
    `Согласовал: ${order.approvedBy || "Главный администратор"}`
  ].filter((line) => line !== "").join("\n");
}

function buildDirectOrderPrintHtml(order) {
  const supplier = supplierById(order.supplierId) || {};
  const branch = branchById(order.branchId);
  const rows = order.items.map((item, index) => {
    const entity = logisticsItem(item.itemId);
    return `<tr><td>${index + 1}</td><td><strong>${escapeHtml(entity?.name || item.itemId)}</strong></td><td>${escapeHtml(catalogDisplayUnit(entity?.unit || "ед."))}</td><td>${decimal(catalogDisplayQuantity(item.requested,entity?.unit), 3)}</td><td>${money(catalogDisplayPrice(item.estimatedPrice,entity?.unit))}</td><td><strong>${money(item.requested * item.estimatedPrice)}</strong></td></tr>`;
  }).join("");
  const supplierContacts = [supplier.contact, supplier.phone, supplier.email].filter(Boolean).map(escapeHtml).join(" · ") || "Не указаны";
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${escapeHtml(order.number)} — заказ поставщику</title><style>
    @page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;color:#26363d;font-family:Arial,sans-serif;font-size:11px}header{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:18px;border-bottom:2px solid #6549d5}.brand{display:flex;align-items:center;gap:10px}.logo{width:38px;height:38px;display:grid;place-items:center;border-radius:9px;color:white;background:#6549d5;font-size:18px;font-weight:900}.brand strong{display:block;font-size:18px}.brand span{display:block;margin-top:3px;color:#78868c;font-size:10px}.number{text-align:right}.number b{display:block;color:#6549d5;font-size:18px}.number span{display:block;margin-top:4px;color:#78868c}.parties{margin-top:18px;display:grid;grid-template-columns:1fr 1fr;gap:12px}.party{padding:13px;border:1px solid #dfe5e7;border-radius:8px}.party small,.party strong,.party span{display:block}.party small{color:#7b888e;font-size:9px;text-transform:uppercase}.party strong{margin-top:7px;font-size:13px}.party span{margin-top:5px;color:#65747b;line-height:1.45}h1{margin:24px 0 5px;font-size:21px}.subtitle{color:#718087}table{width:100%;margin-top:15px;border-collapse:collapse}th{padding:10px 8px;color:#66757c;background:#f1f3f5;font-size:9px;text-align:left;text-transform:uppercase}td{padding:11px 8px;border-bottom:1px solid #e4e9eb}th:nth-child(n+3),td:nth-child(n+3){text-align:right}.total{margin-top:14px;display:flex;justify-content:flex-end;align-items:center;gap:18px}.total span{color:#718087}.total strong{color:#6549d5;font-size:20px}.conditions{margin-top:18px;padding:12px;border:1px solid #eadbad;border-radius:8px;background:#fff9ea}.conditions strong{display:block;color:#94611e}.conditions p{margin:6px 0 0;line-height:1.5}.approval{margin-top:28px;display:grid;grid-template-columns:1fr 1fr;gap:35px}.signature{padding-top:22px;border-bottom:1px solid #7d898e}.signature span{display:block;margin-bottom:6px;color:#6e7c82;font-size:9px}.notice{margin-top:24px;padding-top:10px;border-top:1px solid #e3e8ea;color:#879399;font-size:9px;line-height:1.45}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  </style></head><body><header><div class="brand"><div class="logo">o</div><div><strong>Oimo</strong><span>Заказ на поставку продуктов</span></div></div><div class="number"><b>${escapeHtml(order.number)}</b><span>Создан ${new Date(order.createdAt).toLocaleDateString("ru-RU")}</span></div></header><div class="parties"><div class="party"><small>Поставщик</small><strong>${escapeHtml(order.supplier)}</strong><span>${supplier.inn ? `ИНН ${escapeHtml(supplier.inn)}<br>` : ""}${supplierContacts}${supplier.address ? `<br>${escapeHtml(supplier.address)}` : ""}</span></div><div class="party"><small>Получатель и место доставки</small><strong>${escapeHtml(branch?.name || "Точка")}</strong><span>Желаемая дата поставки: ${new Date(order.neededAt).toLocaleDateString("ru-RU")}<br>Заказ создал: ${escapeHtml(order.createdBy)}</span></div></div><h1>Заказ поставщику</h1><div class="subtitle">Пожалуйста, подтвердите наличие, окончательную цену и время доставки.</div><table><thead><tr><th>№</th><th>Продукт</th><th>Ед.</th><th>Количество</th><th>Цена</th><th>Сумма</th></tr></thead><tbody>${rows}</tbody></table><div class="total"><span>Ожидаемая сумма заказа</span><strong>${money(order.total || 0)}</strong></div>${order.comment ? `<div class="conditions"><strong>Условия и комментарий</strong><p>${escapeHtml(order.comment)}</p></div>` : ""}<div class="approval"><div><span>Согласовал: <strong>${escapeHtml(order.approvedBy || "Главный администратор")}</strong></span><div class="signature"></div></div><div><span>Подтверждение поставщика</span><div class="signature"></div></div></div><div class="notice">Это заказ покупателя, а не счёт поставщика. Итоговые цены, налоги и номер накладной подтверждает поставщик. При приёмке программа сравнит заказ с фактической поставкой.</div></body></html>`;
}

function openDirectOrderPrint(orderId = currentDirectSendId) {
  const order = directOrderById(orderId);
  if (!order) return "";
  const documentHtml = buildDirectOrderPrintHtml(order);
  if (testMode) return documentHtml;
  const printWindow = window.open("", "_blank", "width=1000,height=820");
  if (!printWindow) { showToast("Браузер заблокировал окно печати"); return ""; }
  printWindow.opener = null;
  printWindow.document.open();
  printWindow.document.write(documentHtml);
  printWindow.document.close();
  order.documentGeneratedAt = new Date().toISOString();
  order.documentGeneratedBy = currentSession.name;
  saveLogisticsState();
  setTimeout(() => { printWindow.focus(); printWindow.print(); }, 250);
  return documentHtml;
}

function openDirectOrderSend(orderId) {
  if (currentRole !== "branch" && !testMode) { showToast("Заказ поставщику отправляет точка"); return; }
  const order = directOrderById(orderId);
  if (!order || order.status !== "approved") return;
  const supplier = supplierById(order.supplierId) || {};
  const branch = branchById(order.branchId);
  const phoneDigits = String(supplier.phone || "").replace(/\D/g, "");
  const email = String(supplier.email || "").trim();
  currentDirectSendId = order.id;
  $("#directOrderSendTitle").textContent = `${order.number} · ${order.supplier}`;
  $("#directSendMeta").innerHTML = `<div><span>Поставщик</span><strong>${escapeHtml(order.supplier)}</strong><small>${escapeHtml([supplier.contact, supplier.phone, supplier.email].filter(Boolean).join(" · ") || "Контакты не указаны")}</small></div><div><span>Получатель</span><strong>${escapeHtml(branch?.name || "Точка")}</strong><small>${order.items.length} позиций</small></div><div><span>Доставить к</span><strong>${new Date(order.neededAt).toLocaleDateString("ru-RU")}</strong><small>Согласовал: ${escapeHtml(order.approvedBy || "—")}</small></div>`;
  $("#directSendDocumentTotal").textContent = money(order.total || 0);
  $("#directSendLines").innerHTML = '<div class="direct-send-line direct-send-line-head"><i>№</i><span>Продукт</span><span>Кол-во</span><span>Цена</span><b>Сумма</b></div>' + order.items.map((item, index) => {
    const entity = logisticsItem(item.itemId);
    return `<div class="direct-send-line"><i>${index + 1}</i><strong>${escapeHtml(entity?.name || item.itemId)}</strong><span>${decimal(catalogDisplayQuantity(item.requested,entity?.unit), 3)} ${escapeHtml(catalogDisplayUnit(entity?.unit || "ед."))}</span><span>${money(catalogDisplayPrice(item.estimatedPrice,entity?.unit))}</span><b>${money(item.requested * item.estimatedPrice)}</b></div>`;
  }).join("");
  const whatsappInput = document.querySelector('input[name="directSendChannel"][value="whatsapp"]');
  const emailInput = document.querySelector('input[name="directSendChannel"][value="email"]');
  const manualInput = document.querySelector('input[name="directSendChannel"][value="manual"]');
  whatsappInput.disabled = phoneDigits.length < 9;
  emailInput.disabled = !email;
  $("#directSendWhatsappRecipient").textContent = supplier.phone || "Телефон не указан";
  $("#directSendEmailRecipient").textContent = email || "Email не указан";
  (whatsappInput.disabled ? emailInput.disabled ? manualInput : emailInput : whatsappInput).checked = true;
  $("#directOrderSendModal").classList.remove("hidden");
}

async function sendDirectOrderToSupplier(orderId, sendMethod = "manual", sentTo = "") {
  if (currentRole !== "branch" && !testMode) { showToast("Заказ поставщику отправляет точка"); return; }
  const order = directOrderById(orderId);
  if (!order || order.status !== "approved") return;
  if (serverMode) {
    const response = await runServerAction("order.send", { id: orderId, method: sendMethod, recipient: sentTo });
    if (!response) return;
    switchView("inventory");
    switchStockTab("direct-orders");
    showToast(`${order.number}: отправлен через ${directOrderSendMethodLabel(sendMethod)}`);
    return;
  }
  order.status = "ordered";
  order.orderedAt = new Date().toISOString();
  order.orderedBy = currentSession.name;
  order.sentVia = sendMethod;
  order.sentTo = sentTo || directOrderSendMethodLabel(sendMethod);
  saveLogisticsState();
  renderAll();
  switchView("inventory");
  switchStockTab("direct-orders");
  showToast(`${order.number}: отправлен через ${directOrderSendMethodLabel(sendMethod)}`);
}

async function confirmDirectOrderSend() {
  const order = directOrderById(currentDirectSendId);
  const supplier = supplierById(order?.supplierId) || {};
  const channel = document.querySelector('input[name="directSendChannel"]:checked')?.value;
  if (!order || !channel) { showToast("Выберите способ отправки"); return; }
  let recipient = "Передан вручную";
  if (channel === "whatsapp") {
    const phone = String(supplier.phone || "").replace(/\D/g, "");
    if (phone.length < 9) { showToast("У поставщика не указан телефон"); return; }
    recipient = supplier.phone;
    if (!testMode) window.open(`https://wa.me/${phone}?text=${encodeURIComponent(directOrderShareText(order))}`, "_blank", "noopener,noreferrer");
  } else if (channel === "email") {
    if (!supplier.email) { showToast("У поставщика не указан email"); return; }
    recipient = supplier.email;
    const subject = encodeURIComponent(`Заказ поставщику ${order.number}`);
    const body = encodeURIComponent(directOrderShareText(order));
    if (!testMode) window.open(`mailto:${supplier.email}?subject=${subject}&body=${body}`, "_blank", "noopener,noreferrer");
  }
  $("#directOrderSendModal").classList.add("hidden");
  await sendDirectOrderToSupplier(order.id, channel, recipient);
  currentDirectSendId = null;
}

function openDirectReceiving(orderId) {
  if (currentRole !== "branch" && !testMode) { showToast("Прямую поставку принимает сотрудник точки"); return; }
  const order = directOrderById(orderId);
  if (!order || order.status !== "ordered") return;
  if (!ensureBranchStockUnlocked(order.branchId)) return;
  currentDirectReceivingId = order.id;
  const branch = branchById(order.branchId);
  $("#directReceivingTitle").textContent = `${order.number} · ${order.supplier}`;
  $("#directReceivingMeta").innerHTML = `<div><span>Поставщик</span><strong>${escapeHtml(order.supplier)}</strong></div><div><span>Получатель</span><strong>${escapeHtml(branch?.name || "Точка")}</strong></div><div><span>Заказано к дате</span><strong>${new Date(order.neededAt).toLocaleDateString("ru-RU")}</strong></div>`;
  const now = new Date();
  $("#directReceivingAt").value = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  $("#directReceivingInvoice").value = "";
  $("#directReceivingComment").value = "";
  $("#directReceivingItemsEditor").innerHTML = `<div class="direct-receiving-item-head"><span>Продукт</span><span>Заказано</span><span>Фактически</span><span>Цена</span><span>Температура</span><span>Сумма</span></div>${order.items.map((item) => {
    const entity = logisticsItem(item.itemId);
    return `<div class="direct-receiving-item-row" data-direct-receiving-item="${item.itemId}" data-requested="${catalogDisplayQuantity(item.requested,entity?.unit)}"><div><strong>${escapeHtml(entity?.name || item.itemId)}</strong><small>${escapeHtml(entity?.category || "")}</small></div><span>${decimal(catalogDisplayQuantity(item.requested,entity?.unit), 3)} ${escapeHtml(catalogDisplayUnit(entity?.unit || "ед."))}</span><input class="direct-receiving-actual" type="number" min="0" step="0.001" value="${catalogDisplayQuantity(item.requested,entity?.unit)}" /><input class="direct-receiving-price" type="number" min="0.01" step="0.01" value="${catalogDisplayPrice(item.estimatedPrice,entity?.unit)}" /><div class="unit-input"><input class="direct-receiving-temperature" type="number" step="0.1" value="${["Мясо", "Молочные продукты"].includes(entity?.category) ? 4 : 18}" /><b>°C</b></div><strong class="direct-receiving-line-total">${money(item.requested * item.estimatedPrice)}</strong></div>`;
  }).join("")}`;
  updateDirectReceivingCalculation();
  $("#directReceivingModal").classList.remove("hidden");
}

function updateDirectReceivingCalculation() {
  let total = 0;
  let variance = 0;
  document.querySelectorAll(".direct-receiving-item-row").forEach((row) => {
    const actual = Math.max(0, Number(row.querySelector(".direct-receiving-actual").value || 0));
    const price = Math.max(0, Number(row.querySelector(".direct-receiving-price").value || 0));
    variance += actual - Number(row.dataset.requested);
    total += actual * price;
    row.querySelector(".direct-receiving-line-total").textContent = money(actual * price);
  });
  $("#directReceivingTotal").textContent = money(total);
  $("#directReceivingVariance").textContent = `${variance > 0 ? "+" : ""}${decimal(variance, 3)} ед.`;
  $("#directReceivingVariance").className = Math.abs(variance) > .0001 ? "deficit-value" : "available-value";
}

async function saveDirectReceiving() {
  if (currentRole !== "branch" && !testMode) return;
  const order = directOrderById(currentDirectReceivingId);
  if (!order || order.status !== "ordered") return;
  const branchId = order.branchId;
  if (!ensureBranchStockUnlocked(branchId)) return;
  const supplier = supplierById(order.supplierId);
  logisticsState.branchStocks[branchId] ||= {};
  logisticsState.branchCosts[branchId] ||= {};
  supplier.prices ||= {};
  supplier.prices[branchId] ||= {};
  const receivingRows = [...document.querySelectorAll(".direct-receiving-item-row")];
  if (receivingRows.some((row) => Number(row.querySelector(".direct-receiving-actual").value || 0) > 0 && Number(row.querySelector(".direct-receiving-price").value || 0) <= 0)) {
    showToast("Укажите фактическую цену у каждой принятой позиции");
    return;
  }
  const invoiceNumber = $("#directReceivingInvoice").value.trim();
  if (serverMode && !invoiceNumber) { showToast("Укажите номер накладной поставщика"); return; }
  if (serverMode) {
    const response = await runServerAction("order.receive", {
      id: order.id,
      invoiceNumber,
      receivedAt: $("#directReceivingAt").value ? new Date($("#directReceivingAt").value).toISOString() : null,
      comment: $("#directReceivingComment").value.trim(),
      items: receivingRows.map((row) => ({
        itemId: row.dataset.directReceivingItem,
        received: catalogStoredQuantity(Number(row.querySelector(".direct-receiving-actual").value || 0),logisticsItem(row.dataset.directReceivingItem)?.unit),
        receivedPrice: catalogStoredPrice(Number(row.querySelector(".direct-receiving-price").value || 0),logisticsItem(row.dataset.directReceivingItem)?.unit),
        temperature: Number(row.querySelector(".direct-receiving-temperature").value || 0),
      })),
    });
    if (!response) return;
    $("#directReceivingModal").classList.add("hidden");
    switchView("inventory");
    switchStockTab("direct-receipts");
    showToast(`${order.number}: поставка принята и записана в журнал`);
    return;
  }
  let total = 0;
  let variance = 0;
  let acceptedPositions = 0;
  receivingRows.forEach((row) => {
    const item = order.items.find((entry) => entry.itemId === row.dataset.directReceivingItem);
    const entity = logisticsItem(item.itemId);
    const actual = catalogStoredQuantity(Math.max(0, Number(row.querySelector(".direct-receiving-actual").value || 0)),entity?.unit);
    const price = catalogStoredPrice(Math.max(0, Number(row.querySelector(".direct-receiving-price").value || 0)),entity?.unit);
    const oldQuantity = branchStock(branchId, item.itemId);
    const oldCost = branchUnitCost(branchId, item.itemId);
    item.received = actual;
    item.receivedPrice = price;
    item.temperature = Number(row.querySelector(".direct-receiving-temperature").value || 0);
    logisticsState.branchStocks[branchId][item.itemId] = oldQuantity + actual;
    if (actual > 0) {
      logisticsState.branchCosts[branchId][item.itemId] = (oldQuantity * oldCost + actual * price) / (oldQuantity + actual);
      supplier.prices[branchId][item.itemId] = price;
      acceptedPositions += 1;
    }
    total += actual * price;
    variance += actual - Number(item.requested || 0);
  });
  if (!acceptedPositions) { showToast("Укажите фактически принятое количество"); return; }
  const receivedAt = new Date($("#directReceivingAt").value);
  order.status = "received";
  order.receivedAt = Number.isNaN(receivedAt.getTime()) ? new Date().toISOString() : receivedAt.toISOString();
  order.receivedBy = currentSession.name;
  order.invoiceNumber = invoiceNumber;
  order.receivingComment = $("#directReceivingComment").value.trim();
  order.total = total;
  order.variance = variance;
  saveLogisticsState();
  saveSuppliers();
  $("#directReceivingModal").classList.add("hidden");
  renderAll();
  switchView("inventory");
  switchStockTab("direct-receipts");
  showToast(`${order.number}: поставка принята на ${money(total)}`);
}

function pointTransferSources(destinationBranchId) {
  return branches.filter((branch) => branch.id !== destinationBranchId);
}

function pointTransferItemOptions(selectedId, sourceBranchId) {
  const entities = allStockSources();
  const option = (entity) => `<option value="${entity.id}" ${entity.id === selectedId ? "selected" : ""}>${escapeHtml(entity.name)}${serverMode ? "" : ` · ${decimal(catalogDisplayQuantity(branchStock(sourceBranchId, entity.id),entity.unit), 3)} ${escapeHtml(catalogDisplayUnit(entity.unit))}`}</option>`;
  return `<optgroup label="Ингредиенты">${ingredients.map(option).join("")}</optgroup><optgroup label="Готовые товары">${products.map(option).join("")}</optgroup><optgroup label="Произведённые п/ф">${producedStockSources().map(option).join("")}</optgroup>`;
}

function syncPointTransferDraft() {
  pointTransferDraftItems = [...document.querySelectorAll(".point-transfer-item-row")].map((row) => {
    const itemId = row.querySelector(".point-transfer-item-product").value;
    const unit = logisticsItem(itemId)?.unit || 'шт';
    return {itemId,quantity:catalogStoredQuantity(Math.max(0, Number(row.querySelector(".point-transfer-item-quantity").value || 0)),unit)};
  });
}

function renderPointTransferItemsEditor() {
  const sourceBranchId = $("#pointTransferSource").value;
  $("#pointTransferItemsEditor").innerHTML = `<div class="point-transfer-item-head"><span>Продукт</span><span>Запросить</span><span>Ед.</span><span></span></div>${pointTransferDraftItems.map((item, index) => {
    const entity = logisticsItem(item.itemId) || ingredients[0] || products[0];
    return `<div class="point-transfer-item-row" data-point-transfer-item="${index}"><select class="point-transfer-item-product">${pointTransferItemOptions(entity?.id, sourceBranchId)}</select><input class="point-transfer-item-quantity" type="number" min="0.001" step="0.001" value="${catalogDisplayQuantity(item.quantity,entity?.unit||'шт')}" /><b>${escapeHtml(catalogDisplayUnit(entity?.unit || "ед."))}</b><button class="icon-button danger-button" data-remove-point-transfer-item="${index}" type="button" aria-label="Удалить позицию">${uiIcon("close")}</button></div>`;
  }).join("")}`;
}

function updatePointTransferCalculation() {
  let quantity = 0;
  document.querySelectorAll(".point-transfer-item-row").forEach((row) => {
    const entity = logisticsItem(row.querySelector(".point-transfer-item-product").value);
    const requested = Math.max(0, Number(row.querySelector(".point-transfer-item-quantity").value || 0));
    row.querySelector("b").textContent = catalogDisplayUnit(entity?.unit || "ед.");
    quantity += requested;
  });
  $("#pointTransferPositionsCount").textContent = document.querySelectorAll(".point-transfer-item-row").length;
  $("#pointTransferQuantityTotal").textContent = `${decimal(quantity, 3)} ед.`;
}

function openPointTransferForm() {
  if (currentRole !== "branch" && !testMode) { showToast("Запрос на перемещение создаёт точка-получатель"); return; }
  const destinationBranchId = currentSession.branchId || pendingOwnerObjectScope || branches[0]?.id;
  const sources = pointTransferSources(destinationBranchId);
  switchView("inventory");
  switchStockTab("point-transfers");
  if (!sources.length) { showToast("Для перемещения добавьте в систему вторую точку"); return; }
  $("#pointTransferDestination").innerHTML = `<option value="${destinationBranchId}">${escapeHtml(branchById(destinationBranchId)?.name || "Точка")}</option>`;
  $("#pointTransferSource").innerHTML = sources.map((branch) => `<option value="${branch.id}">${escapeHtml(branch.name)}</option>`).join("");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  $("#pointTransferNeededAt").value = tomorrow.toISOString().slice(0, 10);
  $("#pointTransferComment").value = "";
  const sourceBranchId = $("#pointTransferSource").value;
  const firstEntity = serverMode ? ingredients[0] || products[0] : [...ingredients, ...products].find((entity) => branchStock(sourceBranchId, entity.id) > 0) || ingredients[0] || products[0];
  pointTransferDraftItems = firstEntity ? [{ itemId: firstEntity.id, quantity: catalogStoredQuantity(1,firstEntity.unit||'шт') }] : [];
  renderPointTransferItemsEditor();
  updatePointTransferCalculation();
  $("#pointTransferModal").classList.remove("hidden");
}

async function savePointTransfer() {
  if (currentRole !== "branch" && !testMode) return;
  syncPointTransferDraft();
  const sourceBranchId = $("#pointTransferSource").value;
  const destinationBranchId = $("#pointTransferDestination").value;
  const items = pointTransferDraftItems.filter((item) => logisticsItem(item.itemId) && item.quantity > 0);
  if (!branchById(sourceBranchId) || !branchById(destinationBranchId) || sourceBranchId === destinationBranchId) { showToast("Выберите другую точку-отправителя"); return; }
  if (!items.length || items.length !== pointTransferDraftItems.length) { showToast("Укажите количество каждой позиции"); return; }
  if (new Set(items.map((item) => item.itemId)).size !== items.length) { showToast("Одна позиция добавлена дважды — объедините количество"); return; }
  if (serverMode) {
    const response = await runServerAction("transfer.create", {
      sourceBranchId,
      neededAt: $("#pointTransferNeededAt").value,
      comment: $("#pointTransferComment").value.trim(),
      items: items.map((item) => ({ itemId: item.itemId, requested: item.quantity }))
    });
    if (!response) return;
    $("#pointTransferModal").classList.add("hidden");
    switchView("inventory");
    switchStockTab("point-transfers");
    showToast("Запрос на перемещение отправлен на согласование");
    return;
  }
  const number = nextDocumentNumber("МТ", logisticsState.pointTransfers);
  logisticsState.pointTransfers.unshift({
    id: `point-transfer-${Date.now()}`,
    number,
    sourceBranchId,
    destinationBranchId,
    neededAt: $("#pointTransferNeededAt").value,
    comment: $("#pointTransferComment").value.trim(),
    items: items.map((item) => ({ itemId: item.itemId, requested: item.quantity })),
    status: "submitted",
    createdAt: new Date().toISOString(),
    createdBy: currentSession.name
  });
  saveLogisticsState();
  $("#pointTransferModal").classList.add("hidden");
  renderAll();
  switchView("inventory");
  switchStockTab("point-transfers");
  showToast(`${number}: запрос на перемещение отправлен на согласование`);
}

function reservedPointTransferQuantity(sourceBranchId, itemId, excludedTransferId = null) {
  return logisticsState.pointTransfers
    .filter((transfer) => transfer.id !== excludedTransferId && transfer.sourceBranchId === sourceBranchId && transfer.status === "approved")
    .flatMap((transfer) => transfer.items)
    .filter((item) => item.itemId === itemId)
    .reduce((sum, item) => sum + Number(item.approved || 0), 0);
}

async function approvePointTransfer(transferId) {
  if (currentRole !== "owner" && !testMode) { showToast("Перемещение согласует главный администратор"); return; }
  const transfer = pointTransferById(transferId);
  if (!transfer || transfer.status !== "submitted") return;
  if (serverMode) {
    const response = await runServerAction("transfer.approve", { id: transferId });
    if (!response) return;
    switchView("inventory");
    switchStockTab("point-transfers");
    showToast(`${transfer.number}: перемещение согласовано по доступному остатку`);
    return;
  }
  let approvedTotal = 0;
  let hasShortage = false;
  transfer.items.forEach((item) => {
    const free = Math.max(0, branchStock(transfer.sourceBranchId, item.itemId) - reservedPointTransferQuantity(transfer.sourceBranchId, item.itemId, transfer.id));
    item.approved = Math.min(Number(item.requested || 0), free);
    approvedTotal += item.approved;
    if (item.approved + .0001 < Number(item.requested || 0)) hasShortage = true;
  });
  if (!approvedTotal) { showToast("На точке-отправителе нет доступного остатка"); return; }
  transfer.status = "approved";
  transfer.approvedAt = new Date().toISOString();
  transfer.approvedBy = currentSession.name;
  transfer.hasShortage = hasShortage;
  saveLogisticsState();
  renderAll();
  switchView("inventory");
  switchStockTab("point-transfers");
  showToast(hasShortage ? `${transfer.number}: согласовано частично из-за остатка` : `${transfer.number}: перемещение согласовано`);
}

async function dispatchPointTransfer(transferId) {
  const transfer = pointTransferById(transferId);
  if (!transfer || transfer.status !== "approved") return;
  if (!testMode && (currentRole !== "branch" || currentSession.branchId !== transfer.sourceBranchId)) { showToast("Отгрузку подтверждает точка-отправитель"); return; }
  if (!ensureBranchStockUnlocked(transfer.sourceBranchId)) return;
  if (serverMode) {
    const response = await runServerAction("transfer.dispatch", { id: transferId });
    if (!response) return;
    switchView("inventory");
    switchStockTab("point-transfers");
    showToast(`${transfer.number}: товар отгружен на точку-получатель`);
    return;
  }
  let shippedTotal = 0;
  let totalCost = 0;
  transfer.items.forEach((item) => {
    const shipped = Math.min(Number(item.approved || 0), branchStock(transfer.sourceBranchId, item.itemId));
    const unitCost = branchUnitCost(transfer.sourceBranchId, item.itemId);
    item.shipped = shipped;
    item.unitCost = unitCost;
    logisticsState.branchStocks[transfer.sourceBranchId][item.itemId] = Math.max(0, branchStock(transfer.sourceBranchId, item.itemId) - shipped);
    shippedTotal += shipped;
    totalCost += shipped * unitCost;
  });
  if (!shippedTotal) { showToast("Нет доступного остатка для отгрузки"); return; }
  transfer.status = "shipped";
  transfer.shippedAt = new Date().toISOString();
  transfer.shippedBy = currentSession.name;
  transfer.totalCost = totalCost;
  saveLogisticsState();
  renderAll();
  switchView("inventory");
  switchStockTab("point-transfers");
  showToast(`${transfer.number}: товар отгружен на ${branchById(transfer.destinationBranchId)?.short || "точку"}`);
}

function openPointTransferReceiving(transferId) {
  const transfer = pointTransferById(transferId);
  if (!transfer || transfer.status !== "shipped") return;
  if (!testMode && (currentRole !== "branch" || currentSession.branchId !== transfer.destinationBranchId)) { showToast("Приёмку подтверждает точка-получатель"); return; }
  if (!ensureBranchStockUnlocked(transfer.destinationBranchId)) return;
  currentPointTransferReceivingId = transfer.id;
  const source = branchById(transfer.sourceBranchId);
  const destination = branchById(transfer.destinationBranchId);
  $("#pointTransferReceivingTitle").textContent = `${transfer.number} · приёмка`;
  $("#pointTransferReceivingMeta").innerHTML = `<div><span>Отправитель</span><strong>${escapeHtml(source?.name || "Точка")}</strong></div><div><span>Получатель</span><strong>${escapeHtml(destination?.name || "Точка")}</strong></div><div><span>Отгружено</span><strong>${new Date(transfer.shippedAt).toLocaleString("ru-RU")}</strong></div>`;
  $("#pointTransferReceivingComment").value = "";
  $("#pointTransferReceivingItems").innerHTML = `<div class="point-transfer-receiving-head"><span>Продукт</span><span>Отгружено</span><span>Фактически</span><span>Ед.</span><span>Разница</span></div>${transfer.items.filter((item) => Number(item.shipped || 0) > 0).map((item) => {
    const entity = logisticsItem(item.itemId);
    const unit=entity?.unit||'шт', factor=CatalogUnits.factor(unit);
    return `<div class="point-transfer-receiving-row" data-point-transfer-receiving-item="${item.itemId}" data-shipped="${item.shipped}" data-quantity-scale="${factor}"><div><strong>${escapeHtml(entity?.name || item.itemId)}</strong><small>${money(catalogDisplayPrice(item.unitCost || 0,unit))} / ${escapeHtml(catalogDisplayUnit(unit))}</small></div><span>${decimal(catalogDisplayQuantity(item.shipped,unit),3)}</span><input class="point-transfer-receiving-actual" type="number" min="0" max="${catalogDisplayQuantity(item.shipped,unit)}" step="0.001" value="${catalogDisplayQuantity(item.shipped,unit)}" /><b>${escapeHtml(catalogDisplayUnit(unit))}</b><strong class="point-transfer-row-variance available-value">0</strong></div>`;
  }).join("")}`;
  updatePointTransferReceivingCalculation();
  $("#pointTransferReceivingModal").classList.remove("hidden");
}

function updatePointTransferReceivingCalculation() {
  let acceptedPositions = 0;
  let variance = 0;
  document.querySelectorAll(".point-transfer-receiving-row").forEach((row) => {
    const shipped = Number(row.dataset.shipped || 0)*Number(row.dataset.quantityScale||1);
    const actual = Math.max(0, Number(row.querySelector(".point-transfer-receiving-actual").value || 0));
    const difference = actual - shipped;
    if (actual > 0) acceptedPositions += 1;
    variance += difference;
    const output = row.querySelector(".point-transfer-row-variance");
    output.textContent = `${difference > 0 ? "+" : ""}${decimal(difference, 3)}`;
    output.className = `point-transfer-row-variance ${difference ? "deficit-value" : "available-value"}`;
  });
  $("#pointTransferAcceptedPositions").textContent = acceptedPositions;
  $("#pointTransferReceivingVariance").textContent = `${variance > 0 ? "+" : ""}${decimal(variance, 3)} ед.`;
  $("#pointTransferReceivingVariance").className = variance ? "deficit-value" : "available-value";
}

async function savePointTransferReceiving() {
  const transfer = pointTransferById(currentPointTransferReceivingId);
  if (!transfer || transfer.status !== "shipped") return;
  if (!testMode && (currentRole !== "branch" || currentSession.branchId !== transfer.destinationBranchId)) return;
  const rows = [...document.querySelectorAll(".point-transfer-receiving-row")];
  if (rows.some((row) => Number(row.querySelector(".point-transfer-receiving-actual").value || 0) > Number(row.dataset.shipped || 0)*Number(row.dataset.quantityScale||1) + .0001)) { showToast("Принятое количество не может быть больше отгруженного"); return; }
  if (!rows.some((row) => Number(row.querySelector(".point-transfer-receiving-actual").value || 0) > 0)) { showToast("Укажите фактически принятое количество"); return; }
  if (serverMode) {
    const response = await runServerAction("transfer.receive", {
      id: transfer.id,
      comment: $("#pointTransferReceivingComment").value.trim(),
      items: rows.map((row) => ({
        itemId: row.dataset.pointTransferReceivingItem,
        received: catalogStoredQuantity(Math.max(0, Number(row.querySelector(".point-transfer-receiving-actual").value || 0)),logisticsItem(row.dataset.pointTransferReceivingItem)?.unit||'шт')
      }))
    });
    if (!response) return;
    currentPointTransferReceivingId = null;
    $("#pointTransferReceivingModal").classList.add("hidden");
    switchView("inventory");
    switchStockTab("point-transfers");
    showToast(`${transfer.number}: перемещение принято`);
    return;
  }
  const branchId = transfer.destinationBranchId;
  if (!ensureBranchStockUnlocked(branchId)) return;
  logisticsState.branchStocks[branchId] ||= {};
  logisticsState.branchCosts[branchId] ||= {};
  let variance = 0;
  let acceptedCost = 0;
  rows.forEach((row) => {
    const item = transfer.items.find((entry) => entry.itemId === row.dataset.pointTransferReceivingItem);
    const shipped = Number(item.shipped || 0);
    const actual = catalogStoredQuantity(Math.max(0, Number(row.querySelector(".point-transfer-receiving-actual").value || 0)),logisticsItem(item.itemId)?.unit||'шт');
    const incomingCost = Number(item.unitCost || 0);
    const oldQuantity = branchStock(branchId, item.itemId);
    const oldCost = branchUnitCost(branchId, item.itemId);
    item.received = actual;
    logisticsState.branchStocks[branchId][item.itemId] = oldQuantity + actual;
    if (actual > 0) logisticsState.branchCosts[branchId][item.itemId] = (oldQuantity * oldCost + actual * incomingCost) / (oldQuantity + actual);
    variance += actual - shipped;
    acceptedCost += actual * incomingCost;
  });
  transfer.status = "received";
  transfer.receivedAt = new Date().toISOString();
  transfer.receivedBy = currentSession.name;
  transfer.receivingComment = $("#pointTransferReceivingComment").value.trim();
  transfer.variance = variance;
  transfer.acceptedCost = acceptedCost;
  saveLogisticsState();
  currentPointTransferReceivingId = null;
  $("#pointTransferReceivingModal").classList.add("hidden");
  renderAll();
  switchView("inventory");
  switchStockTab("point-transfers");
  showToast(`${transfer.number}: перемещение принято${variance ? `, расхождение ${decimal(variance, 3)} ед.` : " без расхождений"}`);
}

function openBatchForm(recipeId = null, branchId = null) {
  if (serverMode && currentRole !== "branch") { showToast("Выпуск продукции подтверждает только управляющий точки"); return; }
  if (!hasRole("owner", "branch")) { showToast("Выпуск продукции доступен только точке"); return; }
  populateBranchSelect($("#batchBranch"));
  if (branchId) $("#batchBranch").value = branchId;
  else if ($("#productionBranchSelect")?.value) $("#batchBranch").value = $("#productionBranchSelect").value;
  if (!ensureBranchStockUnlocked($("#batchBranch").value)) return;
  $("#batchRecipe").innerHTML = recipes.map((recipe) => `<option value="${recipe.id}">${escapeHtml(recipe.name)} · выход ${decimal(Number(recipe.yield || 0)/1000,3)} ${recipe.yieldUnit === 'л' ? 'л' : 'кг'}</option>`).join("");
  if (recipeId) $("#batchRecipe").value = String(recipeId);
  const recipe = recipes.find((entry) => Number(entry.id) === Number($("#batchRecipe").value)) || recipes[0];
  const suggestedPortions = recipe ? plannedRecipePortions(recipe, $("#batchBranch").value) : 0;
  $("#batchWeight").value = recipe ? Number(((suggestedPortions || 1) * recipe.yield / 1000).toFixed(3)) : 1;
  $("#batchWeightUnit").textContent = recipe?.yieldUnit === 'л' ? 'л' : 'кг';
  updateBatchCalculation();
  $("#batchModal").classList.remove("hidden");
}

function updateBatchCalculation() {
  const recipe = recipes.find((entry) => Number(entry.id) === Number($("#batchRecipe").value));
  const branchId = $("#batchBranch").value;
  const weight = Math.max(0, Number($("#batchWeight").value || 0));
  if (!recipe) return;
  $("#batchWeightUnit").textContent = recipe.yieldUnit === 'л' ? 'л' : 'кг';
  const equivalent = weight * 1000 / recipe.yield;
  $("#batchPortions").textContent = `${decimal(equivalent, 1)} порций`;
  $("#batchCost").textContent = money(recipeCostForBranch(recipe, branchId) * equivalent);
  $("#batchRequirements").innerHTML = stockRecipeComponents(recipe).map((component) => {
    const entity = logisticsItem(component.ingredientId);
    const required = storedComponentQuantity(component,componentGross(component) / 1000 * equivalent);
    const available = branchStock(branchId, component.ingredientId);
    const shownRequired = catalogDisplayQuantity(required,entity?.unit || 'кг');
    const shownAvailable = catalogDisplayQuantity(available,entity?.unit || 'кг');
    return `<div><span>${escapeHtml(entity?.name || component.ingredientId)}</span><b class="${required > available + .0001 ? "low" : ""}">${decimal(shownRequired, 3)} ${escapeHtml(catalogDisplayUnit(entity?.unit || "ед."))} <small>из ${decimal(shownAvailable, 3)}</small></b></div>`;
  }).join("");
}

async function saveBatch() {
  if ($("#saveBatchButton").disabled) return;
  if (!hasRole("owner", "branch")) return;
  const recipe = recipes.find((entry) => Number(entry.id) === Number($("#batchRecipe").value));
  const branchId = $("#batchBranch").value;
  const weight = Math.max(0, Number($("#batchWeight").value || 0));
  if (!recipe || !weight) return;
  if (!ensureBranchStockUnlocked(branchId)) return;
  const equivalent = weight * 1000 / recipe.yield;
  const shortage = stockRecipeComponents(recipe).find((component) => {
    return storedComponentQuantity(component,componentGross(component) / 1000 * equivalent) > branchStock(branchId, component.ingredientId) + .0001;
  });
  if (shortage) { showToast(`На точке недостаточно «${logisticsItem(shortage.ingredientId)?.name || "сырья"}»`); return; }
  if (serverMode) {
    $("#saveBatchButton").disabled = true;
    let response;
    try { response = await runServerAction("batch.create", { recipeId: recipe.id, weight }); }
    finally { $("#saveBatchButton").disabled = false; }
    if (!response) return;
    $("#batchModal").classList.add("hidden");
    switchView("logistics");
    switchProductionTab("record");
    showToast(`Выпущено ${decimal(weight, 3)} ${recipe.yieldUnit === 'л' ? 'л' : 'кг'} «${recipe.name}»`);
    return;
  }
  stockRecipeComponents(recipe).forEach((component) => {
    const required = storedComponentQuantity(component,componentGross(component) / 1000 * equivalent);
    logisticsState.branchStocks[branchId][component.ingredientId] = Math.max(0, branchStock(branchId, component.ingredientId) - required);
  });
  const number = nextDocumentNumber("АП", logisticsState.batches);
  logisticsState.batches.unshift({ id: `batch-${Date.now()}`, number, branchId, recipeId: recipe.id, actualWeight: weight, transferredWeight: 0, status: "kitchen", createdAt: new Date().toISOString(), createdBy: currentSession.name, cost: recipeCostForBranch(recipe, branchId) * equivalent });
  saveLogisticsState();
  $("#batchModal").classList.add("hidden");
  renderAll();
  $("#productionBranchSelect").value = branchId;
  switchView("logistics");
  switchProductionTab("record");
  renderProductionRecord();
  showToast(`${number}: выпущено ${decimal(weight, 2)} кг «${recipe.name}»`);
}

async function openServingTransfer(batchId) {
  const batch = logisticsBatchById(batchId);
  if (!batch) return;
  currentServingBatchId = batch.id;
  if (serverMode) {
    try {
      const data = await window.AshkanaApi.productionContext(batch.branchId);
      $("#servingReceiver").innerHTML = '<option value="">Выберите получателя</option>'+(data.recipients||[]).map(person=>`<option value="${escapeHtml(person.id)}">${escapeHtml(person.name)}</option>`).join('');
      $("#servingTransferModal").dataset.requestId = crypto.randomUUID();
    } catch(error) { showToast(error.message); return; }
  }
  const recipe = recipes.find((entry) => Number(entry.id) === Number(batch.recipeId));
  const remaining = Math.max(0, (batch.kitchenAvailableWeight != null ? Number(batch.kitchenAvailableWeight) : Number(batch.actualWeight) - Number(batch.transferredWeight || 0)));
  $("#servingTransferTitle").textContent = `${recipe?.name || "Блюдо"} · ${batch.number}`;
  $("#servingTransferWeight").value = Number(remaining.toFixed(3));
  $("#servingTransferWeight").max = remaining;
  $("#servingTransferTemperature").value = recipe?.category === "Салаты" ? 7 : 65;
  $("#servingLine").value = recipe?.category === "Салаты" ? "Холодная витрина · салаты" : recipe?.category === "Первые" ? "Линия №2 · супы" : "Линия №1 · горячие блюда";
  updateServingTransferCalculation();
  $("#servingTransferModal").classList.remove("hidden");
}

function updateServingTransferCalculation() {
  const batch = logisticsBatchById(currentServingBatchId);
  const recipe = recipes.find((entry) => Number(entry.id) === Number(batch?.recipeId));
  const weight = Math.max(0, Number($("#servingTransferWeight").value || 0));
  $("#servingTransferPortions").textContent = `${recipe ? Math.floor(weight * 1000 / recipe.yield) : 0} порций`;
}

async function saveServingTransfer() {
  const batch = logisticsBatchById(currentServingBatchId);
  if (!batch) return;
  const remaining = Math.max(0, (batch.kitchenAvailableWeight != null ? Number(batch.kitchenAvailableWeight) : Number(batch.actualWeight) - Number(batch.transferredWeight || 0)));
  const weight = Number($("#servingTransferWeight").value);
  if(!Number.isFinite(weight)||weight<=0){showToast('Укажите вес передачи больше нуля в килограммах');return;}
  if(weight>remaining+1e-9){showToast(`Недостаточно готового блюда: доступно ${decimal(remaining,3)} кг. Исправьте вес передачи.`);return;}
  if (serverMode) {
    const response = await runServerAction("batch.transfer", {
      id: batch.id,
      weight,
      temperature: Number($("#servingTransferTemperature").value || 0),
      line: $("#servingLine").value,
      recipientId: $("#servingReceiver").value,
      requestId: $("#servingTransferModal").dataset.requestId
    });
    if (!response) return;
    $("#servingTransferModal").classList.add("hidden");
    switchView("logistics");
    switchProductionTab("record");
    showToast(`${batch.number}: отправлено на приёмку ${decimal(weight, 3)} кг`);
    return;
  }
  batch.transferredWeight = Number(batch.transferredWeight || 0) + weight;
  batch.status = batch.transferredWeight + .001 >= Number(batch.actualWeight) ? "serving" : "partial";
  batch.servingTemperature = Number($("#servingTransferTemperature").value || 0);
  batch.servingLine = $("#servingLine").value;
  batch.servingReceiver = $("#servingReceiver").value.trim();
  batch.transferredAt = new Date().toISOString();
  saveLogisticsState();
  $("#servingTransferModal").classList.add("hidden");
  renderAll();
  switchView("logistics");
  switchProductionTab("record");
  showToast(`${batch.number}: на раздачу передано ${decimal(weight, 3)} кг`);
}

function openServingClose(batchId) {
  const batch = logisticsBatchById(batchId);
  if (!batch || !batch.transferredWeight) return;
  if (serverMode && batch.custodyVersion) { openCustodyJournal(); showToast("Оформите пересчёт, списание остатков и закрытие в журнале витрины"); return; }
  currentServingCloseId = batch.id;
  const recipe = recipes.find((entry) => Number(entry.id) === Number(batch.recipeId));
  const theoreticalPortions = recipe ? Math.floor(Number(batch.transferredWeight) * 1000 / recipe.yield) : 0;
  const suggestedSold = serverMode ? Number(batch.soldPortions || 0) : Math.floor(theoreticalPortions * .88);
  const suggestedRemainder = recipe ? Math.max(0, Number(batch.transferredWeight) - suggestedSold * recipe.yield / 1000) : 0;
  $("#servingCloseTitle").textContent = `${recipe?.name || "Блюдо"} · ${batch.number}`;
  $("#servingSoldPortions").value = suggestedSold;
  $("#servingSoldPortions").readOnly = serverMode;
  $("#servingRemainingWeight").value = Number(suggestedRemainder.toFixed(3));
  updateServingCloseBalance();
  $("#servingCloseModal").classList.remove("hidden");
}

function updateServingCloseBalance() {
  const batch = logisticsBatchById(currentServingCloseId);
  const recipe = recipes.find((entry) => Number(entry.id) === Number(batch?.recipeId));
  if (!batch || !recipe) return;
  const transferred = Number(batch.transferredWeight || 0);
  const portions = Math.max(0, Number($("#servingSoldPortions").value || 0));
  const remaining = Math.max(0, Number($("#servingRemainingWeight").value || 0));
  const used = portions * recipe.yield / 1000;
  const variance = transferred - used - remaining;
  $("#servingCloseTransferred").textContent = `${decimal(transferred, 3)} кг`;
  $("#servingCloseUsed").textContent = `${decimal(used, 3)} кг`;
  $("#servingCloseVariance").textContent = `${variance > 0 ? "+" : ""}${decimal(variance, 3)} кг`;
  $("#servingCloseVariance").className = Math.abs(variance) > .01 ? "deficit-value" : "available-value";
}

async function saveServingClose() {
  const batch = logisticsBatchById(currentServingCloseId);
  const recipe = recipes.find((entry) => Number(entry.id) === Number(batch?.recipeId));
  if (!batch || !recipe) return;
  const portions = Math.max(0, Number($("#servingSoldPortions").value || 0));
  const remaining = Math.max(0, Number($("#servingRemainingWeight").value || 0));
  if (remaining > Number(batch.transferredWeight) + .001) { showToast("Остаток не может быть больше переданного веса"); return; }
  if (serverMode) {
    const response = await runServerAction("batch.close", {
      id: batch.id,
      remainingWeight: remaining,
      remainderAction: $("#servingRemainderAction").value
    });
    if (!response) return;
    $("#servingCloseModal").classList.add("hidden");
    switchView("logistics");
    switchProductionTab("record");
    showToast(`${batch.number}: выдача закрыта, по кассе ${portions} порций`);
    return;
  }
  batch.servedPortions = portions;
  batch.remainingWeight = remaining;
  batch.remainderAction = $("#servingRemainderAction").value;
  batch.massVariance = Number(batch.transferredWeight) - portions * recipe.yield / 1000 - remaining;
  batch.status = "closed";
  batch.closedAt = new Date().toISOString();
  saveLogisticsState();
  $("#servingCloseModal").classList.add("hidden");
  renderAll();
  switchView("logistics");
  switchProductionTab("record");
  showToast(`${batch.number}: выдача закрыта, по кассе ${portions} порций`);
}

function analyticsDateValue(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function analyticsInputDate(value, endOfDay = false) {
  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function saleUnitCost(sale, item) {
  if (Number.isFinite(Number(item.unitCost))) return Math.max(0, Number(item.unitCost));
  const recipe = recipes.find((entry) => String(entry.id) === String(item.id));
  if (recipe) return recipeCostForBranch(recipe, sale.branchId);
  const product = products.find((entry) => String(entry.id) === String(item.id));
  return product ? branchUnitCost(sale.branchId, product.id) : 0;
}

function saleCost(sale) {
  return (sale.items || []).reduce((sum, item) => sum + saleUnitCost(sale, item) * Number(item.quantity || 0), 0);
}

function isExternalSale(sale) {
  return sale.paymentMethod === "external" || sale.source === "external";
}

function analyticsUnit(value, fallback = "шт") {
  const unit = (String(value ?? "").trim() || fallback).toLocaleLowerCase("ru").replace(/\.$/, "");
  return ({ "пор": "порция", "порц": "порция", "порции": "порция", "порций": "порция", "штука": "шт", "штуки": "шт", "штук": "шт" })[unit] || unit;
}

function saleLineUnit(line) {
  const recipe = recipes.find((item) => String(item.id) === String(line.id));
  const product = products.find((item) => String(item.id) === String(line.id));
  return catalogDisplayUnit(analyticsUnit(line.unit, recipe ? "порция" : product?.unit || "шт"));
}

function saleLineQuantity(line) {
  const recipe = recipes.find((item) => String(item.id) === String(line.id));
  const product = products.find((item) => String(item.id) === String(line.id));
  const unit = analyticsUnit(line.unit, recipe ? "порция" : product?.unit || "шт");
  return catalogDisplayQuantity(Number(line.quantity || 0), unit);
}

function saleLineRevenue(line, fallbackPrice = 0) {
  if (line.total != null && line.total !== "" && Number.isFinite(Number(line.total))) return Number(line.total);
  return Number(line.price ?? fallbackPrice) * Number(line.quantity || 0);
}

function salesMetrics(sales) {
  const revenue = sales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);
  const cost = sales.reduce((sum, sale) => sum + saleCost(sale), 0);
  const receipts = sales.filter((sale) => !sale._reportRefund && !isExternalSale(sale));
  const receiptRevenue = receipts.reduce((sum, sale) => sum + Number(sale.total || 0), 0);
  const quantities = new Map();
  sales.forEach((sale) => (sale.items || []).forEach((item) => {
    const unit = saleLineUnit(item);
    quantities.set(unit, (quantities.get(unit) || 0) + saleLineQuantity(item));
  }));
  return { revenue, cost, profit: revenue - cost, receipts: receipts.length,
    refunds: sales.filter((sale) => sale._reportRefund).length,
    imports: sales.filter((sale) => !sale._reportRefund && isExternalSale(sale)).length,
    quantities: [...quantities].map(([unit, quantity]) => ({ unit, quantity })), average: receipts.length ? receiptRevenue / receipts.length : 0 };
}

function saleReportingDate(value) {
  const original = new Date(value);
  if (Number.isNaN(original.getTime()) || !companyGeneralSettings.timezone) return original;
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: companyGeneralSettings.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(original).map(p => [p.type, p.value]));
  const date = new Date(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
  const [hours, minutes] = (companyGeneralSettings.shiftEnd || "00:00").split(":").map(Number);
  date.setMinutes(date.getMinutes() - hours * 60 - minutes);
  return date;
}
function filterSalesByRange(sales, from, to, branchId = "all", dateField = "createdAt") {
  return sales.filter((sale) => {
    const date = saleReportingDate(sale[dateField]);
    return !Number.isNaN(date.getTime()) && date >= from && date <= to && (branchId === "all" || String(sale.branchId) === String(branchId));
  });
}

function saleRefundUnitCost(sale, item) {
  // Match the stock restored by sale.refund; prepared food stays consumed.
  if (products.some((product) => String(product.id) === String(item.id))) return Math.max(0, Number(item.unitCost || 0));
  if (item.ingredientAllocations?.length || (item.batchAllocations || []).some((row) => row.lotId && !String(row.lotId).startsWith("legacy-"))) return 0;
  return saleUnitCost(sale, item);
}

function salesPeriodEvents(sales, from, to, branchId = "all") {
  const sold = filterSalesByRange(sales, from, to, branchId);
  const refunds = filterSalesByRange(sales.filter((sale) => sale.refundedAt), from, to, branchId, "refundedAt");
  // These copies are used only in aggregates. The receipt archive keeps the
  // original records and never receives a second, invented receipt.
  return [...sold, ...refunds.map((sale) => ({
    ...sale, id: `refund:${sale.id}`, originalSaleId: sale.id, _reportRefund: true,
    createdAt: sale.refundedAt, total: -Number(sale.total || 0), subtotal: -Number(sale.subtotal || 0),
    discountAmount: -Number(sale.discountAmount || 0), serviceAmount: -Number(sale.serviceAmount || 0),
    deliveryAmount: -Number(sale.deliveryAmount || 0), rounding: -Number(sale.rounding || 0),
    payments: salePaymentParts(sale).map((part) => ({ ...part, amount: -Number(part.amount || 0) })),
    items: (sale.items || []).map((item) => ({ ...item, quantity: -Number(item.quantity || 0),
      total: -saleLineRevenue(item), unitCost: saleRefundUnitCost(sale, item) }))
  }))];
}

function itemAnalyticsRows(sales, includeEmpty = false) {
  const catalog = [
    ...recipes.map((item) => ({ ...item, itemType: "recipe", catalogKey: `recipe:${item.id}` })),
    ...products.map((item) => ({ ...item, itemType: "product", catalogKey: `product:${item.id}` }))
  ];
  const rows = new Map();
  const soldCatalogKeys = new Set();
  sales.forEach((sale) => (sale.items || []).forEach((line) => {
    const recipe = recipes.find((item) => String(item.id) === String(line.id));
    const product = products.find((item) => String(item.id) === String(line.id));
    const item = recipe || product;
    if (!item) return;
    const catalogKey = `${recipe ? "recipe" : "product"}:${item.id}`;
    const sourceUnit = analyticsUnit(line.unit, recipe ? "порция" : item.unit || "шт");
    const unit = catalogDisplayUnit(sourceUnit);
    const key = `${catalogKey}:${unit}`;
    if (!rows.has(key)) rows.set(key, { item: { ...item, itemType: recipe ? "recipe" : "product", catalogKey: key }, unit, quantity: 0, revenue: 0, cost: 0, profit: 0 });
    soldCatalogKeys.add(catalogKey);
    const row = rows.get(key);
    const quantity = catalogDisplayQuantity(Number(line.quantity || 0), sourceUnit);
    const revenue = saleLineRevenue(line, item.price || 0);
    row.quantity += quantity;
    row.revenue += revenue;
    row.cost += saleUnitCost(sale, line) * Number(line.quantity || 0);
    row.profit = row.revenue - row.cost;
  }));
  if (includeEmpty) catalog.forEach((item) => {
    if (soldCatalogKeys.has(item.catalogKey)) return;
    const unit = analyticsUnit(item.itemType === "recipe" ? "порция" : item.unit);
    const key = `${item.catalogKey}:${unit}`;
    rows.set(key, { item: { ...item, catalogKey: key }, unit, quantity: 0, revenue: 0, cost: 0, profit: 0 });
  });
  return [...rows.values()].filter((row) => includeEmpty || row.quantity || row.revenue || row.cost).sort((left, right) => right.revenue - left.revenue);
}

function percentageDelta(current, previous) {
  if (!previous) return current ? 100 : 0;
  return (current - previous) / Math.abs(previous) * 100;
}

function setDeltaBadge(element, current, previous) {
  const delta = percentageDelta(current, previous);
  element.textContent = `${delta > 0 ? "+" : ""}${decimal(delta)}%`;
  element.classList.toggle("up", delta > 0);
  element.classList.toggle("down", delta < 0);
}

function renderSparkline(element, values) {
  const max = Math.max(...values, 0);
  element.innerHTML = values.map((value) => `<i style="height:${max ? Math.max(8, value / max * 100) : 8}%"></i>`).join("");
}

function compactAmount(value) {
  const number = Number(value || 0);
  if (number >= 1000000) return `${decimal(number / 1000000, 1)} млн`;
  if (number >= 1000) return `${decimal(number / 1000, 1)} тыс.`;
  return decimal(number, 0);
}

function analyticsBuckets(sales, from, to, grouping = "day") {
  const buckets = [];
  if (grouping === "month") {
    const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
    while (cursor <= to) {
      const start = new Date(cursor);
      const end = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59, 999);
      buckets.push({ start, end, label: cursor.toLocaleDateString("ru-RU", { month: "short", year: from.getFullYear() === to.getFullYear() ? undefined : "2-digit" }), revenue: 0, profit: 0, receipts: 0 });
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else {
    const step = grouping === "week" ? 7 : 1;
    const cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    while (cursor <= to) {
      const start = new Date(cursor);
      const end = new Date(cursor);
      end.setDate(end.getDate() + step - 1);
      end.setHours(23, 59, 59, 999);
      if (end > to) end.setTime(to.getTime());
      const label = grouping === "week"
        ? `${start.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" })}–${end.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" })}`
        : start.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
      buckets.push({ start, end, label, revenue: 0, profit: 0, receipts: 0 });
      cursor.setDate(cursor.getDate() + step);
    }
  }
  sales.forEach((sale) => {
    const date = saleReportingDate(sale.createdAt);
    const bucket = buckets.find((entry) => date >= entry.start && date <= entry.end);
    if (!bucket) return;
    const revenue = Number(sale.total || 0);
    bucket.revenue += revenue;
    bucket.profit += revenue - saleCost(sale);
    if (!sale._reportRefund && !isExternalSale(sale)) bucket.receipts += 1;
  });
  return buckets;
}

function renderSalesBars(axis, chart, buckets) {
  const maximum = Math.max(...buckets.map((bucket) => bucket.revenue), 0);
  const magnitude = 10 ** Math.max(0, Math.floor(Math.log10(maximum || 1)) - 1);
  const axisMaximum = maximum ? Math.ceil(maximum / magnitude / 4) * magnitude * 4 : 0;
  axis.innerHTML = [axisMaximum, axisMaximum * .66, axisMaximum * .33, 0].map((value) => `<span>${compactAmount(value)}</span>`).join("");
  chart.style.gridTemplateColumns = `repeat(${Math.max(1, buckets.length)}, minmax(30px, 1fr))`;
  chart.style.minWidth = `${Math.max(0, buckets.length * 43)}px`;
  chart.innerHTML = buckets.map((bucket) => {
    const revenueHeight = axisMaximum ? bucket.revenue / axisMaximum * 100 : 0;
    const profitHeight = axisMaximum ? Math.max(0, bucket.profit) / axisMaximum * 100 : 0;
    return `<div class="chart-day" title="${escapeHtml(bucket.label)} · выручка ${money(bucket.revenue)} · прибыль ${money(bucket.profit)}"><div><i style="height:${revenueHeight}%"></i><b style="height:${profitHeight}%"></b></div><span>${escapeHtml(bucket.label)}</span></div>`;
  }).join("");
  return maximum > 0;
}

function renderSalesLine(axis, chart, buckets) {
  const values = buckets.flatMap((bucket) => [bucket.revenue, bucket.profit]);
  const maximum = Math.max(...values, 0), minimum = Math.min(...values, 0);
  const magnitude = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(maximum, -minimum) || 1)) - 1);
  const axisMaximum = maximum ? Math.ceil(maximum / magnitude / 4) * magnitude * 4 : minimum ? 0 : 1;
  const axisMinimum = minimum ? Math.floor(minimum / magnitude / 4) * magnitude * 4 : 0;
  const axisRange = axisMaximum - axisMinimum;
  axis.innerHTML = [axisMaximum, axisMaximum - axisRange / 3, axisMaximum - axisRange * 2 / 3, axisMinimum].map((value) => `<span>${compactAmount(value)}</span>`).join("");
  const width = Math.max(760, buckets.length * 42);
  const plotTop = 14;
  const plotBottom = 184;
  const labelY = 218;
  const xAt = (index) => buckets.length <= 1 ? width / 2 : 16 + index * (width - 32) / (buckets.length - 1);
  const yAt = (value) => plotBottom - (Number(value || 0) - axisMinimum) / axisRange * (plotBottom - plotTop);
  const revenuePoints = buckets.map((bucket, index) => `${xAt(index)},${yAt(bucket.revenue)}`).join(" ");
  const profitPoints = buckets.map((bucket, index) => `${xAt(index)},${yAt(bucket.profit)}`).join(" ");
  const labelStep = Math.max(1, Math.ceil(buckets.length / 7));
  const labels = buckets.map((bucket, index) => index % labelStep === 0 || index === buckets.length - 1
    ? `<text x="${xAt(index)}" y="${labelY}" text-anchor="middle">${escapeHtml(bucket.label)}</text>`
    : "").join("");
  const guides = [plotTop, plotTop + (plotBottom - plotTop) / 3, plotTop + (plotBottom - plotTop) * 2 / 3, plotBottom]
    .map((y) => `<line x1="0" y1="${y}" x2="${width}" y2="${y}" />`).join("");
  const pointTitles = buckets.map((bucket, index) => `<g><circle class="revenue-point" cx="${xAt(index)}" cy="${yAt(bucket.revenue)}" r="3.5"><title>${escapeHtml(bucket.label)} · выручка ${money(bucket.revenue)}</title></circle><circle class="profit-point" cx="${xAt(index)}" cy="${yAt(bucket.profit)}" r="3"><title>${escapeHtml(bucket.label)} · прибыль ${money(bucket.profit)}</title></circle></g>`).join("");
  chart.style.minWidth = `${width}px`;
  chart.innerHTML = `<svg class="analytics-line-svg" viewBox="0 0 ${width} 230" preserveAspectRatio="none" role="img" aria-label="График выручки и прибыли"><g class="line-guides">${guides}</g><polyline class="profit-line" points="${profitPoints}"/><polyline class="revenue-line" points="${revenuePoints}"/>${pointTitles}<g class="line-labels">${labels}</g></svg>${buckets.map(() => '<div class="chart-day" aria-hidden="true"></div>').join("")}`;
  return buckets.length > 0;
}

function renderSetupGuide() {
  const completed = [
    recipes.length > 0 || products.length > 0,
    (logisticsState.supplies || []).length > 0 || branches.some((branch) =>
      [...ingredients, ...products].some((item) => branchStock(branch.id, item.id) > 0)),
    employees.some((employee) => employee.is_active),
    posRegisters.some((register) => register.is_active),
    getSales().some((sale) => !sale.refundedAt)
  ];
  const buttons = [...document.querySelectorAll("#setupGuide [data-setup-route]")];
  const nextStep = completed.indexOf(false);
  buttons.forEach((button, index) => {
    const ready = completed[index];
    button.classList.toggle("complete", ready);
    button.classList.toggle("next-step", index === nextStep);
    button.querySelector("i").innerHTML = ready ? uiIcon("check") : String(index + 1);
    button.querySelector("b").innerHTML = `${ready ? "Готово" : button.dataset.setupRoute === "pos" ? "Открыть кассу" : "Настроить"}${uiIcon("arrow")}`;
  });
  const count = completed.filter(Boolean).length;
  $("#setupProgress").textContent = `${count} из ${completed.length} шагов выполнено`;
  $("#setupSummaryCount").textContent = `${count} / ${completed.length}`;
  $("#setupProgressBar").value = count;
  $("#setupNextStep").textContent = nextStep === -1
    ? "Всё готово! Продолжайте работу на кассе, а результаты смотрите в статистике."
    : "Ваш прогресс обновляется автоматически по мере настройки аккаунта.";
}

function renderDashboard() {
  $("#dashboardGreeting").textContent = currentSession.tenantName || currentSession.name || "Мой аккаунт";
  $("#dashboardBranchCount").textContent = branches.filter(branch => branch.status === "active").length;
  $("#dashboardMenuCount").textContent = products.length + recipes.length;
  $("#dashboardEmployeeCount").textContent = employees.filter(employee => employee.is_active).length;
  $("#dashboardRegisterCount").textContent = posRegisters.filter(register => register.is_active).length;
  renderSetupGuide();
}

function branchCountText(count) {
  return `${count} ${pluralRu(count, "действующее заведение", "действующих заведения", "действующих заведений")}`;
}

function renderBranchSupplierOptions(branchId = null) {
  const activeSuppliers = suppliers.filter((supplier) => supplier.status === "active");
  $("#branchSupplierOptions").innerHTML = activeSuppliers.length
    ? activeSuppliers.map((supplier) => `<label><input type="checkbox" value="${escapeHtml(supplier.id)}" data-branch-supplier ${branchId && supplier.locations?.includes(branchId) ? "checked" : ""} /> <span><strong>${escapeHtml(supplier.name)}</strong><small>${escapeHtml(supplier.phone || supplier.contact || "Контакты не указаны")}</small></span></label>`).join("")
    : '<div class="branch-supplier-empty"><strong>Поставщиков пока нет</strong><small>Заведение можно создать сейчас, а поставщиков назначить позже в разделе «Склад → Поставщики».</small></div>';
}

function openBranchForm(branchId = null) {
  if (currentRole !== "owner") return;
  const branch = branchById(branchId);
  editingBranchId = branch?.id || null;
  branchLoginEdited = Boolean(branch);
  const number = branch?.number || nextBranchNumber();
  $("#branchModalEyebrow").textContent = branch ? "Настройки заведения" : "Новое заведение";
  $("#branchModalTitle").textContent = branch ? branch.name : "Добавить заведение";
  $("#branchNumberPreview").textContent = String(number).padStart(2, "0");
  $(".branch-number-line strong").textContent = branch ? "Действующее заведение" : "Новое заведение";
  $(".branch-number-line small").textContent = branch ? "Изменения применятся ко всем документам заведения" : "Склад откроется с нулевыми остатками";
  $("#branchShortInput").value = branch?.short || "";
  $("#branchAddressInput").value = branch?.address || "";
  $("#branchPhoneInput").value = branch?.phone || "";
  $("#branchOpenInput").value = branch?.workHours?.open || "08:00";
  $("#branchCloseInput").value = branch?.workHours?.close || "20:00";
  $("#branchManagerInput").value = branch?.managerName || "Не назначен";
  $("#branchLoginInput").value = currentSession.tenantSlug || branch?.login || "";
  $("#branchPasswordInput").value = branch ? "" : generateTemporaryPassword();
  $("#branchPasswordInput").placeholder = branch ? "Оставьте пустым, чтобы не менять" : "Не менее 5 символов";
  $("#branchPasswordLabel").textContent = branch ? "Новый пароль основной кассы" : "Пароль основной кассы *";
  $("#branchPasswordHint").classList.toggle("hidden", !branch);
  $("#branchAccessSectionHint").textContent = branch ? "Кассы и сотрудники настраиваются отдельно в разделе «Доступ»" : "Основная касса будет создана вместе с заведением";
  $("#branchFormNote").textContent = branch ? "Остатки и документы сохраняются. Поставщики, кассы и сотрудники настраиваются в своих разделах." : "После создания добавьте поставщиков и сотрудников. Права сотрудников действуют в рамках аккаунта.";
  $("#saveBranchButton").textContent = branch ? "Сохранить изменения" : "Создать и активировать";
  $("#branchModal").classList.remove("hidden");
  setTimeout(() => $("#branchShortInput").focus(), 20);
}

async function saveBranch() {
  if (currentRole !== "owner") return;
  const short = $("#branchShortInput").value.trim();
  const address = $("#branchAddressInput").value.trim();
  const phone = $("#branchPhoneInput").value.trim();
  const openTime = $("#branchOpenInput").value || "08:00";
  const closeTime = $("#branchCloseInput").value || "20:00";
  const managerName = $("#branchManagerInput").value.trim();
  const login = $("#branchLoginInput").value.trim().toLowerCase();
  const password = $("#branchPasswordInput").value.trim();
  const existing = branchById(editingBranchId);
  if (!short) { showToast("Укажите название заведения"); $("#branchShortInput").focus(); return; }
  if (!address) { showToast("Укажите адрес заведения"); $("#branchAddressInput").focus(); return; }
  if (!managerName) { showToast("Не удалось подготовить данные заведения"); return; }
  if (!/^[a-z0-9._-]{3,48}$/.test(login)) { showToast("Проверьте адрес аккаунта компании"); return; }
  if ((!existing || password) && password.length < 5) { showToast("Пароль должен содержать не менее 5 символов"); $("#branchPasswordInput").focus(); return; }
  if (branches.some((branch) => branch.id !== existing?.id && branch.short.toLowerCase() === short.toLowerCase())) { showToast("Заведение с таким названием уже существует"); return; }
  const accounts = serverMode ? {} : loadManagedAccounts();
  const belongsToAnotherPoint = !serverMode && branches.some((branch) => branch.id !== existing?.id && branch.login === login);
  const reservedManagedAccount = accounts[login] && accounts[login].branchId !== existing?.id && accounts[login].isActive !== false;
  const reservedBaseLogin = !serverMode && (login === "admin" || (login === "manasa" && existing?.id !== "b1"));
  if (belongsToAnotherPoint || reservedManagedAccount || reservedBaseLogin) { showToast("Этот логин уже используется"); $("#branchLoginInput").focus(); return; }

  const previousLogin = existing?.login || null;
  const number = existing?.number || nextBranchNumber();
  const branch = {
    ...(existing || {}),
    id: existing?.id || nextBranchId(),
    number,
    short,
    name: short,
    address,
    phone,
    workHours: { open: openTime, close: closeTime },
    managerName,
    login,
    status: "active",
    route: `Поставщики → ${short}`,
    createdAt: existing?.createdAt || new Date().toISOString(),
    createdBy: existing?.createdBy || currentSession.login || currentSession.name,
    updatedAt: existing ? new Date().toISOString() : undefined,
    updatedBy: existing ? currentSession.login || currentSession.name : undefined
  };
  const selectedSupplierIds = existing ? suppliers.filter((supplier) => supplier.locations?.includes(existing.id)).map((supplier) => String(supplier.id)) : [];
  if (serverMode) {
    const response = await runServerAction("branch.upsert", {
      id: existing?.id || null,
      short,
      address,
      phone,
      openTime,
      closeTime,
      managerName,
      login,
      password,
      status: "active"
    });
    if (!response) return;
    try {
      [employees, posRegisters] = await Promise.all([
        window.AshkanaApi.employees(),
        window.AshkanaApi.posRegisters(),
      ]);
      renderEmployees();
      renderRegisters();
    } catch {}
    const savedBranch = branchById(response.entity?.id) || branch;
    $("#branchModal").classList.add("hidden");
    renderOwnerObjectSelector();
    const accessChanged = !existing || previousLogin !== login || Boolean(password);
    if (accessChanged) {
      $("#branchAccessEyebrow").textContent = existing ? "Доступ обновлён" : "Заведение создано";
      $("#branchAccessTitle").textContent = `Основная касса · ${savedBranch.short}`;
      $("#branchAccessCopy").textContent = existing ? "Старый сеанс кассы завершён. Введите обновлённые данные на её устройстве." : "Введите эти данные на устройстве кассы. Затем сотрудник вводит личный PIN — терминал определит его автоматически.";
      $("#createdBranchLogin").textContent = login;
      $("#createdBranchPassword").textContent = password || "Не изменён";
      $("#branchAccessModal .branch-access-hint p").textContent = existing ? "Остатки, поставщики и документы заведения сохранены." : "Склад заведения создан с нулевыми остатками. Добавьте сотрудников и назначьте PIN тем, кто работает на кассе.";
      lastBranchAccessText = `${savedBranch.name}\nЛогин: ${login}${password ? `\nПароль: ${password}` : "\nПароль не изменён"}`;
      $("#branchAccessModal").classList.remove("hidden");
    } else showToast("Настройки заведения сохранены");
    editingBranchId = null;
    return;
  }
  if (existing) {
    if (!saveBranchAccount(branch, password, previousLogin)) { showToast("Задайте новый пароль для восстановления доступа"); return; }
    Object.assign(existing, branch);
    saveBranches();
  } else {
    if (!addConfiguredBranch(branch)) { showToast("Не удалось создать заведение"); return; }
    saveBranchAccount(branch, password);
  }

  const selectedSupplierIdSet = new Set(selectedSupplierIds);
  suppliers.forEach((supplier) => {
    supplier.locations ||= [];
    if (selectedSupplierIdSet.has(String(supplier.id)) && !supplier.locations.includes(branch.id)) supplier.locations.push(branch.id);
    if (!selectedSupplierIdSet.has(String(supplier.id))) supplier.locations = supplier.locations.filter((location) => location !== branch.id);
  });
  saveSuppliers();
  renderAll();
  renderOwnerObjectSelector();
  $("#branchModal").classList.add("hidden");
  const accessChanged = !existing || previousLogin !== login || Boolean(password);
  if (accessChanged) {
    $("#branchAccessEyebrow").textContent = existing ? "Доступ обновлён" : "Заведение создано";
    $("#branchAccessTitle").textContent = branch.name;
    $("#branchAccessCopy").textContent = existing ? "Старый сеанс кассы завершён. Введите обновлённые данные на её устройстве." : "Введите эти данные на устройстве кассы. Затем сотрудник вводит личный PIN — терминал определит его автоматически.";
    $("#createdBranchLogin").textContent = login;
    $("#createdBranchPassword").textContent = password || "Не изменён";
    $("#branchAccessModal .branch-access-hint p").textContent = existing ? "Остатки, поставщики и документы заведения сохранены. Для следующего входа используется новый доступ." : "Склад заведения создан с нулевыми остатками. Добавьте сотрудников и назначьте PIN тем, кто работает на кассе.";
    lastBranchAccessText = `${branch.name}\nЛогин: ${login}${password ? `\nПароль: ${password}` : "\nПароль не изменён"}`;
    $("#branchAccessModal").classList.remove("hidden");
  } else showToast("Настройки заведения сохранены");
  editingBranchId = null;
}

function renderBranches() {
  const activeCount = branches.filter((branch) => branch.status === "active").length;
  $("#branchCountLabel").textContent = branchCountText(activeCount);
  $("#branchCards").innerHTML = branches.length ? branches.map((branch) => {
    const supplierCount = suppliers.filter((supplier) => supplier.status === "active").length;
    const stockPositions = [...ingredients, ...products].filter((entity) => branchStock(branch.id, entity.id) > 0).length;
    const supplierDebt = (logisticsState.supplies || []).filter((supply) => supply.branchId === branch.id).reduce((sum, supply) => sum + Number(supply.debt || 0), 0);
    const employeeCount = employees.filter((employee) => employee.branch_id === branch.id && employee.is_active).length;
    const registerCount = posRegisters.filter((register) => register.branch_id === branch.id && register.is_active).length;
    return `<article class="branch-card"><header><span>${branch.number}</span><div><strong>${escapeHtml(branch.name)}</strong><small>${escapeHtml(branch.address || "Адрес не указан")}</small></div><i class="${branch.status === "active" ? "" : "inactive"}" title="${branch.status === "active" ? "Активно" : "Неактивно"}"></i></header><div class="branch-card-details"><div><span>Кассы</span><strong>${registerCount}</strong><small>${registerCount ? "активных касс" : "нет активных касс"}</small></div><div><span>Поставщики</span><strong>${supplierCount}</strong><small>${supplierCount ? "доступно в аккаунте" : "нужно добавить"}</small></div><div><span>Остатки</span><strong>${stockPositions}</strong><small>${stockPositions ? "позиций на складе" : "склад пуст"}</small></div></div><footer><span>${employeeCount} ${pluralRu(employeeCount, "сотрудник", "сотрудника", "сотрудников")} · ${supplierDebt ? `долг поставщикам ${money(supplierDebt)}` : "долгов поставщикам нет"}</span><div class="branch-card-actions"><button class="secondary-action" data-edit-branch="${branch.id}" type="button">Настроить заведение</button><button class="secondary-action" data-manage-branch="${branch.id}" type="button">Добавить сотрудника${uiIcon("arrow")}</button></div></footer></article>`;
  }).join("") : '<article class="branch-card"><header><span>1</span><div><strong>Добавьте первое заведение</strong><small>Укажите название, адрес, график работы и создайте основную кассу.</small></div></header><footer><span>Остатки нового склада начнутся с нуля</span></footer></article>';
}

function registerById(id) {
  return posRegisters.find((register) => String(register.id) === String(id));
}

function registerDeviceLabel(userAgent) {
  const value = String(userAgent || "");
  if (!value) return "Устройство ещё не активировано";
  if (/iPad|iPhone/i.test(value)) return "iPad / iPhone";
  if (/Android/i.test(value)) return "Android";
  if (/Windows/i.test(value)) return "Windows";
  if (/Macintosh|Mac OS/i.test(value)) return "Mac";
  if (/Linux/i.test(value)) return "Linux";
  return "Браузерное устройство";
}

function renderRegisters() {
  const ownerMode = currentRole === "owner";
  if (!ownerMode && (currentRole !== "branch" || currentSession.staffRole !== "branch_manager")) return;
  const branch = branchById(currentSession.branchId);
  const pointRegisters = ownerMode ? posRegisters : branch ? posRegisters.filter((register) => register.branch_id === branch.id) : [];
  $("#registersContextBar").classList.toggle("hidden", ownerMode);
  $("#registersPointName").textContent = branch?.name || "Моё заведение";
  $("#registersPointAddress").textContent = branch?.address || "Адрес не указан";
  const workspaceLink = $("#registerWorkspaceUrl");
  if (workspaceLink) {
    if (currentSession.workspaceUrl) {
      const loginUrl = new URL("/login", currentSession.workspaceUrl);
      workspaceLink.href = loginUrl.href;
      workspaceLink.textContent = loginUrl.host;
    } else {
      workspaceLink.removeAttribute("href");
      workspaceLink.textContent = "Настройте в разделе «Настройки компании»";
    }
  }
  const visibleRegisters = pointRegisters.filter(row=>listMatches("registers",row));
  $("#registersTable").innerHTML = visibleRegisters.map((register) => {
    const registerBranch = branchById(register.branch_id);
    const lastSeen = register.last_seen_at
      ? new Date(register.last_seen_at).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
      : "Ещё не входили";
    const status = !register.is_active
      ? '<span class="status-badge warn">Отключена</span>'
      : register.online
        ? '<span class="status-badge good">В сети</span>'
        : '<span class="status-badge">Не в сети</span>';
    return `<tr><td><div class="register-name"><span>${uiIcon("cashier")}</span><div><strong>${escapeHtml(register.name)}</strong><small>Логин: ${escapeHtml(register.account_login)}</small></div></div></td><td><strong>${escapeHtml(registerBranch?.name || "Заведение удалено")}</strong><small>${escapeHtml(registerBranch?.address || "")}</small></td><td><strong>${escapeHtml(registerDeviceLabel(register.device_label))}</strong><small>${register.remote_address ? `IP: ${escapeHtml(register.remote_address)}` : ""}</small></td><td>${escapeHtml(lastSeen)}</td><td>${status}</td><td><div class="register-actions"><button class="register-open-action primary-action" data-open-register="${register.id}" type="button" ${register.is_active ? "" : "disabled"}>Открыть кассу</button>${register.online ? `<button class="danger-button" data-logout-register="${register.id}" type="button">Завершить сеанс</button>` : ""}<button class="secondary-action" data-edit-register="${register.id}" type="button">Настроить</button></div></td></tr>`;
  }).join("");
  $("#registersEmpty strong").textContent = pointRegisters.length ? 'Кассы не найдены' : 'Касс пока нет';
  $("#registersEmpty p").textContent = pointRegisters.length ? 'Измените условия или сбросьте фильтры.' : 'Добавьте кассу и выберите заведение, в котором она будет работать.';
  $("#registersEmpty").classList.toggle("hidden", Boolean(visibleRegisters.length));
  $("#registersTable").closest(".table-scroll").classList.toggle("hidden", !visibleRegisters.length);
  listResult("registers",visibleRegisters.length,pointRegisters.length);
}

function openRegisterForm(registerId = null) {
  const ownerMode = currentRole === "owner";
  if (!ownerMode && (currentRole !== "branch" || currentSession.staffRole !== "branch_manager")) return;
  const register = registerById(registerId);
  const activeBranches = branches.filter((entry) => entry.status === "active");
  const activeBranch = branchById(register?.branch_id || (ownerMode ? activeBranches[0]?.id : currentSession.branchId));
  if (!activeBranch) { showToast("Сначала добавьте действующее заведение"); switchView("branches"); return; }
  if (!ownerMode && register && register.branch_id !== activeBranch.id) { showToast("Эта касса относится к другому заведению"); return; }
  editingRegisterId = register?.id || null;
  $("#registerModalTitle").textContent = register ? "Настроить кассу" : "Новая касса";
  $("#registerNameInput").value = register?.name || "";
  $("#registerBranchInput").innerHTML = ownerMode
    ? activeBranches.map((entry) => `<option value="${escapeHtml(entry.id)}">${escapeHtml(entry.name)}</option>`).join("")
    : `<option value="${escapeHtml(activeBranch.id)}">${escapeHtml(activeBranch.name)}</option>`;
  $("#registerBranchInput").value = activeBranch.id;
  $("#registerWarehouseInput").value = `Склад · ${activeBranch.name}`;
  $("#registerBranchInput").disabled = !ownerMode || Boolean(register);
  $("#registerLoginInput").value = register?.account_login || (ownerMode ? `kassa-${Date.now().toString(36)}${Math.random().toString(36).slice(2,6)}` : "");
  $("#registerLoginInput").readOnly = !ownerMode;
  $("#registerLoginHint").textContent = ownerMode
    ? "Логин для входа на эту кассу. От 3 до 64 символов: латинские буквы, цифры и . _ @ + -"
    : "Логин назначается автоматически. Изменять его может владелец компании.";
  $("#registerPasswordInput").value = register ? "" : generateTemporaryPassword();
  $("#registerPasswordLabel").textContent = register ? "Новый пароль кассы" : "Пароль кассы *";
  $("#registerPasswordHint").textContent = register ? "Оставьте пустым, если пароль менять не нужно. Новый пароль завершит текущий сеанс." : "Пароль должен отличаться от паролей других касс.";
  $("#registerActiveRow").classList.toggle("hidden", !register);
  $("#registerActiveInput").checked = register?.is_active !== false;
  $("#saveRegisterButton").textContent = register ? "Сохранить изменения" : "Создать кассу";
  $("#registerModal").classList.remove("hidden");
  setTimeout(() => $("#registerNameInput").focus(), 20);
}

function openRegisterTerminal(registerId = null, loginOverride = "") {
  const activeRegisters = posRegisters.filter((register) => register.is_active);
  const register = registerById(registerId) || (activeRegisters.length === 1 ? activeRegisters[0] : null);
  if (!register) {
    switchView("registers");
    showToast(activeRegisters.length ? "Выберите кассу и нажмите «Открыть кассу»" : "Сначала создайте и включите кассу");
    return;
  }
  const login = loginOverride || register.account_login || currentSession.login || currentSession.tenantSlug;
  const url = `/login?mode=pos&register=${encodeURIComponent(register.id)}&login=${encodeURIComponent(login)}`;
  window.open(url, "_blank", "noopener");
}

async function saveRegister() {
  const existing = registerById(editingRegisterId);
  const activeBranch = branchById(currentRole === "owner" ? $("#registerBranchInput").value : currentSession.branchId);
  if (!activeBranch || (currentRole !== "owner" && existing && existing.branch_id !== activeBranch.id)) { showToast("Касса относится к другому заведению"); return; }
  const name = $("#registerNameInput").value.trim();
  const password = $("#registerPasswordInput").value;
  const registerLogin = $("#registerLoginInput").value.trim().toLowerCase();
  if (currentRole === 'owner' && !/^[a-z0-9._@+-]{3,64}$/.test(registerLogin)) {
    showToast('Укажите логин кассы: от 3 до 64 символов, латинские буквы, цифры и . _ @ + -');
    $('#registerLoginInput').focus();
    return;
  }
  if (!name) { showToast("Укажите название кассы"); return; }
  if (!existing && password.length < 5) { showToast("Пароль кассы должен содержать не менее 5 символов"); return; }
  if (password && password.length < 5) { showToast("Новый пароль должен содержать не менее 5 символов"); return; }
  const payload = {
    name,
    branch_id: activeBranch.id,
    ...(currentRole === 'owner' && (!existing || registerLogin !== existing.account_login) ? {login:registerLogin} : {}),
    ...(password ? { password } : {}),
    ...(existing ? { is_active: $("#registerActiveInput").checked } : {}),
  };
  try {
    const saved = existing
      ? await window.AshkanaApi.updatePosRegister(existing.id, payload)
      : await window.AshkanaApi.createPosRegister(payload);
    if (existing) Object.assign(existing, saved);
    else posRegisters.push(saved);
    $("#registerModal").classList.add("hidden");
    renderRegisters();
    if (!existing) {
      const branch = branchById(saved.branch_id);
      $("#registerAccessTitle").textContent = saved.name;
      $("#createdRegisterLogin").textContent = saved.account_login;
      $("#createdRegisterPassword").textContent = password;
      $("#registerAccessHint").textContent = `${branch?.name || "Заведение"}. Повторный вход этой кассы на другом устройстве завершит предыдущий сеанс.`;
      $("#openCreatedRegisterButton").dataset.registerId = saved.id;
      $("#openCreatedRegisterButton").dataset.accountLogin = saved.account_login;
      lastRegisterAccessText = `${saved.name}\n${branch?.name || "Заведение"}\nЛогин: ${saved.account_login}\nПароль кассы: ${password}`;
      $("#registerAccessModal").classList.remove("hidden");
    } else showToast("Настройки кассы сохранены");
  } catch (error) {
    if (error.status === 401) { signOutRevokedBranch(); return; }
    showToast(error.message || "Не удалось сохранить кассу");
  }
}

async function forceRegisterLogout(registerId) {
  const register = registerById(registerId);
  if (!register || !confirm(`Завершить сеанс кассы «${register.name}»?`)) return;
  try {
    const updated = await window.AshkanaApi.logoutPosRegister(register.id);
    Object.assign(register, updated);
    renderRegisters();
    showToast("Сеанс кассы завершён");
  } catch (error) {
    showToast(error.message || "Не удалось завершить сеанс");
  }
}

const employeeRoleProfiles = {
  branch_manager: { label: "Руководитель", title: "Права руководителя", description: "Администрирование аккаунта, склад, производство, финансы и отчёты. PIN можно назначить для работы на кассе." },
  hall_admin: { label: "Администратор зала", title: "Права администратора зала", description: "Работа на кассе по личному PIN, обслуживание гостей и контроль смены." },
  waiter: { label: "Официант", title: "Права официанта", description: "Работа на кассе по личному PIN: заказы, чеки и обслуживание гостей." },
  storekeeper: { label: "Кладовщик", title: "Права кладовщика", description: "Поставки, поставщики, перемещения, остатки и инвентаризации." },
  production: { label: "Производство", title: "Права производства", description: "Выпуск блюд, передача продукции на раздачу и закрытие остатков." },
  marketer: { label: "Маркетолог", title: "Права маркетолога", description: "Меню, статистика продаж и отчёты без доступа к кассовым операциям." },
  cashier: { label: "Кассир", title: "Права кассира", description: "Входит на уже авторизованном терминале по личному PIN. Продажи и чеки записываются на его имя." }
};

const employeePermissionKeys = ["posAccess", "posRefunds", "posCancelOrders", "posCash", "posSupply", "reports", "menu", "inventory", "production", "finance", "employees", "registers", "settings"];
const employeeAdminPermissionKeys = ["reports", "menu", "inventory", "production", "finance", "employees", "registers", "settings"];
const employeePermissionDefaults = {
  branch_manager: { posAccess: true, posRefunds: true, posCancelOrders: true, posCash: true, posSupply: true, reports: true, menu: true, inventory: true, production: true, finance: true, employees: true, registers: true, settings: true },
  hall_admin: { posAccess: true, posRefunds: true, posCancelOrders: true, posCash: true },
  waiter: { posAccess: true },
  cashier: { posAccess: true, posCash: true },
  storekeeper: { inventory: true },
  production: { production: true, posAccess: true, posSupply: true },
  marketer: { reports: true, menu: true },
};

function normalizeEmployeePermissions(value, role = "cashier") {
  const source = value && typeof value === "object" ? value : employeePermissionDefaults[role] || {};
  return Object.fromEntries(employeePermissionKeys.map((key) => [key, Boolean(key === "posCancelOrders" && !Object.hasOwn(source,key) ? employeePermissionDefaults[role]?.posCancelOrders : source[key])]));
}

function readEmployeePermissions() {
  return Object.fromEntries([...document.querySelectorAll("[data-employee-permission]")].map((input) => [input.dataset.employeePermission, input.checked]));
}

function setEmployeePermissions(value, role = $("#employeeRoleInput").value) {
  const permissions = normalizeEmployeePermissions(value, role);
  document.querySelectorAll("[data-employee-permission]").forEach((input) => { input.checked = permissions[input.dataset.employeePermission]; });
}

function employeeHasAdminAccess(permissions) {
  return employeeAdminPermissionKeys.some((key) => permissions[key]);
}

function employeeRoleLabel(role) {
  return employeeRoleProfiles[role]?.label || "Сотрудник";
}

function employeeById(id) {
  return employees.find((employee) => String(employee.id) === String(id));
}

function canDeleteEmployee(employee) {
  if (!employee || employee.deleted_at || !canAccessView('employees')) return false;
  if (employee.login && String(employee.login).toLowerCase() === String(currentSession.login || '').toLowerCase()) return false;
  return currentRole === 'owner' || (employee.branch_id === currentSession.branchId && employee.staff_role !== 'branch_manager');
}

function openEmployeeDelete(employeeId, trigger = document.activeElement) {
  const employee = employeeById(employeeId);
  if (!canDeleteEmployee(employee) || deletingEmployee) return;
  pendingEmployeeDeleteId = employee.id;
  employeeDeleteTrigger = trigger;
  $('#employeeDeleteName').textContent = employee.display_name;
  $('#employeeDeleteError').textContent = '';
  $('#employeeDeleteError').hidden = true;
  $('#employeeDeleteDialog').showModal();
  $('#cancelEmployeeDelete').focus();
}

function closeEmployeeDelete() {
  if (!deletingEmployee) $('#employeeDeleteDialog').close();
}

async function confirmEmployeeDelete() {
  const employee = employeeById(pendingEmployeeDeleteId);
  if (!canDeleteEmployee(employee) || deletingEmployee) return;
  deletingEmployee = true;
  const dialog = $('#employeeDeleteDialog');
  dialog.setAttribute('aria-busy', 'true');
  dialog.querySelectorAll('button').forEach(button => { button.disabled = true; });
  $('#confirmEmployeeDelete').textContent = 'Удаление…';
  $('#employeeDeleteError').hidden = true;
  let deleted = false;
  try {
    if (serverMode) await window.AshkanaApi.deleteEmployee(employee.id);
    employees = employees.filter(row => String(row.id) !== String(employee.id));
    if (String(editingEmployeeId) === String(employee.id)) {
      $('#employeeModal').classList.add('hidden');
      editingEmployeeId = null;
    }
    renderAll();
    deleted = true;
  } catch (error) {
    $('#employeeDeleteError').textContent = error.message || 'Не удалось удалить сотрудника. Попробуйте ещё раз.';
    $('#employeeDeleteError').hidden = false;
  } finally {
    deletingEmployee = false;
    dialog.removeAttribute('aria-busy');
    dialog.querySelectorAll('button').forEach(button => { button.disabled = false; });
    $('#confirmEmployeeDelete').textContent = 'Удалить сотрудника';
  }
  if (deleted) {
    dialog.close();
    showToast('Сотрудник удалён. История действий сохранена.');
    await refreshServerWorkspace();
  }
}

function updateEmployeePermissionNote() {
  const role = $("#employeeRoleInput").value;
  const profile = employeeRoleProfiles[role] || employeeRoleProfiles.cashier;
  const permissions = readEmployeePermissions();
  $("#employeePermissionNote strong").textContent = profile.title;
  $("#employeePermissionNote p").textContent = profile.description;
  const adminAccess = employeeHasAdminAccess(permissions);
  const posAccess = permissions.posAccess;
  $("#employeeLoginField").classList.toggle("hidden", !adminAccess);
  $("#employeePasswordField").classList.toggle("hidden", !adminAccess);
  $("#employeePinField").classList.toggle("hidden", !posAccess);
  $("#employeePinLabel").textContent = posAccess ? "PIN сотрудника *" : "PIN сотрудника";
  $("#employeePinHint").textContent = editingEmployeeId
    ? "Оставьте пустым, если PIN менять не нужно."
    : "4 цифры для входа в кассу.";
  if (posAccess && !editingEmployeeId && !/^\d{4}$/.test($("#employeePinInput").value)) $("#employeePinInput").value = generateEmployeePin();
  if (adminAccess && !editingEmployeeId && !$("#employeePasswordInput").value) $("#employeePasswordInput").value = generateTemporaryPassword();
}

function generateEmployeePin() {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return String(1000 + (values[0] % 9000));
}

function renderEmployees() {
  const ownerMode = currentRole === "owner";
  const branch = branchById(currentSession.branchId);
  const pointEmployees = ownerMode
    ? employees.filter(employee => !employee.deleted_at)
    : branch ? employees.filter((employee) => employee.branch_id === branch.id && !employee.deleted_at) : [];
  $("#employeesContextBar").classList.toggle("hidden", ownerMode);
  $("#employeesPageEyebrow").textContent = ownerMode ? "Команда аккаунта" : "Команда заведения";
  $("#employeesPageTitle").textContent = "Сотрудники";
  $("#addEmployeeButtonLabel").textContent = "Добавить сотрудника";
  $("#employeeRoleFilter").classList.remove("hidden");
  $("#employeeScopeHeading").textContent = "Должность";
  $("#employeesPointName").textContent = branch?.name || "Моё заведение";
  $("#employeesPointAddress").textContent = branch?.address || "Адрес не указан";

  const query = $("#employeeSearch").value.trim().toLowerCase();
  const role = $("#employeeRoleFilter").value;
  const status = $("#employeeStatusFilter").value;
  const visible = pointEmployees.filter((employee) => {
    const haystack = [employee.display_name, employee.phone, employee.login].join(" ").toLowerCase();
    return (!query || haystack.includes(query))
      && (role === "all" || employee.staff_role === role)
      && (status === "all" || (status === "active") === Boolean(employee.is_active)) && listMatches("employees",employee);
  });
  listResult("employees", visible.length, pointEmployees.length);
  const activeEmployees = pointEmployees.filter((employee) => employee.is_active);
  $("#employeeTotalLabel").textContent = ownerMode ? "Всего сотрудников" : "Сотрудников заведения";
  $("#employeeTotalCaption").textContent = "включая отключённые учётные записи";
  $("#employeeActiveLabel").textContent = "С активным доступом";
  $("#employeeActiveCaption").textContent = "могут войти в систему";
  $("#employeeCashierLabel").textContent = "С PIN для кассы";
  $("#employeeCashierCaption").textContent = "могут работать на кассах аккаунта";
  $("#employeeTotalCount").textContent = pointEmployees.length;
  $("#employeeActiveCount").textContent = activeEmployees.length;
  $("#employeeCashierCount").textContent = activeEmployees.filter((employee) => employee.has_pin).length;
  $("#employeesTable").innerHTML = visible.map((employee) => {
    const lastSeen = employee.last_seen_at
      ? new Date(employee.last_seen_at).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
      : "Ещё не входил";
    const permissions = normalizeEmployeePermissions(employee.permissions, employee.staff_role);
    const adminAccess = employeeHasAdminAccess(permissions);
    const posAccess = permissions.posAccess;
    const accessLabel = employee.staff_role === "production" ? "Только терминал · PIN" : adminAccess && posAccess
      ? `${employee.login} · касса по PIN`
      : adminAccess ? employee.login : posAccess ? (employee.has_pin ? "Касса по PIN" : "PIN не задан") : "Без входа";
    const employeeBranch = branchById(employee.branch_id);
    const scopeCell = `${employeeRoleLabel(employee.staff_role)}${ownerMode && employeeBranch ? ` · ${employeeBranch.name}` : ""}`;
    const canEdit = ownerMode || employee.staff_role !== "branch_manager";
    return `<tr><td><div class="employee-person"><span class="employee-avatar">${escapeHtml(personInitials(employee.display_name))}</span><div><strong>${escapeHtml(employee.display_name)}</strong><small>${escapeHtml(employee.phone || "Телефон не указан")}</small></div></div></td><td><span class="employee-role-badge">${escapeHtml(scopeCell)}</span></td><td><span class="employee-login">${escapeHtml(accessLabel)}</span>${canEdit && posAccess ? `<div class="employee-pin-display"><button class="poster-action secondary-action" data-employee-pin="${employee.id}" type="button">${employee.can_reveal_pin ? "Показать PIN" : employee.has_pin ? "Задать PIN заново" : "Назначить PIN"}</button><span data-employee-pin-value="${employee.id}"></span></div>` : ""}</td><td>${escapeHtml(lastSeen)}</td><td><span class="status-badge ${employee.is_active ? "good" : "warn"}">${employee.is_active ? "Активен" : "Отключён"}</span></td><td><div class="employee-row-actions">${canEdit ? `<button class="poster-action secondary-action" data-edit-employee="${employee.id}" type="button">Настроить</button>` : ""}${canDeleteEmployee(employee) ? `<button class="danger-button icon-button employee-delete-icon" data-delete-employee="${escapeHtml(String(employee.id))}" type="button" title="Удалить сотрудника" aria-label="Удалить сотрудника: ${escapeHtml(employee.display_name)}">${uiIcon('trash')}</button>` : ""}</div></td></tr>`;
  }).join("");
  $("#employeesEmpty").classList.toggle("hidden", Boolean(visible.length));
  $("#employeesTable").closest(".table-scroll").classList.toggle("hidden", !visible.length);
}

function openEmployeeForm(employeeId = null, preferredBranchId = null) {
  if (!branches.length) {
    showToast("Сначала добавьте заведение");
    switchView("branches");
    return;
  }
  const ownerMode = currentRole === "owner";
  const employee = employeeById(employeeId);
  if (!ownerMode && employee?.staff_role === "branch_manager") { showToast("Доступ управляющего меняет администратор компании"); return; }
  const activeBranch = branchById(ownerMode ? (employee?.branch_id || preferredBranchId || branches[0]?.id) : currentSession.branchId);
  if (!activeBranch) {
    showToast("Сначала добавьте заведение");
    switchView("branches");
    return;
  }
  if (!ownerMode && employee && employee.branch_id !== activeBranch.id) { showToast("Этот сотрудник относится к другому заведению"); return; }
  editingEmployeeId = employee?.id || null;
  const initialPermissions = normalizeEmployeePermissions(employee?.permissions, employee?.staff_role || (ownerMode ? "branch_manager" : "cashier"));
  employeeLoginEdited = Boolean(employee && employeeHasAdminAccess(initialPermissions));
  $("#employeeModalTitle").textContent = employee ? "Настроить сотрудника" : "Новый сотрудник";
  $("#employeeNameInput").value = employee?.display_name || "";
  $("#employeePhoneInput").value = employee?.phone || "";
  $("#employeeBranchInput").innerHTML = ownerMode
    ? branches.map((entry) => `<option value="${escapeHtml(entry.id)}">${escapeHtml(entry.name)}</option>`).join("")
    : `<option value="${escapeHtml(activeBranch.id)}">${escapeHtml(activeBranch.name)}</option>`;
  $("#employeeBranchInput").value = activeBranch.id;
  $("#employeeBranchInput").disabled = !ownerMode;
  $("#employeeBranchHint").textContent = "PIN действует на кассах выбранного заведения.";
  $("#employeeRoleInput").innerHTML = ownerMode
    ? '<option value="branch_manager">Руководитель</option><option value="hall_admin">Администратор зала</option><option value="waiter">Официант</option><option value="storekeeper">Кладовщик</option><option value="production">Производство</option><option value="marketer">Маркетолог</option><option value="cashier">Кассир</option>'
    : '<option value="hall_admin">Администратор зала</option><option value="waiter">Официант</option><option value="storekeeper">Кладовщик</option><option value="production">Производство</option><option value="marketer">Маркетолог</option><option value="cashier">Кассир</option>';
  $("#employeeRoleInput").value = employee?.staff_role || (ownerMode ? "branch_manager" : "cashier");
  $("#employeeRoleInput").disabled = false;
  setEmployeePermissions(initialPermissions, $("#employeeRoleInput").value);
  $("#employeeLoginInput").value = employeeHasAdminAccess(initialPermissions) ? employee?.login || "" : "";
  $("#employeePasswordInput").value = "";
  $("#employeePinInput").value = employee ? "" : generateEmployeePin();
  $("#employeePasswordLabel").textContent = employee ? "Новый пароль" : "Временный пароль";
  $("#employeePasswordHint").textContent = employee ? "Оставьте пустым, если пароль менять не нужно." : "Минимум 5 символов. Пароль будет показан только сейчас.";
  $("#employeeActiveRow").classList.toggle("hidden", !employee);
  $("#employeeActiveInput").checked = employee?.is_active !== false;
  $("#saveEmployeeButton").textContent = employee ? "Сохранить изменения" : "Создать сотрудника";
  $('#deleteEmployeeButton').classList.toggle('hidden', !canDeleteEmployee(employee));
  updateEmployeePermissionNote();
  $("#employeeModal").classList.remove("hidden");
  setTimeout(() => $("#employeeNameInput").focus(), 20);
}

async function saveEmployee() {
  const displayName = $("#employeeNameInput").value.trim();
  const role = $("#employeeRoleInput").value;
  const login = $("#employeeLoginInput").value.trim().toLowerCase();
  const password = $("#employeePasswordInput").value;
  const pin = $("#employeePinInput").value.trim();
  const existing = employeeById(editingEmployeeId);
  const activeBranch = branchById(currentRole === "owner" ? $("#employeeBranchInput").value : currentSession.branchId);
  if (!activeBranch || (currentRole !== "owner" && existing && existing.branch_id !== activeBranch.id)) { showToast("Сотрудник относится к другому заведению"); return; }
  if (!displayName) { showToast("Введите имя сотрудника"); return; }
  const permissions = readEmployeePermissions();
  const posAccess = permissions.posAccess;
  const adminAccess = employeeHasAdminAccess(permissions);
  if (posAccess) {
    if ((!existing?.has_pin || pin) && !/^\d{4}$/.test(pin)) { showToast("PIN для кассы должен состоять из 4 цифр"); return; }
  }
  if (adminAccess) {
    if (!/^[a-zA-Z0-9._@+-]{3,64}$/.test(login)) { showToast("Логин: 3–64 латинских символа, цифры, точка, дефис или подчёркивание"); return; }
    const existingAdminAccess = existing && employeeHasAdminAccess(normalizeEmployeePermissions(existing.permissions, existing.staff_role));
    if ((!existing || !existingAdminAccess) && password.length < 5) { showToast("Временный пароль должен содержать не менее 5 символов"); return; }
    if (existing && password && password.length < 5) { showToast("Новый пароль должен содержать не менее 5 символов"); return; }
  }
  if (pin && !/^\d{4}$/.test(pin)) { showToast("PIN должен состоять из 4 цифр"); return; }
  const payload = {
    display_name: displayName,
    phone: $("#employeePhoneInput").value.trim(),
    branch_id: activeBranch.id,
    staff_role: role,
    permissions,
    ...(adminAccess ? { login } : {}),
    ...(password ? { password } : {}),
    ...(pin ? { pin } : {}),
    ...(existing ? { is_active: $("#employeeActiveInput").checked } : {})
  };
  try {
    let saved;
    if (serverMode) saved = existing
      ? await window.AshkanaApi.updateEmployee(existing.id, payload)
      : await window.AshkanaApi.createEmployee(payload);
    else {
      saved = { ...existing, ...payload, login: adminAccess ? login : "", has_pin: Boolean(pin || existing?.has_pin), id: existing?.id || `employee-${Date.now()}`, is_active: existing ? payload.is_active : true, last_seen_at: existing?.last_seen_at || null };
    }
    if (existing) Object.assign(existing, saved);
    else employees.push(saved);
    $("#employeeModal").classList.add("hidden");
    if (serverMode) {
      const workspace = await window.AshkanaApi.workspace();
      hydrateServerWorkspace(workspace);
    }
    renderAll();
    if (!existing) {
      const branch = branchById(saved.branch_id);
      $("#employeeAccessTitle").textContent = saved.display_name;
      const savedPermissions = normalizeEmployeePermissions(saved.permissions, saved.staff_role);
      const posEmployee = savedPermissions.posAccess && !employeeHasAdminAccess(savedPermissions);
      $("#employeeAccessCopy").textContent = posEmployee ? "Передайте сотруднику личный PIN. Он используется для входа на уже авторизованном терминале." : "Сохраните данные и передайте сотруднику. После закрытия страницы пароль больше не отображается.";
      $("#employeeAccessPrimaryLabel").textContent = posEmployee ? "PIN сотрудника" : "Логин";
      $("#employeeAccessSecondaryLabel").textContent = posEmployee ? "Способ входа" : "Временный пароль";
      $("#createdEmployeeLogin").textContent = posEmployee ? pin : login;
      $("#createdEmployeePassword").textContent = posEmployee ? "Личный PIN в терминале" : password;
      $("#employeeAccessPinField").classList.toggle("hidden", posEmployee || !savedPermissions.posAccess || !pin);
      $("#createdEmployeePin").textContent = savedPermissions.posAccess ? pin : "—";
      const entryUrl = `${location.origin}/${posEmployee ? "pos" : "login"}`;
      $("#createdEmployeeLink").href = entryUrl;
      $("#createdEmployeeLink").textContent = entryUrl;
      $("#employeeAccessHint").textContent = `${employeeRoleLabel(saved.staff_role)} · ${branch?.name || "Заведение"}`;
      lastEmployeeAccessText = posEmployee
        ? `${saved.display_name}\n${employeeRoleLabel(saved.staff_role)} · ${branch?.name || "Заведение"}\nPIN сотрудника: ${pin}\nВход: ${entryUrl}\nВведите PIN на авторизованном терминале.`
        : `${saved.display_name}\n${employeeRoleLabel(saved.staff_role)} · ${branch?.name || "Заведение"}\nВход: ${entryUrl}\nЛогин: ${login}\nВременный пароль: ${password}${savedPermissions.posAccess ? `\nPIN сотрудника: ${pin}` : ""}`;
      $("#employeeAccessModal").classList.remove("hidden");
    } else showToast("Данные сотрудника сохранены");
  } catch (error) {
    if (error.status === 401) { signOutRevokedBranch(); return; }
    showToast(error.message || "Не удалось сохранить сотрудника");
  }
}

const catalogSortDescending = {recipes:false,preparations:false};
function syncCatalogSortHeading(page) {
  const button=document.querySelector(`[data-catalog-sort="${page}"]`);
  button.closest('th').setAttribute('aria-sort',catalogSortDescending[page] ? 'descending' : 'ascending');
  button.querySelector('span').textContent=catalogSortDescending[page] ? '↓' : '↑';
}
document.querySelectorAll('[data-catalog-sort]').forEach(button=>button.addEventListener('click',()=>{
  const page=button.dataset.catalogSort;
  catalogSortDescending[page]=!catalogSortDescending[page];
  if(page === 'recipes') renderRecipes(); else renderPreparations();
}));
document.querySelectorAll('[data-catalog-print]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[popover]').forEach(menu=>{if(menu.matches(':popover-open'))menu.hidePopover();});
  document.body.classList.add('print-catalog');
  window.print();
}));
window.addEventListener('afterprint',()=>document.body.classList.remove('print-catalog'));

function catalogRowDeleteMenu(kind, id, name, label) {
  const menuId = `catalog-delete-${kind}-${encodeURIComponent(String(id))}`;
  return `<button class="catalog-more" data-catalog-more popovertarget="${escapeHtml(menuId)}" type="button" aria-label="Действия: ${escapeHtml(name)}">•••</button><div class="catalog-row-menu" id="${escapeHtml(menuId)}" popover><button type="button" class="catalog-delete-link" data-catalog-delete-kind="${kind}" data-catalog-delete-id="${escapeHtml(String(id))}" data-catalog-delete-name="${escapeHtml(name)}">${uiIcon('trash')}${label}</button></div>`;
}

function catalogRowMenu(kind, id, name, label, isActive) {
  const menuId = `catalog-menu-${kind}-${encodeURIComponent(String(id))}`;
  const stopped = isActive === false;
  return `<button class="catalog-more" data-catalog-more popovertarget="${escapeHtml(menuId)}" type="button" aria-label="Действия: ${escapeHtml(name)}">•••</button><div class="catalog-row-menu" id="${escapeHtml(menuId)}" popover><button type="button" class="catalog-stop-link${stopped ? ' catalog-stop-active' : ''}" data-catalog-stop-kind="${kind}" data-catalog-stop-id="${escapeHtml(String(id))}" data-catalog-stop-name="${escapeHtml(name)}" data-catalog-stop-active="${stopped ? '0' : '1'}">${uiIcon(stopped ? 'play' : 'stop')}${stopped ? 'Вернуть в продажу' : 'Стоп продажу'}</button><button type="button" class="catalog-delete-link" data-catalog-delete-kind="${kind}" data-catalog-delete-id="${escapeHtml(String(id))}" data-catalog-delete-name="${escapeHtml(name)}">${uiIcon('trash')}${label}</button></div>`;
}

function stoppedBadge(isActive) {
  return isActive === false ? '<span class="catalog-stopped-badge">СТОП</span>' : '';
}

function inlineCatalogPrice(kind, item) {
  const displayPrice = kind === 'product' ? catalogDisplayPrice(item.price || 0, item.unit || 'шт') : Number(item.price || 0);
  return `<button class="catalog-inline-price" data-inline-catalog-price="${kind}" data-inline-catalog-id="${escapeHtml(String(item.id))}" data-inline-catalog-name="${escapeHtml(item.name)}" data-inline-catalog-price-value="${Number(item.price || 0)}" type="button" aria-label="Изменить цену продажи: ${escapeHtml(item.name)}" title="Нажмите, чтобы изменить цену">${money(displayPrice)}</button>`;
}

async function saveInlineCatalogPrice(kind, id, price) {
  const isRecipe = kind === "recipe";
  const item = isRecipe ? recipes.find(row => String(row.id) === String(id)) : productById(id);
  if (!item) {
    showToast("Позиция не найдена");
    return false;
  }
  if (isRecipe) {
    if (serverMode) return Boolean(await runServerAction("recipe.upsert", { ...item, station: recipeStation(item), price, is_active: item.is_active !== false }, "Цена техкарты обновлена"));
    item.price = price;
    saveRecipes();
    renderRecipes();
    showToast("Цена техкарты обновлена");
    return true;
  }
  if (serverMode) {
    return Boolean(await runServerAction("product.upsert", {
      id: item.id,
      name: item.name,
      category: item.category || "Без категории",
      barcode: item.barcode || "",
      unit: item.unit || "шт",
      price,
      limit: Number(item.limit || 0),
      weighted: Boolean(item.weighted),
      station: item.station || "",
      image: item.image || "",
      color: item.color || "#5b8fbd",
      markup: Number(item.markup || 0),
      noDiscount: Boolean(item.noDiscount),
      averageCost: Number(item.averageCost || 0),
      is_active: item.is_active !== false
    }, "Цена товара обновлена"));
  }
  item.price = price;
  saveProducts();
  renderProducts();
  showToast("Цена товара обновлена");
  return true;
}

function beginInlineCatalogPriceEdit(button) {
  const { inlineCatalogPrice: kind, inlineCatalogId: id, inlineCatalogName: name } = button.dataset;
  const storedOriginalPrice = Number(button.dataset.inlineCatalogPriceValue);
  const product = kind === 'product' ? productById(id) : null;
  const unit = product?.unit || 'шт';
  const originalPrice = kind === 'product' ? catalogDisplayPrice(storedOriginalPrice, unit) : storedOriginalPrice;
  const cell = button.closest("td");
  const input = document.createElement("input");
  input.className = "catalog-inline-price-input";
  input.type = "number";
  input.min = "0.01";
  input.step = "0.01";
  input.value = String(originalPrice);
  input.dataset.inlinePriceEditor = "true";
  input.setAttribute("aria-label", `Цена продажи: ${name}`);
  cell.replaceChildren(input);

  let finished = false;
  const rerender = () => kind === "recipe" ? renderRecipes() : renderProducts();
  const cancel = () => {
    if (finished) return;
    finished = true;
    rerender();
  };
  const commit = async () => {
    if (finished) return;
    const entered = Number(input.value);
    if (!Number.isFinite(entered) || entered <= 0) {
      finished = true;
      showToast("Цена продажи должна быть больше нуля");
      rerender();
      return;
    }
    const displayPrice = Math.round(entered * 100) / 100;
    const price = kind === 'product' ? catalogStoredPrice(displayPrice, unit) : displayPrice;
    finished = true;
    if (Math.abs(price - storedOriginalPrice) < 1e-12) {
      rerender();
      return;
    }
    input.disabled = true;
    const status = document.createElement("span");
    status.className = "catalog-inline-price-saving";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.innerHTML = '<span class="admin-loading-spinner" aria-hidden="true"></span><span>Сохраняем цену…</span>';
    cell.replaceChildren(status);
    if (!await saveInlineCatalogPrice(kind, id, price)) rerender();
  };
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    } else if (event.key === "Enter") {
      event.preventDefault();
      void commit();
    }
  });
  input.addEventListener("blur", () => void commit());
  input.focus();
  input.select();
}

// Capture menu commands before row handlers open the composition editor.
document.addEventListener('click', event => {
  const more = event.target.closest('[data-catalog-more]');
  if (more) {
    event.stopPropagation();
    const menu = document.getElementById(more.getAttribute('popovertarget'));
    const bounds = more.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(innerWidth - 220, bounds.right - 210))}px`;
    menu.style.top = `${Math.max(8, Math.min(innerHeight - 68, bounds.bottom + 4))}px`;
    return;
  }
  const stop = event.target.closest('[data-catalog-stop-kind]');
  if (stop) {
    event.stopPropagation();
    stop.closest('[popover]')?.hidePopover();
    requestCatalogStop(stop.dataset.catalogStopKind, stop.dataset.catalogStopId, stop.dataset.catalogStopName, stop.dataset.catalogStopActive === '1');
    return;
  }
  const remove = event.target.closest('[data-catalog-delete-kind]');
  if (!remove) return;
  event.stopPropagation();
  remove.closest('[popover]')?.hidePopover();
  requestCatalogDelete(remove.dataset.catalogDeleteKind, remove.dataset.catalogDeleteId, remove.dataset.catalogDeleteName);
}, true);

function listMatches(scope, row, context) { return window.AdminFilters?.matches(scope, row, context) ?? true; }
function listResult(scope, count, total) { window.AdminFilters?.result(scope, count, total); }

function filteredRecipes() {
  const query = $("#recipeSearch").value.trim().toLowerCase();
  const category = $("#recipeCategory").value;
  const station = $("#recipeStationFilter").value;
  return recipes.filter(recipe => !recipe.parentId && (category === "Все категории" || recipe.category === category) && (station === "Все цеха" || recipeStation(recipe) === station) && [recipe,...recipes.filter(item=>String(item.parentId)===String(recipe.id))].some(item=>(!query || item.name.toLowerCase().includes(query)) && listMatches("recipe-list",{...item,_groupActive:recipe.is_active!==false&&item.is_active!==false})));
}

function renderRecipes() {
  const visible = filteredRecipes();
  visible.sort((a,b)=>(catalogSortDescending.recipes ? -1 : 1)*a.name.localeCompare(b.name,'ru',{numeric:true}));
  syncCatalogSortHeading('recipes');
  $("#recipeCount").textContent = recipes.filter(recipe=>!recipe.parentId).length;
  $("#ingredientCount").textContent = ingredients.length;
  $("#recipesTable").innerHTML = visible.map((recipe) => {
    const cost = recipeCost(recipe);
    const variants=recipe.variantName ? [recipe,...recipes.filter(item=>String(item.parentId)===String(recipe.id))].filter(item=>listMatches('recipe-list',{...item,_groupActive:recipe.is_active!==false&&item.is_active!==false})) : [];
    return `<tr data-recipe-id="${recipe.id}" class="${recipe.is_active === false ? 'catalog-stopped' : ''}"><td><div class="dish-cell">${CatalogCover.thumb(recipe)}<div><strong>${escapeHtml(recipe.groupName || recipe.name)}</strong>${stoppedBadge(recipe.is_active)}${variants.length ? `<small>${variants.length} модификаций · ${variants.map(item=>escapeHtml(item.variantName)).join(', ')}</small>` : ''}</div></div></td><td>${escapeHtml(recipe.category)}</td><td class="catalog-number">${variants.length ? 'По модификациям' : `${decimal(recipe.yield / 1000,3)} <span class="catalog-unit">${recipe.yieldUnit === "л" ? "л" : "кг"}</span>`}</td><td class="catalog-number"><strong>${variants.length ? 'По модификациям' : money(cost)}</strong></td><td class="catalog-number"><strong>${variants.length ? `от ${money(Math.min(...variants.map(item=>item.price)))}` : inlineCatalogPrice("recipe", recipe)}</strong></td><td class="catalog-actions-cell"><div class="catalog-row-actions"><button class="poster-action secondary-action" ${variants.length ? 'data-recipe-edit' : 'data-recipe-compose'}="${recipe.id}" type="button">${variants.length ? 'Составы' : 'Состав'}</button><button class="poster-action secondary-action" data-recipe-edit="${recipe.id}" type="button">Изменить</button>${catalogRowMenu('recipe', recipe.id, recipe.groupName || recipe.name, 'Удалить техкарту', recipe.is_active)}</div></td></tr>`;
  }).join("") || '<tr class="table-empty"><td colspan="6">Техкарты не найдены. Измените поиск или категорию.</td></tr>';
  listResult("recipe-list", visible.length, recipes.filter(row=>!row.parentId).length);
}

function renderProducts() {
  const query = $("#productSearch").value.trim().toLowerCase();
  const category = $("#productCategoryFilter").value;
  const visible = products.filter((product) => !product.parentId && (category === "Все категории" || product.category === category) && [product, ...products.filter(item => String(item.parentId) === String(product.id))].some(item => (!query || item.name.toLowerCase().includes(query) || (item.barcode || "").includes(query)) && listMatches("product-list", {...item,_groupActive:product.is_active!==false&&item.is_active!==false})));
  $("#productsCount").textContent = products.filter(product => !product.parentId).length;
  $("#productsTable").innerHTML = visible.map((product) => {
    const branchId = currentSession.branchId || pendingOwnerObjectScope || branches[0]?.id || "";
    const unitCost = branchUnitCost(branchId, product.id);
    const productMarkup = unitCost ? (product.price - unitCost) / unitCost * 100 : 0;
    const variants = product.variantName ? [product, ...products.filter(item => String(item.parentId) === String(product.id))].filter(item=>listMatches("product-list",{...item,_groupActive:product.is_active!==false&&item.is_active!==false})) : [];
    const saleVariants = variants.filter(item=>product.is_active!==false&&item.is_active!==false);
    const priceVariants = saleVariants.length ? saleVariants : variants;
    const stoppedVariants = products.filter(item=>String(item.parentId)===String(product.id)&&item.is_active===false);
    const stoppedDetails = stoppedVariants.length ? `<details class="catalog-stopped-variants"><summary>Остановлены: ${stoppedVariants.length}</summary><ul>${stoppedVariants.map(item=>`<li>${escapeHtml(item.variantName || item.name)} · стоп-продажа</li>`).join('')}</ul></details>` : '';
    const stockTotal = variants.length ? saleVariants.reduce((sum,item) => sum + branchStock(branchId, item.id), 0) : branchStock(branchId, product.id);
    const variantCount = variants.length;
    const displayUnit = catalogDisplayUnit(product.unit);
    const displayStock = catalogDisplayQuantity(stockTotal, product.unit);
    const displayCost = catalogDisplayPrice(unitCost, product.unit);
    const displayPriceLabel = variants.length ? `от ${money(Math.min(...priceVariants.map(item=>catalogDisplayPrice(item.price,item.unit))) )}` : inlineCatalogPrice("product", product);
    return `<tr class="${product.is_active === false ? 'catalog-stopped' : ''}"><td><div class="dish-cell"><span class="dish-color" style="background:${escapeHtml(product.color || "#5b8fbd")}">${product.image ? `<img src="${escapeHtml(product.image)}" alt="" />` : escapeHtml(product.name.slice(0, 1))}</span><div><strong>${escapeHtml(product.groupName || product.name)}</strong>${stoppedBadge(product.is_active)}<small>${product.variantName ? `${variantCount} модификаций` : "Готовый товар · без рецепта"}</small>${stoppedDetails}</div></div></td><td>${product.category}</td><td>${variants.length ? "По модификациям" : escapeHtml(product.barcode || "—")}</td><td>${variants.length ? "По модификациям" : money(displayCost)}</td><td><strong>${displayPriceLabel}</strong></td><td><span class="margin-value">${variants.length ? "—" : `${decimal(productMarkup)}%`}</span></td><td>${decimal(displayStock, 3)} ${escapeHtml(displayUnit)}</td><td class="catalog-actions-cell"><div class="catalog-row-actions"><button class="poster-action secondary-action" data-product-edit="${product.id}" type="button">Изменить</button>${catalogRowMenu('product', product.id, product.groupName || product.name, 'Удалить товар', product.is_active)}</div></td></tr>`;
  }).join("");
  listResult("product-list", visible.length, products.filter(row=>!row.parentId).length);
}

function preparationById(id) {
  return preparations.find((preparation) => String(preparation.id) === String(id));
}

function recipeUsesPreparation(recipe, preparationId, visited = new Set()) {
  for (const component of recipe?.components || []) {
    if (component.preparationId == null) continue;
    const linkedId = String(component.preparationId);
    if (linkedId === String(preparationId)) return true;
    if (visited.has(linkedId)) continue;
    visited.add(linkedId);
    const nestedPreparation = preparationById(linkedId);
    if (nestedPreparation && recipeUsesPreparation(nestedPreparation, preparationId, visited)) return true;
  }
  return false;
}

function preparationRecipeLinks(preparation) {
  return recipes.filter(recipe => recipeUsesPreparation(recipe, preparation.id));
}

function preparationCost(preparation) {
  if (!preparation?.components?.length) return Number(preparation?.cost || 0);
  return stockRecipeComponents(preparation).reduce((sum,row)=>sum+row.gross/1000*catalogDisplayPrice(catalogStockUnitCost(row.ingredientId),stockEntityById(row.ingredientId)?.unit || 'кг'),0);
}

function filteredPreparations() {
  const query = $("#preparationSearch").value.trim().toLowerCase();
  const category = $("#preparationCategoryFilter").value;
  const linkFilter = $("#preparationRecipeLinkFilter").value;
  return preparations.filter((preparation) => {
    const linkedRecipes = preparationRecipeLinks(preparation);
    const linked = linkedRecipes.length > 0;
    return (!query || preparation.name.toLowerCase().includes(query) || String(preparation.usedIn || "").toLowerCase().includes(query) || linkedRecipes.some(recipe => recipe.name.toLowerCase().includes(query)))
      && (category === "Все категории" || preparation.category === category)
      && (linkFilter === "all" || (linkFilter === "linked") === linked);
  }).filter(item => listMatches("preparation-list", item));
}

function openPreparationProduction(identity = preparations[0]?.id) {
  if(!canAccessView("logistics"))return;
  if(!serverMode){showToast('Производство п/ф доступно после подключения к серверу');return;}
  const preparation=preparationById(identity);
  if(!preparation){showToast('Сначала создайте полуфабрикат в меню');return;}
  const dialog=document.createElement('dialog');
  dialog.className='preparation-production-dialog';
  const allowed=branches.filter(row=>row.status!=='inactive'&&(currentRole==='owner'||row.id===currentSession.branchId));
  const history=(logisticsState.preparationProductions||[]).filter(row=>String(row.preparationId)===String(identity)).slice(0,20);
  const outputUnit=preparation.yieldUnit==='л'?'л':'кг';
  dialog.innerHTML=`<form><h2>Произвести: ${escapeHtml(preparation.name)}</h2>
    <label>Полуфабрикат<select name="preparationId">${preparations.map(row=>`<option value="${escapeHtml(row.id)}" ${String(row.id)===String(identity)?'selected':''}>${escapeHtml(row.name)}</option>`).join('')}</select></label>
    <p>Ингредиенты спишутся сейчас. При изготовлении блюд будет расходоваться готовый полуфабрикат без повторного списания сырья. После первого производства этот п/ф учитывается как готовый остаток на всех складах.</p>
    <label>Склад<select name="branchId" required>${allowed.map(row=>`<option value="${escapeHtml(row.id)}">${escapeHtml(row.name)}</option>`).join('')}</select></label>
    <label>Фактический выход, ${outputUnit}<input name="weight" type="number" min="0.001" step="0.001" required value="${Number(preparation.yield||0)/1000}"></label>
    <p data-production-status role="status"></p><div class="preparation-production-actions"><button type="button" data-cancel>Отмена</button><button type="submit" class="primary-button">Произвести</button></div>
    <h3>Последние производства</h3>${history.length?`<ul>${history.map(row=>`<li>${escapeHtml(row.number)} · ${escapeHtml(branchById(row.branchId)?.name||row.branchId)} · ${decimal(row.weight,3)} ${outputUnit} · ${money(row.cost)}</li>`).join('')}</ul>`:'<p>Пока нет проведённых производств.</p>'}</form>`;
  document.body.append(dialog);
  dialog.querySelector('[name=preparationId]').onchange=event=>{const next=event.target.value;dialog.close();openPreparationProduction(next);};
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove());
  let busy=false;
  dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
  dialog.querySelector('form').onsubmit=async event=>{
    event.preventDefault();if(busy)return;
    const form=event.currentTarget,weight=Number(form.elements.weight.value),branchId=form.elements.branchId.value;
    if(!Number.isFinite(weight)||weight<=0)return;
    busy=true;dialog.setAttribute('aria-busy','true');
    const controls=[...form.querySelectorAll('input,select,button')];controls.forEach(control=>control.disabled=true);
    const status=form.querySelector('[data-production-status]');status.textContent='Проводим производство…';
    try {
      const response=await runServerAction('preparation.produce',{preparationId:identity,branchId,weight});
      if(response){dialog.close();showToast('Полуфабрикат произведён. Остатки и себестоимость обновлены.');}
      else status.textContent='Производство не подтверждено. Проверьте сообщение и повторите попытку — повтор не спишет сырьё дважды.';
    } finally {busy=false;dialog.removeAttribute('aria-busy');controls.forEach(control=>control.disabled=false);}
  };
  dialog.showModal();
}

function renderPreparations() {
  const visible = filteredPreparations();
  visible.sort((a,b)=>(catalogSortDescending.preparations ? -1 : 1)*a.name.localeCompare(b.name,'ru',{numeric:true}));
  syncCatalogSortHeading('preparations');
  $("#preparationsCount").textContent = preparations.length;
  $("#preparationsTable").innerHTML = visible.length ? visible.map((preparation) => {
    const batchCost = preparationCost(preparation);
    const unitCost = Number(preparation.yield) > 0 ? batchCost / (Number(preparation.yield) / 1000) : 0;
    const outputUnit = preparation.yieldUnit === 'л' ? 'л' : 'кг';
    const id = escapeHtml(String(preparation.id));
    return `<tr data-preparation-id="${id}" class="${preparation.is_active === false ? 'catalog-stopped' : ''}"><td><button class="dish-cell preparation-open" data-preparation-compose="${id}" type="button" aria-haspopup="dialog" aria-label="Состав: ${escapeHtml(preparation.name)}">${CatalogCover.thumb(preparation)}<span><strong>${escapeHtml(preparation.name)}</strong>${stoppedBadge(preparation.is_active)}</span></button></td><td>${escapeHtml(preparation.category || "Без категории")}</td><td class="catalog-number">${decimal(preparation.yield/1000,3)} <span class="catalog-unit">${outputUnit}</span></td><td class="catalog-number"><strong>${money(batchCost)}</strong><small>${money(unitCost)} / ${outputUnit}</small></td><td><div class="preparation-row-actions catalog-row-actions"><button class="poster-action secondary-action" data-preparation-compose="${id}" type="button" aria-haspopup="dialog">Состав</button><button class="poster-action secondary-action" data-preparation-edit="${id}" type="button">Изменить</button>${canAccessView("logistics") ? `<button class="poster-action secondary-action" data-preparation-produce="${id}" type="button">Произвести</button>` : ""}${catalogRowMenu('preparation', preparation.id, preparation.name, 'Удалить полуфабрикат', preparation.is_active)}</div></td></tr>`;
  }).join("") : `<tr class="table-empty"><td colspan="5">${preparations.length ? "По заданным условиям полуфабрикаты не найдены" : "Полуфабрикаты ещё не настроены"}</td></tr>`;
  listResult("preparation-list", visible.length, preparations.length);
}

function renderIngredientsMenu() { window.IngredientsList.render(); }

function renderMenuCategories() {
  syncMenuCategoryRegistries();
  ingredientCategories = normalizeIngredientCategories(ingredientCategories);
  const visibleCategories = menuCategories.filter(row => listMatches("category-list",row));
  $("#menuCategoriesTable").innerHTML = visibleCategories.length ? visibleCategories.map((category) => {
    const index = menuCategories.indexOf(category);
    const recipeCount = recipes.filter(item => item.category === category.name).length;
    const productCount = products.filter(item => item.category === category.name).length;
    return `<tr class="${category.is_active === false ? 'catalog-stopped' : ''}"><td><div class="menu-category-cell">${CatalogCover.thumb(category)}<strong>${escapeHtml(category.name)}</strong>${stoppedBadge(category.is_active)}</div></td><td>${productCount}</td><td>${recipeCount}</td><td>${category.color.toUpperCase()}</td><td class="catalog-actions-cell"><div class="catalog-row-actions"><button class="poster-action secondary-action" data-menu-category-edit="${index}" type="button">Изменить</button>${catalogRowMenu('menu-category', category.name, category.name, 'Удалить категорию меню', category.is_active)}</div></td></tr>`;
  }).join('') : '<tr class="table-empty"><td colspan="5">Категории ещё не созданы.</td></tr>';

  const visibleIngredientCategories = ingredientCategories.filter(row=>listMatches("ingredient-categories",row));
  $("#ingredientCategoriesTable").innerHTML = visibleIngredientCategories.map(category => {
    const index = ingredientCategories.indexOf(category);
    const branchId = currentSession.branchId || pendingOwnerObjectScope || branches[0]?.id || "";
    const group = ingredients.filter((ingredient) => String(ingredient.category||"").trim().toLocaleLowerCase("ru") === category.toLocaleLowerCase("ru"));
    const value = group.reduce((sum, ingredient) => sum + branchStock(branchId, ingredient.id) * branchUnitCost(branchId, ingredient.id), 0);
    return `<tr><td><button class="dish-cell" type="button" data-ingredient-category-name="${escapeHtml(category)}" aria-haspopup="dialog" aria-label="Редактировать категорию ${escapeHtml(category)}">${CatalogCover.thumb(ingredientCategoryAppearance(category), category)}<strong>${escapeHtml(category)}</strong></button></td><td>${group.length}</td><td>${money(value)}</td><td class="catalog-actions-cell"><div class="catalog-row-actions"><button class="poster-action secondary-action" data-ingredient-category-edit="${index}" type="button">Изменить</button>${catalogRowDeleteMenu('ingredient-category', category, category, 'Удалить категорию')}</div></td></tr>`;
  }).join("");

  const visibleStations = stations.filter(row=>listMatches("stations",row));
  $("#stationsTable").innerHTML = visibleStations.length ? visibleStations.map((station) => {
    const linkedRecipes = recipes.filter((recipe) => recipeStation(recipe) === station.name).length;
    const linkedPreparations = preparations.filter((preparation) => preparation.station === station.name).length;
    return `<tr><td><strong>${escapeHtml(station.name)}</strong>${linkedPreparations ? `<small>${linkedPreparations} ${pluralRu(linkedPreparations, "полуфабрикат", "полуфабриката", "полуфабрикатов")}</small>` : ""}</td><td>${escapeHtml(stationWarehouseLabel(station))}</td><td>${linkedRecipes}</td><td>${escapeHtml(station.destination || "Без печати")}</td><td><button class="poster-action secondary-action" data-station-edit="${escapeHtml(station.name)}" type="button">Изменить</button></td></tr>`;
  }).join("") : '<tr class="table-empty"><td colspan="5">Цеха ещё не настроены. Добавьте первый цех.</td></tr>';
  listResult("ingredient-categories",visibleIngredientCategories.length,ingredientCategories.length);
  listResult("stations",visibleStations.length,stations.length);
  listResult("category-list", visibleCategories.length, menuCategories.length);
  refreshCategoryControls();
  ["recipe-list","product-list","preparation-list"].forEach(scope=>window.AdminFilters?.sync(scope));
}

function refreshCategoryControls() {
  const selectedRecipeCategory = $("#recipeCategory").value;
  $("#recipeCategory").innerHTML = `<option>Все категории</option>${recipeCategories.map((category) => `<option value="${escapeHtml(category.name)}">${escapeHtml(category.name)}</option>`).join("")}`;
  $("#recipeCategory").value = [...$("#recipeCategory").options].some((option) => option.value === selectedRecipeCategory) ? selectedRecipeCategory : "Все категории";
  const selectedProductCategory = $("#productCategoryFilter").value;
  $("#productCategoryFilter").innerHTML = `<option>Все категории</option>${productCategories.map((category) => `<option value="${escapeHtml(category.name)}">${escapeHtml(category.name)}</option>`).join("")}`;
  $("#productCategoryFilter").value = [...$("#productCategoryFilter").options].some((option) => option.value === selectedProductCategory) ? selectedProductCategory : "Все категории";
  const previousPreparation = $("#preparationCategoryFilter").value;
  const preparationCategories = [...new Set(preparations.map(row=>row.category||'Без категории'))].sort((a,b)=>a.localeCompare(b,'ru'));
  $("#preparationCategoryFilter").innerHTML = '<option>Все категории</option>' + preparationCategories.map(name=>`<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
  $("#preparationCategoryFilter").value = preparationCategories.includes(previousPreparation) ? previousPreparation : 'Все категории';
  const selectedStockCategory = $("#stockCategoryFilter").value;
  const stockCategories = [...new Set([...ingredientCategories, ...menuCategories.map((category) => category.name), ...producedStockSources().map(row=>row.category).filter(Boolean)])];
  $("#stockCategoryFilter").innerHTML = `<option>Все категории</option>${stockCategories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}`;
  $("#stockCategoryFilter").value = [...$("#stockCategoryFilter").options].some((option) => option.value === selectedStockCategory) ? selectedStockCategory : "Все категории";
  const stationNames = stationNamesWithLegacy();
  [$("#recipeStationFilter"), $("#productionStationFilter")].forEach((select) => {
    const selected = select.value;
    select.innerHTML = `<option>Все цеха</option>${stationNames.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("")}`;
    select.value = [...select.options].some((option) => option.value === selected) ? selected : "Все цеха";
  });
}

function openCategoryForm(kind, index = null) {
  if(catalogSavesInProgress.has("category"))return;
  setCatalogSaveStatus("category", "");
  syncMenuCategoryRegistries();
  editingCategoryKind = ["recipe", "product", "menu"].includes(kind) ? "menu" : kind;
  const isMenuCategory = editingCategoryKind === "menu";
  const registry = isMenuCategory ? menuCategories : ingredientCategories;
  const entry = index == null ? null : registry[Number(index)];
  editingCategoryName = isMenuCategory ? entry?.name || null : entry || null;
  catalogEditRevisions.category=entry ? serverWorkspaceState?.categoryRevisions?.[isMenuCategory?'menu':'ingredient']?.[editingCategoryName] || null : 'new';
  const linkedItems = isMenuCategory ? [...recipes, ...products] : ingredients;
  const linkedCount = isMenuCategory
    ? linkedItems.filter((item) => item.category === editingCategoryName).length
    : ingredients.filter((item) => String(item.category||"").trim().toLocaleLowerCase("ru") === String(editingCategoryName||"").toLocaleLowerCase("ru")).length;
  $("#categoryModalEyebrow").textContent = isMenuCategory ? "Меню / Категории товаров и техкарт" : "Меню / Категории ингредиентов";
  $("#categoryModalTitle").textContent = entry ? "Редактировать категорию" : "Новая категория";
  $("#categoryModalDescription").textContent = isMenuCategory
    ? "Общая категория для товаров и техкарт. Изменения отображаются на кассе."
    : "Категория используется в складском учёте, фильтрах и инвентаризации.";
  $("#categoryNameInput").value = editingCategoryName || "";
  $("#categoryColorField").classList.remove("hidden");
  const color = isMenuCategory ? entry?.color || categoryPalette[registry.length % categoryPalette.length] : ingredientCategoryAppearance(entry).color || "#633d60";
  $("#categoryColorInput").value = color;
  $("#categoryColorText").value = color.toUpperCase();
  CatalogCover.open("category", isMenuCategory ? entry : ingredientCategoryAppearance(entry), "categoryColorInput");
  $("#categoryLinkedText").textContent = entry
    ? `${linkedCount} ${pluralRu(linkedCount, "связанная позиция будет обновлена", "связанные позиции будут обновлены", "связанных позиций будут обновлены")} автоматически.`
    : "Категорию можно создать заранее и затем выбрать в карточке позиции.";
  $("#deleteCategoryButton").classList.toggle("hidden", !entry);
  $("#saveCategoryButton").textContent = "Сохранить";
  $("#categoryModal").classList.remove("hidden");
  setTimeout(() => $("#categoryNameInput").focus(), 20);
}

async function saveCategoryForm() {
  return withCatalogSave("category", saveCategoryFormContent);
}

async function saveCategoryFormContent() {
  if (!CatalogCover.ready("category")) return;
  const name = $("#categoryNameInput").value.trim();
  if (!name) {
    showToast("Введите название категории");
    return;
  }
  const isMenuCategory = editingCategoryKind === "menu";
  const categoryRegistry = isMenuCategory ? menuCategories : ingredientCategories;
  const duplicate = isMenuCategory
    ? categoryRegistry.some((category) => category.name.toLowerCase() === name.toLowerCase() && category.name !== editingCategoryName)
    : ingredientCategories.some((category) => category.toLowerCase() === name.toLowerCase() && category !== editingCategoryName);
  if (duplicate) {
    showToast("Категория с таким названием уже существует");
    return;
  }
  const colorText = $("#categoryColorText").value.trim();
  const color = /^#[0-9a-f]{6}$/i.test(colorText) ? colorText.toLowerCase() : $("#categoryColorInput").value.toLowerCase();
  const image = CatalogCover.read("category").image;
  const payload = { kind: editingCategoryKind, originalName: editingCategoryName, name, color, image };
  if (serverMode) {
    const response = await runServerAction("category.upsert", payload);
    if (!response) return;
    $("#categoryModal").classList.add("hidden");
    switchMenuPage(isMenuCategory ? "menu-categories" : "ingredient-categories");
    showToast(editingCategoryName ? "Категория и связанные позиции обновлены" : "Категория создана");
    return;
  }
  if (isMenuCategory) {
    const items = [...recipes, ...products];
    if (editingCategoryName) {
      const category = categoryRegistry.find((item) => item.name === editingCategoryName);
      if (category) Object.assign(category, { name, color, image });
      items.forEach((item) => { if (item.category === editingCategoryName) item.category = name; });
    } else categoryRegistry.push({ name, color, image });
    saveRecipes();
    saveProducts();
  } else {
    if (editingCategoryName) {
      const categoryIndex = ingredientCategories.indexOf(editingCategoryName);
      if (categoryIndex >= 0) ingredientCategories[categoryIndex] = name;
      ingredients.forEach((ingredient) => { if (String(ingredient.category||"").trim().toLocaleLowerCase("ru") === editingCategoryName.toLocaleLowerCase("ru")) ingredient.category = name; });
    } else ingredientCategories.push(name);
    saveIngredients();
  }
  if (!isMenuCategory) {
    if(editingCategoryName)for(const key of Object.keys(ingredientCategoryCovers))if(key.toLocaleLowerCase('ru')===editingCategoryName.toLocaleLowerCase('ru')&&key!==name)delete ingredientCategoryCovers[key];
    ingredientCategoryCovers[name] = {color,image};
  }
  syncMenuCategoryRegistries();
  saveCategoryRegistries();
  $("#categoryModal").classList.add("hidden");
  renderAll();
  switchMenuPage(isMenuCategory ? "menu-categories" : "ingredient-categories");
  showToast(editingCategoryName ? "Категория и связанные позиции обновлены" : "Категория создана");
}

function stationDestinationMode(destination) {
  const value = String(destination || "");
  if (!value || value === "Без печати") return "none";
  return value.toLowerCase().includes("принтер") ? "printer" : "screen";
}

function updateStationDestinationField() {
  const mode = $("#stationDestinationMode").value;
  $("#stationDestinationField").classList.toggle("hidden", mode === "none");
  const label = $("#stationDestinationField span");
  label.textContent = mode === "printer" ? "Название принтера" : "Название экрана кухни";
  $("#stationDestinationInput").placeholder = mode === "printer" ? "Например, Принтер горячего цеха" : "Например, Экран кухни №1";
}

function openStationForm(stationName = null) {
  const station = stations.find((entry) => entry.name === stationName);
  editingStationName = station?.name || null;
  $("#stationModalTitle").textContent = station ? "Редактировать цех" : "Новый цех";
  $("#stationNameInput").value = station?.name || "";
  $("#stationBranchInput").innerHTML = branches.length
    ? branches.map((branch) => `<option value="${escapeHtml(branch.id)}">${escapeHtml(branch.name)} · склад точки</option>`).join("")
    : '<option value="">Сначала создайте точку</option>';
  $("#stationBranchInput").value = station?.branchId || pendingOwnerObjectScope || branches[0]?.id || "";
  const mode = stationDestinationMode(station?.destination);
  $("#stationDestinationMode").value = mode;
  $("#stationDestinationInput").value = mode === "none" ? "" : station?.destination || "";
  updateStationDestinationField();
  const linkedRecipes = station ? recipes.filter((recipe) => recipeStation(recipe) === station.name).length : 0;
  const linkedPreparations = station ? preparations.filter((preparation) => preparation.station === station.name).length : 0;
  $("#stationLinkedText").textContent = station
    ? `${linkedRecipes} ${pluralRu(linkedRecipes, "техкарта", "техкарты", "техкарт")} и ${linkedPreparations} ${pluralRu(linkedPreparations, "полуфабрикат", "полуфабриката", "полуфабрикатов")} будут обновлены при переименовании.`
    : "После создания цех можно назначить технологическим картам и полуфабрикатам.";
  $("#deleteStationButton").classList.toggle("hidden", !station);
  $("#saveStationButton").textContent = "Сохранить";
  $("#stationModal").classList.remove("hidden");
  setTimeout(() => $("#stationNameInput").focus(), 20);
}

async function saveStationForm() {
  const name = $("#stationNameInput").value.trim();
  const branchId = $("#stationBranchInput").value;
  const mode = $("#stationDestinationMode").value;
  const destinationName = $("#stationDestinationInput").value.trim();
  if (!name) { showToast("Введите название цеха"); return; }
  if (!branchById(branchId)) { showToast("Выберите точку и склад списания"); return; }
  if (mode !== "none" && !destinationName) { showToast("Укажите название экрана или принтера"); return; }
  if (stations.some((station) => station.name.toLowerCase() === name.toLowerCase() && station.name !== editingStationName)) {
    showToast("Цех с таким названием уже существует");
    return;
  }
  const destination = mode === "none" ? "Без печати" : destinationName;
  const payload = { originalName: editingStationName, name, branchId, destination };
  if (serverMode) {
    const response = await runServerAction("station.upsert", payload);
    if (!response) return;
    $("#stationModal").classList.add("hidden");
    switchMenuPage("stations");
    showToast(editingStationName ? "Цех и связанные позиции обновлены" : "Цех создан");
    return;
  }
  const existing = stations.find((station) => station.name === editingStationName);
  if (existing) {
    const previousName = existing.name;
    recipes.forEach((recipe) => { if (recipeStation(recipe) === previousName) recipe.station = name; });
    preparations.forEach((preparation) => { if (preparation.station === previousName) preparation.station = name; });
    products.forEach(product => { if (product.station === previousName) product.station = name; });
    saveProducts();
    Object.assign(existing, { name, branchId, warehouse: stationWarehouseLabel({ branchId }), destination });
  } else stations.push({ name, branchId, warehouse: stationWarehouseLabel({ branchId }), destination });
  saveStations();
  saveRecipes();
  savePreparations();
  $("#stationModal").classList.add("hidden");
  renderAll();
  switchMenuPage("stations");
  showToast(editingStationName ? "Цех и связанные позиции обновлены" : "Цех создан");
}

function renderStock(scope = stockDisplayScope) {
  const select = $("#stockWarehouseFilter");
  const previous = select.value;
  const allowed = branches.filter(row=>currentRole==='owner'||row.id===currentSession.branchId);
  select.innerHTML = (currentRole==='owner'?'<option value="all">Вся сеть</option>':'') + allowed.map(row=>`<option value="${escapeHtml(row.id)}">${escapeHtml(row.name)}</option>`).join('');
  select.value = [...select.options].some(option=>option.value===previous) ? previous : currentRole==='owner'?'all':String(currentSession.branchId||'');
  window.AdminFilters?.sync('stock-list');
  const query = $("#stockSearch").value.trim().toLowerCase();
  const category = $("#stockCategoryFilter").value;
  const branchId = select.value === 'all' ? null : select.value;
  const branch = branchById(branchId);
  const networkMode = currentRole==='owner' && select.value==='all';
  stockDisplayScope = networkMode ? 'network' : 'branch';
  const stockEntities = allStockSources();
  const quantityFor = entity => stockFilterMetrics(entity).quantity;
  const costFor = entity => stockFilterMetrics(entity).cost;
  const visible = stockEntities.filter(entity=>(!query || [entity.name,entity.id,entity.barcode].some(value=>String(value||'').toLowerCase().includes(query))) && (category==='Все категории'||entity.category===category) && listMatches('stock-list',entity));
  const stockValue = visible.reduce((sum, entity) => sum + quantityFor(entity) * costFor(entity), 0);
  const lowCount = visible.filter((entity) => quantityFor(entity) <= Number(entity.limit || 0)).length;
  $("#stockValue").textContent = money(stockValue);
  $("#stockValueCaption").textContent = networkMode ? "суммарно по всем точкам" : `на складе ${branch?.short || "точки"}`;
  $("#stockPositions").textContent = visible.filter((entity) => quantityFor(entity) > 0).length;
  $("#stockPositionsCaption").textContent = networkMode ? "есть хотя бы на одной точке" : "фактически есть на точке";
  $("#lowStockCount").textContent = lowCount;
  $("#lowStockLabel").textContent = "Ниже лимита";
  $("#lowStockCaption").textContent = "нужно заказать поставщику";
  $("#stockLimitHeading").textContent = "Лимит";
  const lastSupply = (logisticsState.supplies || []).filter((supply) => networkMode || supply.branchId === branchId).sort((a, b) => new Date(b.receivedAt || b.createdAt) - new Date(a.receivedAt || a.createdAt))[0];
  $("#lastSupplyLabel").textContent = "Последняя приёмка";
  $("#lastSupplyTotal").textContent = lastSupply ? money(lastSupply.total || 0) : "—";
  $("#lastSupplyCaption").textContent = lastSupply ? `${new Date(lastSupply.receivedAt || lastSupply.createdAt).toLocaleDateString("ru-RU")} · ${lastSupply.supplier}` : "поставок пока нет";
  $("#stockTable").innerHTML = visible.map((entity) => {
    const available = quantityFor(entity);
    const limit = Number(entity.limit || 0);
    const low = available <= limit;
    const critical = available <= limit * .6;
    const movement = networkMode ? "Суммарно по сети" : entity.itemType === "preparation" ? "Произведённый полуфабрикат" : isProductEntity(entity) ? "Готовый товар точки" : "Сырьё кухни точки";
    const status = critical ? "Критично" : low ? "Заказать" : "В норме";
    const unitCost = costFor(entity);
    const displayUnit = catalogDisplayUnit(entity.unit);
    return `<tr><td><span class="stock-name">${escapeHtml(entity.name)}</span><small>${movement}</small></td><td>${escapeHtml(entity.category)}</td><td><span class="stock-value ${low ? "low" : ""}">${decimal(catalogDisplayQuantity(available,entity.unit), 3)} ${escapeHtml(displayUnit)}</span></td><td>${money(catalogDisplayPrice(unitCost,entity.unit))} / ${escapeHtml(displayUnit)}</td><td><strong>${money(available * unitCost)}</strong></td><td>${decimal(catalogDisplayQuantity(limit,entity.unit), 3)} ${escapeHtml(displayUnit)}</td><td><span class="status-badge ${critical ? "bad" : low ? "warn" : "good"}">${status}</span></td></tr>`;
  }).join("");
  listResult("stock-list", visible.length, stockEntities.length);
}

function supplierDocuments(supplier) {
  return (logisticsState.supplies || []).filter((supply) => supply.supplierId === supplier.id).map((supply) => ({ ...supply, createdAt: supply.receivedAt || supply.createdAt }));
}

function supplierLocationLabels(supplier) {
  return (supplier.locations || (branches[0]?.id ? [branches[0].id] : [])).map((location) => branchById(location)?.name || location);
}

function renderSuppliers() {
  const query = $("#supplierSearch").value.trim().toLowerCase();
  const status = $("#supplierStatusFilter").value;
  const visible = suppliers.filter((supplier) => {
    const haystack = `${supplier.name} ${supplier.inn} ${supplier.phone} ${supplier.email || ""} ${supplier.contact}`.toLowerCase();
    return (!query || haystack.includes(query)) && (status === "all" || supplier.status === status) && listMatches("suppliers",supplier);
  });
  $("#supplierCount").textContent = visible.length;
  $("#suppliersTable").innerHTML = visible.map((supplier) => {
    const documents = supplierDocuments(supplier);
    const total = documents.reduce((sum, document) => sum + Number(document.total || 0), 0);
    const lastDelivery = documents.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    const debt = documents.reduce((sum, document) => sum + Number(document.debt || 0), 0);
    const action = `<div class="catalog-row-actions"><button class="poster-action secondary-action" data-supplier-edit="${escapeHtml(supplier.id)}" type="button">Изменить</button>${currentRole==='owner'?catalogRowDeleteMenu('supplier',supplier.id,supplier.name,'Удалить поставщика'):''}</div>`;
    const contactDetails = [supplier.contact, supplier.email].filter(Boolean).join(" · ") || "Контакт не указан";
    return `<tr><td><strong>${escapeHtml(supplier.name)}</strong><small>${supplier.inn ? `ИНН ${escapeHtml(supplier.inn)}` : escapeHtml(supplier.comment || "Без комментария")}</small></td><td><div class="supplier-location-tags"><span>Весь аккаунт</span></div></td><td><strong>${escapeHtml(supplier.phone || "—")}</strong><small>${escapeHtml(contactDetails)}</small></td><td>${escapeHtml(supplier.address || "—")}</td><td><strong>${documents.length}</strong><small>${lastDelivery ? `последняя ${new Date(lastDelivery.createdAt).toLocaleDateString("ru-RU")}` : "поставок ещё нет"}</small></td><td><strong>${money(total)}</strong></td><td><strong class="${debt > 0 ? "deficit-value" : "available-value"}">${money(debt)}</strong></td><td><span class="status-badge ${supplier.status === "active" ? "good" : "warn"}">${supplier.status === "active" ? "Активный" : "Архивный"}</span></td><td>${action}</td></tr>`;
  }).join("");
  $("#suppliersEmpty").classList.toggle("hidden", visible.length > 0);
  $("#suppliersTable").parentElement.classList.toggle("hidden", visible.length === 0);
  listResult("suppliers", visible.length, suppliers.length);
}

const stockTabConfig = {
  packings: { title: "Фасовки", subtitle: "Фасовки закупки и соответствие базовым единицам склада", action: "Добавить фасовку" },
  inventories: { title: "Инвентаризации", subtitle: "Подсчёты, расхождения и подтверждение корректировок", action: "Добавить инвентаризацию" },
  suppliers: { title: "Поставщики", subtitle: "Единый справочник поставщиков и задолженность по поставкам", action: "Добавить поставщика" },
  supplies: { title: "Поставки", subtitle: "Приходные накладные, оплаты и задолженность поставщикам", action: "Добавить поставку" },
  "point-transfers": { title: "Перемещения между точками", subtitle: "Запросы, отгрузки и приёмка продуктов между столовыми", action: "Создать перемещение" },
  writeoff: { title: "Списания", subtitle: "Порча, питание сотрудников и другие ручные списания продуктов", action: "Добавить списание" },
  movement: { title: "Отчёт по движению", subtitle: "Поставки, продажи, производство, списания и корректировки остатков", action: "" }
};

function documentTypeLabel(type) {
  return { supply: "Поставка", transfer: "Перемещение", writeoff: "Списание", production: "Производство", inventory: "Инвентаризация", sale: "Продажа" }[type] || "Документ";
}

function movementDocuments() {
  const documents = stockDocuments.map((document) => ({ ...document }));
  (logisticsState.supplies || []).forEach((supply) => documents.push({
    ...supply,
    type: "supply",
    createdAt: supply.receivedAt || supply.createdAt,
    warehouse: branchById(supply.branchId)?.name || "Заведение",
    description: `${supply.supplier} · ${(supply.items || []).length} позиций`,
    status: "Проведён",
    delta: 1
  }));
  getSales().forEach((sale) => documents.push({
    id: sale.id,
    type: "sale",
    number: `ЧЕК-${String(sale.number).padStart(4, "0")}`,
    createdAt: sale.createdAt,
    status: "Проведён",
    warehouse: sale.branch,
    total: sale.items.reduce((sum, item) => {
      const recipe = recipes.find((entry) => entry.id === item.id);
      return sum + (recipe ? recipeCost(recipe) * item.quantity : 0);
    }, 0),
    description: `${sale.items.length} позиций · продажа с кассы`
  }));
  return documents.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function configureDocumentFilters(tab) {
  const changedTab = activeDocumentFilterTab !== tab;
  activeDocumentFilterTab = tab;
  if (changedTab) {
    $("#documentSearch").value = "";
    $("#documentDateFrom").value = "";
    $("#documentDateTo").value = "";
  }

  const partySelect = $("#documentPartyFilter");
  const statusSelect = $("#documentStatusFilter");
  const previousParty = changedTab ? "all" : partySelect.value;
  const previousStatus = changedTab ? "all" : statusSelect.value;
  let partyLabel = "Склад / контрагент";
  let partyAllLabel = "Все контрагенты";
  let partyOptions = [];
  let statusOptions = [];

  if (tab === "supplies") {
    partyLabel = "Компания / поставщик";
    partyAllLabel = "Все поставщики";
    partyOptions = suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }));
    statusOptions = [["paid", "Оплачена"], ["partial", "Частично оплачена"], ["unpaid", "Не оплачена"]].map(([value, label]) => ({ value, label }));
  } else if (tab === "point-transfers") {
    partyLabel = "Точка";
    partyAllLabel = "Все точки";
    partyOptions = branches.map((branch) => ({ value: branch.id, label: branch.name }));
    statusOptions = [["submitted", "На согласовании"], ["approved", "К отгрузке"], ["shipped", "В пути"], ["received", "Принято"], ["cancelled", "Отменено"]].map(([value, label]) => ({ value, label }));
  } else if (tab === "inventories") {
    partyLabel = "Точка";
    partyAllLabel = "Все точки";
    partyOptions = branches.map((branch) => ({ value: branch.id, label: branch.name }));
    statusOptions = [["counting", "Идёт подсчёт"], ["submitted", "На проверке"], ["returned", "На пересчёте"], ["posted", "Проведена"], ["cancelled", "Отменена"]].map(([value, label]) => ({ value, label }));
  } else if (["requests", "transfer"].includes(tab)) {
    partyLabel = "Столовая";
    partyAllLabel = "Все точки";
    partyOptions = branches.map((branch) => ({ value: branch.id, label: branch.name }));
    statusOptions = (tab === "requests"
      ? [["submitted", "Подана"], ["approved", "К комплектации"], ["shipped", "В пути"], ["received", "Принята"]]
      : [["shipped", "В пути"], ["received", "Принята"]]
    ).map(([value, label]) => ({ value, label }));
  } else if (tab === "movement") {
    partyLabel = "Тип операции";
    partyAllLabel = "Все операции";
    partyOptions = ["supply", "transfer", "writeoff", "production", "inventory", "sale"].map((type) => ({ value: type, label: documentTypeLabel(type) }));
  } else {
    const sources = stockDocuments.filter((document) => document.type === tab).map((document) => document.supplier || document.warehouse).filter(Boolean);
    partyOptions = [...new Set(sources)].map((source) => ({ value: source, label: source }));
  }

  if (!statusOptions.length) {
    const collection = tab === "movement" ? movementDocuments() : tab === "supplies" ? (logisticsState.supplies || []) : stockDocuments.filter((document) => document.type === tab);
    statusOptions = [...new Set(collection.map((document) => document.status).filter(Boolean))].map((status) => ({ value: status, label: status }));
  }

  $("#documentPartyLabel").textContent = partyLabel;
  partySelect.innerHTML = `<option value="all">${partyAllLabel}</option>${partyOptions.map((option) => `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`).join("")}`;
  statusSelect.innerHTML = `<option value="all">Все статусы</option>${statusOptions.map((option) => `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`).join("")}`;
  if ([...partySelect.options].some((option) => option.value === previousParty)) partySelect.value = previousParty;
  if ([...statusSelect.options].some((option) => option.value === previousStatus)) statusSelect.value = previousStatus;
  window.AdminFilters?.sync("documents",tab);
  $("#documentSearch").placeholder = tab === "supplies" ? "Накладная, продукт или поставщик" : tab === "requests" ? "Заявка, точка или продукт" : tab === "point-transfers" ? "Перемещение, точка или продукт" : tab === "inventories" ? "Документ, сотрудник или продукт" : tab === "transfer" ? "Накладная, получатель или товар" : "Документ, товар или описание";
}

function filterWarehouseDocuments(tab, collection) {
  const query = $("#documentSearch").value.trim().toLowerCase();
  const dateFrom = $("#documentDateFrom").value;
  const dateTo = $("#documentDateTo").value;
  const party = $("#documentPartyFilter").value;
  const status = $("#documentStatusFilter").value;
  const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
  const toTime = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

  return collection.filter((entry) => {
    const branch = branchById(entry.branchId);
    const sourceBranch = branchById(entry.sourceBranchId);
    const destinationBranch = branchById(entry.destinationBranchId);
    const itemNames = (entry.items || []).map((item) => stockEntityById(item.itemId)?.name || item.itemId).join(" ");
    const haystack = [entry.number, entry.transferNumber, entry.invoiceNumber, entry.supplier, entry.warehouse, entry.description, entry.reason, entry.comment, entry.reviewComment, entry.responsible, entry.createdBy, entry.shippedBy, branch?.name, branch?.short, sourceBranch?.name, sourceBranch?.short, destinationBranch?.name, destinationBranch?.short, itemNames, requestStatusLabel(entry.status), directOrderStatusLabel(entry.status), pointTransferStatusLabel(entry.status), inventoryStatusLabel(entry.status), documentTypeLabel(entry.type)].filter(Boolean).join(" ").toLowerCase();
    const eventDate = tab === "inventories" ? entry.postedAt || entry.submittedAt || entry.createdAt : tab === "point-transfers" ? entry.receivedAt || entry.shippedAt || entry.createdAt : tab === "transfer" ? entry.shippedAt || entry.createdAt : tab === "supplies" ? entry.receivedAt || entry.createdAt : entry.createdAt;
    const eventTime = new Date(eventDate || 0).getTime();
    let matchesParty = true;
    if (party !== "all") {
      if (tab === "point-transfers") matchesParty = entry.sourceBranchId === party || entry.destinationBranchId === party;
      else if (tab === "inventories") matchesParty = entry.branchId === party;
      else if (["requests", "transfer"].includes(tab)) matchesParty = entry.branchId === party;
      else if (tab === "movement") matchesParty = entry.type === party;
      else if (tab === "supplies") matchesParty = entry.supplierId === party || (!entry.supplierId && entry.supplier === supplierById(party)?.name);
      else matchesParty = (entry.supplier || entry.warehouse) === party;
    }
    return (!query || haystack.includes(query))
      && (fromTime === null || eventTime >= fromTime)
      && (toTime === null || eventTime <= toTime)
      && matchesParty
      && (status === "all" || (tab === "supplies" ? entry.paymentStatus === status : entry.status === status))
      && listMatches("documents",entry,tab);
  });
}

function updateDocumentFilterResult(tab, allItems, visibleItems) {
  listResult("documents", visibleItems.length, allItems.length);
  const hasActiveFilters = Boolean(window.AdminFilters?.active("documents") || $("#documentSearch").value.trim() || $("#documentDateFrom").value || $("#documentDateTo").value || $("#documentPartyFilter").value !== "all" || $("#documentStatusFilter").value !== "all");
  const quantityTab = ["requests", "transfer", "point-transfers"].includes(tab);
  const inventoryTab = tab === "inventories";
  const amount = inventoryTab
    ? money(visibleItems.reduce((sum, inventory) => { const totals = inventoryTotals(inventory); return sum + totals.surplus + totals.shortage; }, 0))
    : quantityTab
    ? `${decimal(visibleItems.reduce((sum, entry) => sum + (tab === "point-transfers" ? pointTransferQuantity(entry, "requested") : requestTotalQuantity(entry, tab === "transfer" ? "shipped" : "requested")), 0), 2)} ед.`
    : money(visibleItems.reduce((sum, document) => sum + Number(document.total || 0), 0));
  $("#documentFilterSummary").innerHTML = `Показано <b>${visibleItems.length}</b> из ${allItems.length} · ${inventoryTab ? "Расхождения" : quantityTab ? "Количество" : "Сумма"}: <strong>${amount}</strong>`;
  $("#resetDocumentFilters").classList.toggle("active", hasActiveFilters);
  const filteredEmpty = allItems.length > 0 && visibleItems.length === 0;
  if (filteredEmpty) {
    $("#documentsEmpty strong").textContent = "По фильтрам ничего не найдено";
    $("#documentsEmpty p").textContent = "Измените период, компанию, статус или очистите поиск.";
    $("#createFirstRequestButton").classList.add("hidden");
  }
  $("#documentsEmpty").classList.toggle("hidden", visibleItems.length > 0);
  $("#documentsTableHead").parentElement.classList.toggle("hidden", visibleItems.length === 0);
}

function renderDocuments(tab = document.querySelector("[data-stock-tab].active")?.dataset.stockTab || "supplies") {
  configureDocumentFilters(tab);
  let config = stockTabConfig[tab] || stockTabConfig.supplies;
  if (tab === "point-transfers" && currentRole === "branch") config = { ...config, title: "Между точками", subtitle: "Запросы, отгрузки и приёмка продуктов между столовыми", action: "Создать перемещение" };
  if (tab === "inventories" && currentRole === "branch") config = { ...config, title: "Инвентаризации", subtitle: "Подсчёт фактических остатков и согласование расхождений", action: inventoryLockForBranch(currentSession.branchId) ? "Продолжить подсчёт" : "Начать инвентаризацию" };
  $("#documentPaneTitle").textContent = config.title;
  $("#stockPageTitle").textContent = config.title;
  $("#documentPaneSubtitle").textContent = config.subtitle;
  $("#documentActionButton").innerHTML = config.action ? `${uiIcon(config.action.includes("инвентаризац") || config.action.includes("подсчёт") ? "checklist" : "plus")}${escapeHtml(config.action)}` : "";
  $("#documentActionButton").dataset.action = tab;
  $("#documentsEmpty strong").textContent = "Документов пока нет";
  $("#documentsEmpty p").textContent = "Создайте первый документ, чтобы движение появилось в учёте.";

  if (tab === "supplies") {
    const branchId = currentSession.branchId || branches[0]?.id;
    const allSupplies = (logisticsState.supplies || []).filter((supply) => currentRole !== "branch" || supply.branchId === branchId);
    const supplies = filterWarehouseDocuments(tab, allSupplies);
    $("#documentActionButton").classList.remove("hidden");
    $("#createFirstRequestButton").classList.add("hidden");
    $("#documentsEmpty strong").textContent = "Поставок пока нет";
    $("#documentsEmpty p").textContent = "Добавьте приходную накладную — продукты сразу поступят на склад заведения.";
    $("#documentsTableHead").innerHTML = "<tr><th>Поставка</th><th>Дата приёмки</th><th>Поставщик</th><th>Склад</th><th>Состав</th><th>Сумма</th><th>Оплата</th><th>Долг</th><th>Действия</th></tr>";
    $("#documentsTableBody").innerHTML = supplies.map((supply) => {
      const branch = branchById(supply.branchId);
      const itemNames = (supply.items || []).slice(0, 2).map((item) => logisticsItem(item.itemId)?.name).filter(Boolean).join(", ");
      const paymentStatus = supply.paymentStatus || (Number(supply.debt || 0) > 0 ? Number(supply.paidTotal || 0) > 0 ? "partial" : "unpaid" : "paid");
      const statusClass = paymentStatus === "paid" ? "good" : paymentStatus === "partial" ? "warn" : "bad";
      const date = new Date(supply.receivedAt || supply.createdAt);
      const menuId = `supply-actions-${encodeURIComponent(String(supply.id))}`;
      const rowActions = `<div class="catalog-row-actions supply-row-actions"><button type="button" class="poster-action" data-view-supply="${escapeHtml(supply.id)}">Детали</button>${currentRole === "owner" ? `<button type="button" class="poster-action" data-edit-supply="${escapeHtml(supply.id)}">Ред.</button><button class="catalog-more" data-catalog-more popovertarget="${escapeHtml(menuId)}" type="button" aria-label="Действия: ${escapeHtml(supply.number)}">•••</button><div class="catalog-row-menu" id="${escapeHtml(menuId)}" popover><button type="button" class="catalog-delete-link" data-catalog-delete-kind="supply" data-catalog-delete-id="${escapeHtml(supply.id)}" data-catalog-delete-name="${escapeHtml(supply.number)}">${uiIcon("trash")}Удалить поставку</button></div>` : ""}</div>`;
      return `<tr><td><button type="button" class="document-number" data-view-supply="${escapeHtml(supply.id)}">${escapeHtml(supply.number)}</button><small>${supply.invoiceNumber ? `Накладная ${escapeHtml(supply.invoiceNumber)}` : "Без номера накладной"}</small></td><td>${date.toLocaleDateString("ru-RU")}<small>${date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</small></td><td><strong>${escapeHtml(supply.supplier)}</strong><small>${escapeHtml(supply.receivedBy || supply.createdBy || "—")}</small></td><td>${escapeHtml(branch?.name || "Заведение")}</td><td>${escapeHtml(itemNames || "—")}${(supply.items || []).length > 2 ? `<small>и ещё ${supply.items.length - 2}</small>` : ""}</td><td><strong>${money(supply.total || 0)}</strong></td><td><button type="button" class="status-badge ${statusClass} supply-detail-link" data-view-supply="${escapeHtml(supply.id)}" aria-label="Открыть оплату поставки ${escapeHtml(supply.number)}">${supplyPaymentStatusLabel(paymentStatus)}</button><small>${money(supply.paidTotal || 0)}</small></td><td><button type="button" class="supply-detail-link ${Number(supply.debt || 0) > 0 ? "deficit-value" : "available-value"}" data-view-supply="${escapeHtml(supply.id)}" aria-label="Долг по поставке ${escapeHtml(supply.number)}">${money(supply.debt || 0)}</button></td><td>${rowActions}</td></tr>`;
    }).join("");
    updateDocumentFilterResult(tab, allSupplies, supplies);
    return;
  }

  if (tab === "inventories") {
    const branchId = currentSession.branchId || branches[0]?.id;
    const allInventories = logisticsState.inventories.filter((inventory) => currentRole !== "branch" || inventory.branchId === branchId);
    const inventories = filterWarehouseDocuments(tab, allInventories);
    $("#documentActionButton").classList.toggle("hidden", !["branch","owner"].includes(currentRole));
    $("#createFirstRequestButton").classList.add("hidden");
    $("#documentsEmpty strong").textContent = "Инвентаризаций пока нет";
    $("#documentsEmpty p").textContent = currentRole === "branch" ? "Начните подсчёт, чтобы сверить учётный и фактический остаток точки." : "После отправки точкой документ появится здесь на проверке.";
    $("#documentsTableHead").innerHTML = "<tr><th>Документ</th><th>Дата</th><th>Точка</th><th>Проверка</th><th>Подсчёт</th><th>Расхождение</th><th>Статус</th><th></th></tr>";
    $("#documentsTableBody").innerHTML = inventories.map((inventory) => {
      const branch = branchById(inventory.branchId);
      const totals = inventoryTotals(inventory);
      const differenceAmount = totals.surplus + totals.shortage;
      const net = totals.net;
      let action = `<button class="operation-action secondary-action" data-open-inventory-document="${inventory.id}" type="button">Подробнее</button>`;
      if (["branch","owner"].includes(currentRole) && ["counting", "returned"].includes(inventory.status)) action = `<button class="operation-action primary primary-action" data-open-inventory-document="${inventory.id}" type="button">Продолжить</button>`;
      else if ((currentRole === "owner" || testMode) && inventory.status === "submitted") action = `<button class="operation-action primary primary-action" data-open-inventory-document="${inventory.id}" type="button">Проверить</button>`;
      const statusDetails = inventory.postedBy ? `Провёл: ${escapeHtml(inventory.postedBy)}` : inventory.returnedBy && inventory.status === "returned" ? `Вернул: ${escapeHtml(inventory.returnedBy)}` : inventory.submittedBy ? `Отправил: ${escapeHtml(inventory.submittedBy)}` : `Создал: ${escapeHtml(inventory.createdBy)}`;
      return `<tr><td><span class="document-number">${escapeHtml(inventory.number)}</span><small>${escapeHtml(inventory.responsible)}</small></td><td>${new Date(inventory.createdAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</td><td><strong>${escapeHtml(branch?.name || "Точка")}</strong></td><td><strong>${escapeHtml(inventoryScopeLabel(inventory))}</strong><small>${inventory.items.length} ${pluralRu(inventory.items.length, "позиция", "позиции", "позиций")}</small></td><td><strong>${totals.counted} из ${inventory.items.length}</strong><small>${totals.counted === inventory.items.length ? "все позиции" : "подсчёт не завершён"}</small></td><td><strong class="${differenceAmount ? "deficit-value" : "available-value"}">${money(differenceAmount)}</strong><small>${net > 0 ? "+" : net < 0 ? "−" : ""}${money(Math.abs(net))} итог</small></td><td><span class="operation-status ${inventory.status}">${inventoryStatusLabel(inventory.status)}</span><small>${statusDetails}</small></td><td>${action}</td></tr>`;
    }).join("");
    updateDocumentFilterResult(tab, allInventories, inventories);
    return;
  }

  if (tab === "point-transfers") {
    const branchId = currentSession.branchId || branches[0]?.id;
    const allTransfers = logisticsState.pointTransfers.filter((transfer) => currentRole !== "branch" || transfer.sourceBranchId === branchId || transfer.destinationBranchId === branchId);
    const transfers = filterWarehouseDocuments(tab, allTransfers);
    $("#documentActionButton").classList.toggle("hidden", currentRole !== "branch");
    $("#createFirstRequestButton").classList.add("hidden");
    $("#documentsEmpty strong").textContent = "Перемещений пока нет";
    $("#documentsEmpty p").textContent = branches.length < 2 ? "Для перемещения продуктов нужна как минимум вторая точка." : currentRole === "branch" ? "Создайте запрос, если нужный продукт есть на другой точке." : "После запроса точки перемещение появится здесь.";
    $("#documentsTableHead").innerHTML = "<tr><th>Перемещение</th><th>Нужно к дате</th><th>Маршрут</th><th>Состав</th><th>Количество</th><th>Учётная стоимость</th><th>Статус</th><th></th></tr>";
    $("#documentsTableBody").innerHTML = transfers.map((transfer) => {
      const source = branchById(transfer.sourceBranchId);
      const destination = branchById(transfer.destinationBranchId);
      const itemNames = transfer.items.slice(0, 2).map((item) => logisticsItem(item.itemId)?.name).filter(Boolean).join(", ");
      let action = "";
      if (transfer.status === "submitted" && currentRole === "owner") action = `<button class="operation-action secondary-action" data-approve-point-transfer="${transfer.id}" type="button">Согласовать</button>`;
      else if (transfer.status === "approved" && currentRole === "branch" && branchId === transfer.sourceBranchId) action = `<button class="operation-action primary primary-action" data-dispatch-point-transfer="${transfer.id}" type="button">Отгрузить</button>`;
      else if (transfer.status === "shipped" && currentRole === "branch" && branchId === transfer.destinationBranchId) action = `<button class="operation-action receive primary-action" data-receive-point-transfer="${transfer.id}" type="button">Принять</button>`;
      else if (transfer.status === "received") action = '<span class="operation-status received">Завершено</span>';
      const requested = pointTransferQuantity(transfer, "requested");
      const approved = pointTransferQuantity(transfer, "approved");
      const shipped = pointTransferQuantity(transfer, "shipped");
      const quantity = transfer.status === "submitted" ? requested : transfer.status === "approved" ? approved : shipped;
      const quantityDetails = transfer.status === "approved" && approved + .0001 < requested ? `из ${decimal(requested, 3)} запрошено` : transfer.status === "received" && Number(transfer.variance || 0) ? `расхождение ${Number(transfer.variance) > 0 ? "+" : ""}${decimal(transfer.variance, 3)}` : "";
      const statusDetails = transfer.shippedBy ? `Отгрузил: ${escapeHtml(transfer.shippedBy)}` : transfer.approvedBy ? `Согласовал: ${escapeHtml(transfer.approvedBy)}` : `Запросил: ${escapeHtml(transfer.createdBy)}`;
      return `<tr><td><span class="document-number">${escapeHtml(transfer.number)}</span><small>${new Date(transfer.createdAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</small></td><td><strong>${new Date(transfer.neededAt).toLocaleDateString("ru-RU")}</strong></td><td><strong>${escapeHtml(source?.short || "Точка")}</strong><small>→ ${escapeHtml(destination?.short || "Точка")}</small></td><td>${escapeHtml(itemNames)}${transfer.items.length > 2 ? `<small>и ещё ${transfer.items.length - 2}</small>` : ""}</td><td><strong>${decimal(quantity, 3)} ед.</strong>${quantityDetails ? `<small>${escapeHtml(quantityDetails)}</small>` : ""}</td><td><strong>${transfer.totalCost != null ? money(transfer.totalCost) : "—"}</strong></td><td><span class="operation-status ${transfer.status}">${pointTransferStatusLabel(transfer.status)}</span><small>${statusDetails}</small></td><td>${action}</td></tr>`;
    }).join("");
    updateDocumentFilterResult(tab, allTransfers, transfers);
    return;
  }

  if (tab === "direct-orders") {
    const branchId = currentSession.branchId || branches[0]?.id;
    const allOrders = logisticsState.directOrders.filter((order) => currentRole !== "branch" || order.branchId === branchId);
    const orders = filterWarehouseDocuments(tab, allOrders);
    $("#documentActionButton").classList.toggle("hidden", currentRole !== "branch");
    $("#createFirstRequestButton").classList.add("hidden");
    $("#documentsEmpty strong").textContent = "Заказов поставщикам пока нет";
    $("#documentsEmpty p").textContent = currentRole === "branch" ? "Создайте заказ разрешённому поставщику и отправьте его на согласование." : "После отправки точкой заказ появится здесь.";
    $("#documentsTableHead").innerHTML = "<tr><th>Заказ</th><th>Нужен к дате</th><th>Поставщик</th><th>Столовая</th><th>Состав</th><th>Сумма</th><th>Статус</th><th></th></tr>";
    $("#documentsTableBody").innerHTML = orders.map((order) => {
      const branch = branchById(order.branchId);
      const itemNames = order.items.slice(0, 2).map((item) => logisticsItem(item.itemId)?.name).filter(Boolean).join(", ");
      const actions = [];
      if (order.status !== "submitted") actions.push(`<button class="operation-action secondary-action" data-print-direct-order="${order.id}" type="button">PDF</button>`);
      if (order.status === "submitted" && currentRole === "owner") actions.push(`<button class="operation-action secondary-action" data-approve-direct-order="${order.id}" type="button">Согласовать</button>`);
      else if (order.status === "approved" && currentRole === "branch") actions.push(`<button class="operation-action primary primary-action" data-open-direct-send="${order.id}" type="button">Отправить поставщику</button>`);
      const action = actions.length ? `<div class="operation-actions">${actions.join("")}</div>` : "";
      const statusDetails = order.sentVia ? `Отправил: ${escapeHtml(order.orderedBy || "—")} · ${directOrderSendMethodLabel(order.sentVia)}` : order.approvedBy ? `Согласовал: ${escapeHtml(order.approvedBy)}` : "";
      return `<tr><td><span class="document-number">${escapeHtml(order.number)}</span><small>${new Date(order.createdAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · ${escapeHtml(order.createdBy)}</small></td><td><strong>${new Date(order.neededAt).toLocaleDateString("ru-RU")}</strong></td><td><strong>${escapeHtml(order.supplier)}</strong><small>доставка на точку</small></td><td>${escapeHtml(branch?.name || "Точка")}</td><td>${escapeHtml(itemNames)}${order.items.length > 2 ? `<small>и ещё ${order.items.length - 2}</small>` : ""}</td><td><strong>${money(order.total || 0)}</strong></td><td><span class="operation-status ${order.status === "ordered" ? "shipped" : order.status}">${directOrderStatusLabel(order.status)}</span>${statusDetails ? `<small>${statusDetails}</small>` : ""}</td><td>${action}</td></tr>`;
    }).join("");
    updateDocumentFilterResult(tab, allOrders, orders);
    return;
  }

  if (tab === "direct-receipts") {
    const branchId = currentSession.branchId || branches[0]?.id;
    const allReceipts = logisticsState.directOrders.filter((order) => ["ordered", "received"].includes(order.status) && (currentRole !== "branch" || order.branchId === branchId));
    const receipts = filterWarehouseDocuments(tab, allReceipts);
    $("#documentActionButton").classList.add("hidden");
    $("#createFirstRequestButton").classList.add("hidden");
    $("#documentsEmpty strong").textContent = "Поставок пока нет";
    $("#documentsEmpty p").textContent = currentRole === "branch" ? "Сначала отправьте согласованный заказ поставщику." : "Здесь появятся ожидаемые и принятые точками поставки.";
    $("#documentsTableHead").innerHTML = "<tr><th>Заказ / накладная</th><th>Дата</th><th>Поставщик</th><th>Получатель</th><th>Позиций</th><th>Сумма</th><th>Результат</th><th></th></tr>";
    $("#documentsTableBody").innerHTML = receipts.map((order) => {
      const branch = branchById(order.branchId);
      const isReceived = order.status === "received";
      const action = !isReceived && currentRole === "branch" ? `<button class="operation-action receive primary-action" data-receive-direct-order="${order.id}" type="button">Принять поставку</button>` : isReceived ? '<span class="operation-status received">Принято</span>' : '<span class="operation-status shipped">Ожидается</span>';
      return `<tr><td><span class="document-number">${escapeHtml(order.number)}</span><small>${order.invoiceNumber ? `Накладная ${escapeHtml(order.invoiceNumber)}` : "Накладная не указана"}</small></td><td>${new Date(isReceived ? order.receivedAt : order.orderedAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</td><td><strong>${escapeHtml(order.supplier)}</strong><small>на точку</small></td><td>${escapeHtml(branch?.name || "Точка")}</td><td><strong>${order.items.length}</strong></td><td><strong>${money(order.total || 0)}</strong></td><td><span class="${isReceived && Number(order.variance) ? "deficit-value" : "available-value"}">${isReceived ? Number(order.variance) ? `${Number(order.variance) > 0 ? "+" : ""}${decimal(order.variance, 3)} ед.` : "без расхождений" : "ожидает приёмки"}</span>${order.receivedBy ? `<small>Принял: ${escapeHtml(order.receivedBy)}</small>` : ""}</td><td>${action}</td></tr>`;
    }).join("");
    updateDocumentFilterResult(tab, allReceipts, receipts);
    return;
  }

  if (tab === "requests") {
    const allRequests = logisticsState.requests;
    const requests = filterWarehouseDocuments(tab, allRequests);
    const canCreateRequest = hasRole("owner", "branch");
    $("#documentActionButton").classList.toggle("hidden", !canCreateRequest || allRequests.length === 0);
    $("#createFirstRequestButton").classList.toggle("hidden", !canCreateRequest || allRequests.length > 0);
    $("#documentsTableHead").innerHTML = "<tr><th>Заявка</th><th>Дата поставки</th><th>Столовая</th><th>Состав</th><th>Запрошено</th><th>Статус</th><th></th></tr>";
    $("#documentsTableBody").innerHTML = requests.map((request) => {
      const branch = branchById(request.branchId);
      const items = request.items.slice(0, 2).map((item) => logisticsItem(item.itemId)?.name).filter(Boolean).join(", ");
      let action = "";
      if (request.status === "submitted" && hasRole("owner", "warehouse")) action = `<button class="operation-action secondary-action" data-approve-request="${request.id}" type="button">Согласовать</button>`;
      else if (request.status === "approved" && hasRole("owner", "warehouse")) action = `<button class="operation-action primary primary-action" data-dispatch-request="${request.id}" type="button">Отгрузить</button>`;
      else if (request.status === "shipped" && hasRole("owner", "branch")) action = `<button class="operation-action receive primary-action" data-receive-request="${request.id}" type="button">Принять</button>`;
      return `<tr><td><span class="document-number">${request.number}</span><small>${new Date(request.createdAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · ${escapeHtml(request.createdBy || "Столовая №1")}</small></td><td><strong>${new Date(request.neededAt).toLocaleDateString("ru-RU")}</strong></td><td><strong>${escapeHtml(branch?.name || "Точка")}</strong><small>${escapeHtml(branch?.route || "")}</small></td><td>${escapeHtml(items)}${request.items.length > 2 ? `<small>и ещё ${request.items.length - 2}</small>` : ""}</td><td><strong>${decimal(requestTotalQuantity(request), 2)} ед.</strong></td><td><span class="operation-status ${request.status}">${requestStatusLabel(request.status)}</span>${request.approvedBy ? `<small>Согласовал: ${escapeHtml(request.approvedBy)}</small>` : ""}</td><td>${action}</td></tr>`;
    }).join("");
    updateDocumentFilterResult(tab, allRequests, requests);
    return;
  }

  $("#documentActionButton").classList.toggle("hidden", !config.action || (currentRole === "branch" && tab === "transfer"));
  $("#createFirstRequestButton").classList.add("hidden");

  if (tab === "transfer") {
    const allTransfers = logisticsState.requests.filter((request) => ["shipped", "received"].includes(request.status));
    const transfers = filterWarehouseDocuments(tab, allTransfers);
    $("#documentsTableHead").innerHTML = "<tr><th>Накладная</th><th>Отгружено</th><th>Получатель</th><th>Позиций</th><th>Количество</th><th>Результат приёмки</th><th></th></tr>";
    $("#documentsTableBody").innerHTML = transfers.map((request) => {
      const branch = branchById(request.branchId);
      const variance = Number(request.variance || 0);
      const action = request.status === "shipped" && hasRole("owner", "branch") ? `<button class="operation-action receive primary-action" data-receive-request="${request.id}" type="button">Принять</button>` : request.status === "received" ? `<span class="operation-status received">Принято</span>` : `<span class="operation-status shipped">В пути</span>`;
      return `<tr><td><span class="document-number">${request.transferNumber || request.number}</span><small>Отгрузил: ${escapeHtml(request.shippedBy || "Архивный маршрут")}</small></td><td>${request.shippedAt ? new Date(request.shippedAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"}</td><td><strong>${escapeHtml(branch?.name || "Точка")}</strong></td><td>${request.items.length}</td><td><strong>${decimal(requestTotalQuantity(request, "shipped"), 2)} ед.</strong></td><td><span class="${request.status === "received" && variance ? "deficit-value" : "available-value"}">${request.status === "received" ? variance ? `${variance > 0 ? "+" : ""}${decimal(variance, 3)} ед.` : "без расхождений" : "ожидает приёмки"}</span>${request.receivedBy ? `<small>Принял: ${escapeHtml(request.receivedBy)}</small>` : ""}</td><td>${action}</td></tr>`;
    }).join("");
    updateDocumentFilterResult(tab, allTransfers, transfers);
    return;
  }

  const allDocuments = tab === "movement" ? movementDocuments() : stockDocuments.filter((document) => document.type === tab);
  const documents = filterWarehouseDocuments(tab, allDocuments);
  $("#documentsTableHead").innerHTML = `<tr><th>Документ</th><th>Дата и время</th><th>${tab === "production" ? "Блюдо" : tab === "inventory" ? "Результат" : "Склад / поставщик"}</th><th>${tab === "movement" ? "Тип движения" : "Содержание"}</th><th>Сумма</th><th>Статус</th></tr>`;
  $("#documentsTableBody").innerHTML = documents.map((document) => {
    const date = new Date(document.createdAt);
    const content = document.description || document.reason || document.recipeName || `${document.items?.length || 0} позиций`;
    const source = document.supplier || document.warehouse || "Точка";
    const movementClass = ["supply", "inventory"].includes(document.type) && document.delta >= 0 ? "movement-in" : ["writeoff", "production", "sale"].includes(document.type) ? "movement-out" : "";
    return `<tr><td><span class="document-number">${escapeHtml(document.number)}</span><small>${documentTypeLabel(document.type)}</small></td><td>${date.toLocaleDateString("ru-RU")}<small>${date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</small></td><td>${escapeHtml(source)}</td><td>${escapeHtml(content)}</td><td><strong class="${movementClass}">${["writeoff", "production", "sale"].includes(document.type) ? "−" : ""}${money(document.total || 0)}</strong></td><td><span class="status-badge good">${escapeHtml(document.status)}</span></td></tr>`;
  }).join("");
  updateDocumentFilterResult(tab, allDocuments, documents);
}

function switchStockTab(tab) {
  if (["direct-orders", "direct-receipts", "supply"].includes(tab)) tab = "supplies";
  if (!canAccessStockTab(tab)) tab = "overview";
  document.querySelectorAll("[data-stock-tab]").forEach((button) => button.classList.toggle("active", button.dataset.stockTab === tab));
  document.querySelectorAll("[data-owner-stock-tab]").forEach((button) => button.classList.toggle("active", button.dataset.ownerStockTab === tab));
  const isStockOverview = tab === "overview" || tab === "point-stock";
  const isSuppliers = tab === "suppliers";
  const isPackings = tab === "packings";
  $("#stock-pane-overview").classList.toggle("active", isStockOverview);
  $("#stock-pane-documents").classList.toggle("active", !isStockOverview && !isSuppliers && !isPackings);
  $("#stock-pane-suppliers").classList.toggle("active", isSuppliers);
  $("#stock-pane-packings").classList.toggle("active", isPackings);
  const overviewTitle = currentRole === "branch" ? "Остатки точки" : "Остатки сети";
  $("#stockPageTitle").textContent = tab === "overview" ? overviewTitle : (stockTabConfig[tab]?.title || "Снабжение");
  if ($("#view-inventory").classList.contains("active")) $("#breadcrumbTitle").textContent = `Склад / ${tab === "overview" ? "Остатки" : stockTabConfig[tab]?.title || "Документы"}`;
  $("#stockAccessNote").classList.add("hidden");
  $("#inventoryHeadingActions").classList.add("hidden");
  document.querySelectorAll("[data-role-route]").forEach((button) => button.classList.toggle("active", button.dataset.roleRoute === `inventory/${tab}`));
  if ($("#view-inventory").classList.contains("active")) history.replaceState(null, "", tab === "overview" ? "#inventory" : `#inventory/${tab}`);
  if (tab === "overview") renderStock("branch");
  else if (tab === "suppliers") renderSuppliers();
  else if (tab === "packings") renderPackings();
  else renderDocuments(tab);
}

function initializeReportFilters() {
  if (reportFiltersInitialized) return;
  reportFiltersInitialized = true;
  $("#reportBranchFilter").innerHTML = `<option value="all">Вся сеть</option>${branches.map((branch) => `<option value="${escapeHtml(branch.id)}">${escapeHtml(branch.name)}</option>`).join("")}`;
  setReportPeriod("30");
}

function setReportPeriod(preset) {
  if (preset === "custom") {
    $("#reportDateFrom").disabled = false;
    $("#reportDateTo").disabled = false;
    return;
  }
  const sales = getSales();
  const today = new Date();
  let from = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let to = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (preset === "7" || preset === "30") from.setDate(from.getDate() - Number(preset) + 1);
  else if (preset === "month") from = new Date(today.getFullYear(), today.getMonth(), 1);
  else if (preset === "all") {
    const dates = sales.map((sale) => new Date(sale.createdAt)).filter((date) => !Number.isNaN(date.getTime())).sort((left, right) => left - right);
    from = dates[0] ? new Date(dates[0].getFullYear(), dates[0].getMonth(), dates[0].getDate()) : from;
  }
  $("#reportDateFrom").value = analyticsDateValue(from);
  $("#reportDateTo").value = analyticsDateValue(to);
  $("#reportDateFrom").disabled = preset !== "custom";
  $("#reportDateTo").disabled = preset !== "custom";
  if (["7", "today"].includes(preset)) $("#reportGroupBy").value = "day";
  else if (preset === "all") $("#reportGroupBy").value = "month";
  else $("#reportGroupBy").value = "day";
}

function reportContext() {
  initializeReportFilters();
  const from = analyticsInputDate($("#reportDateFrom").value) || new Date(0);
  const to = analyticsInputDate($("#reportDateTo").value, true) || new Date();
  const branchId = $("#reportBranchFilter").value || "all";
  const allSales = filterSalesByRange(getSales(), from, to, branchId);
  const sales = salesPeriodEvents(getSales(), from, to, branchId);
  const duration = Math.max(1, to.getTime() - from.getTime() + 1);
  const previousTo = new Date(from.getTime() - 1);
  const previousFrom = new Date(previousTo.getTime() - duration + 1);
  const previousSales = salesPeriodEvents(getSales(), previousFrom, previousTo, branchId);
  return { from, to, branchId, sales, allSales, previousSales };
}

function formatReportPeriod(from, to) {
  const options = { day: "numeric", month: "short", year: from.getFullYear() === to.getFullYear() ? undefined : "numeric" };
  return `${from.toLocaleDateString("ru-RU", options)} — ${to.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" })}`;
}

function paymentMethodLabel(method) {
  return { cash: "Наличные", card: "Банковская карта", qr: "QR-оплата", mixed: "Смешанная оплата", external: "Внешняя касса" }[method] || "Другой способ";
}

function renderPaymentBreakdown(sales) {
  const labels = { cash: paymentMethodLabel("cash"), card: paymentMethodLabel("card"), qr: paymentMethodLabel("qr"), external: paymentMethodLabel("external") };
  const totals = Object.entries(labels).map(([method, label]) => ({ method, label, value: sales.reduce((sum, sale) => sum + salePaymentAmount(sale,method), 0) }));
  const total = totals.reduce((sum, row) => sum + Math.abs(row.value), 0);
  $("#reportPayments").innerHTML = totals.map((row) => {
    const share = total ? Math.abs(row.value) / total * 100 : 0;
    return `<div class="payment-breakdown-row"><div><span>${row.label}</span><strong>${money(row.value)}</strong></div><div class="payment-progress"><i style="width:${share}%"></i></div><small>${decimal(share)}%</small></div>`;
  }).join("");
}

function renderAnalyticsSales() {
  const context = reportContext();
  const metrics = salesMetrics(context.sales);
  const previous = salesMetrics(context.previousSales);
  $("#reportRevenue").textContent = money(metrics.revenue);
  $("#reportProfit").textContent = money(metrics.profit);
  $("#reportAverage").textContent = money(metrics.average);
  $("#reportReceiptCount").textContent = metrics.receipts;
  $("#reportItemsSold").textContent = metrics.quantities.map((row) => `${decimal(row.quantity, 3)} ${row.unit}`).join(" · ") || "0";
  const delta = percentageDelta(metrics.revenue, previous.revenue);
  $("#reportRevenueDelta").textContent = `${delta > 0 ? "+" : ""}${decimal(delta)}% к прошлому периоду`;
  $("#reportRevenueDelta").className = delta > 0 ? "positive" : delta < 0 ? "negative" : "";
  $("#reportMargin").textContent = `маржа ${decimal(metrics.revenue ? metrics.profit / metrics.revenue * 100 : 0)}%`;
  $("#reportFoodCost").textContent = `фудкост ${decimal(metrics.revenue ? metrics.cost / metrics.revenue * 100 : 0)}%`;
  const oneDay = context.from.toDateString() === context.to.toDateString();
  const today = analyticsDateValue(context.to) === analyticsDateValue(new Date());
  $("#reportSummaryDate").textContent = oneDay
    ? `${today ? "Сегодня, " : ""}${context.to.toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}`
    : formatReportPeriod(context.from, context.to);
  $("#reportChartCaption").textContent = `${formatReportPeriod(context.from, context.to)} · ${context.branchId === "all" ? "вся сеть" : branchById(context.branchId)?.name || "точка"}`;
  const buckets = analyticsBuckets(context.sales, context.from, context.to, $("#reportGroupBy").value);
  const hasData = renderSalesLine($("#reportChartAxis"), $("#reportSalesChart"), buckets);
  $("#reportChartEmpty").classList.toggle("hidden", hasData);
  $("#reportSalesChart").classList.toggle("hidden", !hasData);
  $("#reportChartAxis").classList.toggle("hidden", !hasData);
  renderPaymentBreakdown(context.sales);
  const items = itemAnalyticsRows(context.sales).slice(0, 5);
  $("#reportTopItems").innerHTML = items.length ? items.map((row, index) => `<div><span class="rank">${index + 1}</span><p><strong>${escapeHtml(row.item.name)}</strong><small>${row.item.itemType === "recipe" ? "Блюдо" : "Товар"} · ${decimal(row.quantity, 3)} ${escapeHtml(row.unit)} продано</small></p><b>${money(row.revenue)}</b></div>`).join("") : '<div class="analytics-list-empty">Нет продаж за выбранный период</div>';
}

function assignAbcGroups(rows, key) {
  const sorted = [...rows].sort((left, right) => Math.max(0, right[key]) - Math.max(0, left[key]));
  const total = sorted.reduce((sum, row) => sum + Math.max(0, row[key]), 0);
  let cumulative = 0;
  const groups = new Map();
  sorted.forEach((row) => {
    const value = Math.max(0, row[key]);
    const group = !total || !value ? "C" : cumulative / total < .8 ? "A" : cumulative / total < .95 ? "B" : "C";
    groups.set(row.item.catalogKey, group);
    cumulative += value;
  });
  return groups;
}

function abcRecommendation(row, code) {
  if (!row.quantity) return "Нет продаж — проверить наличие в меню";
  if (code === "AAA") return "Лидер — держать в наличии";
  if (code[0] === "A" && code[2] === "C") return "Высокий спрос — проверить себестоимость";
  if (code[0] === "C" && code[2] === "A") return "Прибыльная ниша — продвигать";
  if (code[1] === "C" && code[2] === "C") return "Пересмотреть цену, состав или ассортимент";
  if (code.includes("C")) return "Проверить показатели позиции";
  return "Стабильная позиция — контролировать";
}

function abcStrategicGroup(row, salesClass) {
  if (!row.quantity || row.revenue <= 0) return "red";
  const highMargin = row.profit > 0 && row.cost / row.revenue <= .4;
  const highSales = salesClass === "A" || salesClass === "B";
  if (highSales && highMargin) return "green";
  if (highSales) return "yellow";
  if (highMargin) return "blue";
  return "red";
}

function abcGroupDetails(group) {
  return {
    green: ["Зелёная", "Высокие продажи и маржа"],
    yellow: ["Жёлтая", "Высокие продажи, низкая маржа"],
    blue: ["Синяя", "Низкие продажи, высокая маржа"],
    red: ["Красная", "Низкие продажи или маржа требует проверки"]
  }[group];
}

function renderABCBranchComparison(context) {
  const selectedType = ["recipe", "product"].includes($("#abcTypeFilter").value) ? $("#abcTypeFilter").value : "all";
  const branchRows = branches.filter(branch => branch.status !== "inactive").map(branch => ({
    branch,
    rows: itemAnalyticsRows(salesPeriodEvents(getSales(), context.from, context.to, branch.id), true)
  }));
  const items = new Map();
  branchRows.forEach(({ rows, branch }) => rows.forEach(row => {
    if (selectedType !== "all" && row.item.itemType !== selectedType) return;
    if ($("#abcCategoryFilter").value !== "all" && row.item.category !== $("#abcCategoryFilter").value) return;
    if (!listMatches("abc", row)) return;
    const name = String(row.item.name || "");
    const search = $("#abcSearch").value.trim().toLowerCase();
    if (search && ![name, row.item.category].some(value => String(value || "").toLowerCase().includes(search))) return;
    if (!items.has(row.item.catalogKey)) items.set(row.item.catalogKey, { item: row.item, unit: row.unit, byBranch: new Map() });
    const item = items.get(row.item.catalogKey);
    const current = item.byBranch.get(branch.id) || { quantity: 0, revenue: 0, cost: 0 };
    current.quantity += row.quantity;
    current.revenue += row.revenue;
    current.cost += row.cost;
    item.byBranch.set(branch.id, current);
  }));
  const visible = [...items.values()].sort((left, right) => left.item.name.localeCompare(right.item.name, "ru"));
  const totals = new Map(branchRows.map(({ branch }) => [branch.id, { quantity: 0, revenue: 0, cost: 0 }]));
  visible.forEach(({ byBranch }) => byBranch.forEach((amount, branchId) => {
    const total = totals.get(branchId);
    if (!total) return;
    total.quantity += amount.quantity;
    total.revenue += amount.revenue;
    total.cost += amount.cost;
  }));
  $("#abcBranchesHead").innerHTML = `<tr><th rowspan="2">Наименование</th>${branchRows.map(({ branch }) => `<th colspan="3">${escapeHtml(branch.name)}</th>`).join("")}</tr><tr>${branchRows.map(() => "<th>Кол-во</th><th>Выручка</th><th>Выручка СС</th>").join("")}</tr>`;
  const totalsRow = `<tr class="abc-total-row"><th>Общая</th>${branchRows.map(({ branch }) => {
    const amount = totals.get(branch.id);
    return `<th>${decimal(amount.quantity, 3)}</th><th>${money(amount.revenue)}</th><th>${money(amount.cost)}</th>`;
  }).join("")}</tr>`;
  $("#abcBranchesTable").innerHTML = visible.length ? totalsRow + visible.map(({ item, unit, byBranch }) => `<tr><td><strong>${escapeHtml(item.name)}</strong><small>${item.itemType === "recipe" ? "Блюдо" : "Товар"} · ${escapeHtml(unit)}</small></td>${branchRows.map(({ branch }) => {
    const amount = byBranch.get(branch.id) || { quantity: 0, revenue: 0, cost: 0 };
    return `<td>${decimal(amount.quantity, 3)} ${escapeHtml(unit)}</td><td>${money(amount.revenue)}</td><td>${money(amount.cost)}</td>`;
  }).join("")}</tr>`).join("") : `<tr class="table-empty"><td colspan="${1 + branchRows.length * 3}">По выбранным условиям позиции не найдены</td></tr>`;
  $("#abcResultCount").textContent = `${visible.length} ${pluralRu(visible.length, "позиция", "позиции", "позиций")} · по филиалам`;
}

function filteredAbcRows(rows = itemAnalyticsRows(reportContext().sales, true)) {
  const search = $("#abcSearch").value.trim().toLowerCase();
  const type = $("#abcTypeFilter").value;
  const category = $("#abcCategoryFilter").value;
  return rows.filter(row=>(type==='all'||row.item.itemType===type) && (category==='all'||row.item.category===category) && listMatches('abc',row) && (!search||[row.item.name,row.item.category].some(value=>String(value||'').toLowerCase().includes(search))));
}

function abcIngredientUsageRows(sales, visibleRows) {
  const recipeIds = new Set(visibleRows.filter(row => row.item.itemType === "recipe").map(row => String(row.item.id)));
  const totals = new Map();
  const add = (identity, name, unit, quantity) => {
    const amount = Number(quantity || 0);
    if (!identity || !Number.isFinite(amount) || Math.abs(amount) < 1e-9) return;
    const ingredient = ingredients.find(item => String(item.id) === String(identity));
    const key = String(identity);
    const current = totals.get(key) || { name: name || ingredient?.name || "Ингредиент", category: ingredient?.category || "Без категории", unit: unit || ingredient?.unit || "ед.", quantity: 0 };
    current.quantity += amount;
    totals.set(key, current);
  };
  sales.filter(sale => !sale._reportRefund).forEach(sale => (sale.items || []).forEach(item => {
    const recipe = recipes.find(row => String(row.id) === String(item.id));
    if (!recipe || !recipeIds.has(String(item.id))) return;
    let hasRecipeSnapshot = false;
    (item.ingredientAllocations || []).forEach(row => {
      add(row.itemId || row.ingredientId, row.name, row.unit, row.quantity);
      hasRecipeSnapshot = true;
    });
    (item.batchAllocations || []).forEach(allocation => (allocation.productionIngredients || []).forEach(row => {
      add(row.itemId || row.ingredientId, row.name, row.unit, row.quantity);
      hasRecipeSnapshot = true;
    }));
    (item.modifierAllocations || []).filter(row => row.sourceType === "ingredient").forEach(row => {
      add(row.itemId || row.ingredientId, row.name, row.unit, row.quantity);
    });
    if (!hasRecipeSnapshot) {
      try {
        stockRecipeComponents(recipe).forEach(component => {
          const ingredient = ingredients.find(row => String(row.id) === String(component.ingredientId));
          add(component.ingredientId, ingredient?.name, ingredient?.unit, Number(component.gross || 0) / 1000 * Number(item.quantity || 0));
        });
      } catch (error) {
        console.warn("ABC ingredient usage fallback skipped", recipe.name, error);
      }
    }
  }));
  return [...totals.values()].map(row=>({...row,quantity:catalogDisplayQuantity(row.quantity,row.unit),unit:catalogDisplayUnit(row.unit)})).sort((left, right) => left.name.localeCompare(right.name, "ru"));
}

function renderABC() {
  window.AdminFilters?.sync("abc");
  if (!document.querySelector("#abcTable")) return;
  const context = reportContext();
  const search = $("#abcSearch").value.trim().toLowerCase();
  const type = $("#abcTypeFilter").value;
  const ingredientMode = type === "ingredient";
  const branchMode = type === "branches";
  const selectedCategory = $("#abcCategoryFilter").value;
  const allRows = branchMode
    ? branches.filter(branch => branch.status !== "inactive").flatMap(branch => itemAnalyticsRows(salesPeriodEvents(getSales(), context.from, context.to, branch.id), true))
    : itemAnalyticsRows(context.sales, true);
  const categories = ingredientMode
    ? [...new Set(ingredients.map(item => item.category || "Без категории"))].sort((left, right) => left.localeCompare(right, "ru"))
    : [...new Set(allRows.map((row) => row.item.category).filter(Boolean))].sort((left, right) => left.localeCompare(right, "ru"));
  const currentCategory = selectedCategory || "all";
  $("#abcCategoryFilter").innerHTML = `<option value="all">Все категории</option>${categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}`;
  $("#abcCategoryFilter").value = categories.includes(currentCategory) ? currentCategory : "all";
  window.AdminFilters?.sync("abc");
  const rows = ingredientMode || branchMode ? [] : allRows.filter((row) => (type === "all" || row.item.itemType === type) && ($("#abcCategoryFilter").value === "all" || row.item.category === $("#abcCategoryFilter").value));
  const visible = filteredAbcRows(rows).sort((left,right)=>String(left.item.name).localeCompare(String(right.item.name), "ru"));
  const units = [...new Set(rows.map(row => row.unit))];
  const quantityGroups = new Map(units.flatMap(unit => [...assignAbcGroups(rows.filter(row => row.unit === unit), "quantity")]));
  const revenueGroups = assignAbcGroups(rows, "revenue");
  const profitGroups = assignAbcGroups(rows, "profit");
  $("#abcPositionsView").hidden = ingredientMode;
  $("#abcPositionsView").hidden = ingredientMode || branchMode;
  $("#abcBranchesView").hidden = !branchMode;
  $("#abcIngredientUsageView").hidden = !ingredientMode;
  $("#abcSummary").hidden = ingredientMode || branchMode;
  if (branchMode) {
    renderABCBranchComparison(context);
    $("#abcIngredientUsageTable").innerHTML = "";
    $("#abcIngredientUsageCount").textContent = "0 ингредиентов";
    return;
  }
  $("#abcSearch").placeholder = ingredientMode ? "Найти ингредиент" : "Найти блюдо, товар или ингредиент";
  $("#abcResultCount").textContent = ingredientMode ? "0 ингредиентов" : `${visible.length} ${pluralRu(visible.length, "позиция", "позиции", "позиций")}`;
  const totals = visible.reduce((sum, row) => ({ quantity: sum.quantity + row.quantity, revenue: sum.revenue + row.revenue, cost: sum.cost + row.cost, profit: sum.profit + row.profit }), { quantity: 0, revenue: 0, cost: 0, profit: 0 });
  const strategicGroups = { green: [], yellow: [], blue: [], red: [] };
  visible.forEach(row => {
    const code = `${quantityGroups.get(row.item.catalogKey) || "C"}${revenueGroups.get(row.item.catalogKey) || "C"}${profitGroups.get(row.item.catalogKey) || "C"}`;
    strategicGroups[abcStrategicGroup(row, code[0])].push({ row, code });
  });
  Object.entries(strategicGroups).forEach(([group, entries]) => {
    const prefix = { green: "Green", yellow: "Yellow", blue: "Blue", red: "Red" }[group];
    $(`#abc${prefix}Count`).textContent = `${entries.length} ${pluralRu(entries.length, "позиция", "позиции", "позиций")}`;
    $(`#abc${prefix}Revenue`).textContent = money(entries.reduce((sum, entry) => sum + entry.row.revenue, 0));
  });
  const groups = new Map();
  visible.forEach((row) => {
    const category = row.item.category || "Без категории";
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(row);
  });
  const totalPercent = totals.revenue ? totals.cost / totals.revenue * 100 : 0;
  const totalRow = `<tr class="abc-total-row"><th colspan="5">Общая</th><th>${decimal(totals.quantity, 3)}</th><th>${money(totals.revenue)}</th><th>${money(totals.cost)}</th><th>${decimal(totalPercent)}%</th><th>${money(totals.profit)}</th><th></th></tr>`;
  const categoryRows = [...groups.entries()].flatMap(([category, categoryItems]) => {
    const subtotal = categoryItems.reduce((sum, row) => ({ quantity: sum.quantity + row.quantity, revenue: sum.revenue + row.revenue, cost: sum.cost + row.cost, profit: sum.profit + row.profit }), { quantity: 0, revenue: 0, cost: 0, profit: 0 });
    const percent = subtotal.revenue ? subtotal.cost / subtotal.revenue * 100 : 0;
    const heading = `<tr class="abc-category-row"><th colspan="5">${escapeHtml(category)}</th><th>${decimal(subtotal.quantity, 3)}</th><th>${money(subtotal.revenue)}</th><th>${money(subtotal.cost)}</th><th>${decimal(percent)}%</th><th>${money(subtotal.profit)}</th><th></th></tr>`;
    const detail = categoryItems.map((row) => {
      const code = `${quantityGroups.get(row.item.catalogKey) || "C"}${revenueGroups.get(row.item.catalogKey) || "C"}${profitGroups.get(row.item.catalogKey) || "C"}`;
      const strategicGroup = abcStrategicGroup(row, code[0]);
      const [groupName, groupDescription] = abcGroupDetails(strategicGroup);
      const unitCost = row.quantity ? row.cost / row.quantity : 0;
      const unitPrice = row.quantity ? row.revenue / row.quantity : Number(row.item.price || 0);
      const costPercent = unitPrice ? unitCost / unitPrice * 100 : 0;
      const salesCostPercent = row.revenue ? row.cost / row.revenue * 100 : 0;
      return `<tr><td class="abc-group-cell ${strategicGroup}" title="${escapeHtml(groupDescription)}" aria-label="${escapeHtml(groupName)} группа"><span></span></td><td>${escapeHtml(row.item.name)}<small>${escapeHtml(code)} · ${row.item.itemType === "recipe" ? "Блюдо" : "Товар"} · ${escapeHtml(row.unit)}</small></td><td>${money(unitCost)}</td><td>${money(unitPrice)}</td><td>${decimal(costPercent)}%</td><td>${decimal(row.quantity, 3)}</td><td>${money(row.revenue)}</td><td>${money(row.cost)}</td><td>${decimal(salesCostPercent)}%</td><td><strong class="${row.profit < 0 ? "negative" : ""}">${money(row.profit)}</strong></td><td><span class="abc-advice">${abcRecommendation(row, code)}</span></td></tr>`;
    });
    return [heading, ...detail];
  });
  $("#abcTable").innerHTML = visible.length ? [totalRow, ...categoryRows].join("") : '<tr class="table-empty"><td colspan="11">По выбранным условиям позиции не найдены</td></tr>';
  const ingredientUsageSourceRows = ingredientMode ? allRows.filter(row => row.item.itemType === "recipe") : visible;
  let ingredientUsage = abcIngredientUsageRows(context.sales, ingredientUsageSourceRows);
  if (ingredientMode) ingredientUsage = ingredientUsage.filter(row =>
    ($("#abcCategoryFilter").value === "all" || row.category === $("#abcCategoryFilter").value) &&
    (!search || row.name.toLocaleLowerCase("ru").includes(search))
  );
  $("#abcIngredientUsageCount").textContent = `${ingredientUsage.length} ${pluralRu(ingredientUsage.length, "ингредиент", "ингредиента", "ингредиентов")}`;
  if (ingredientMode) $("#abcResultCount").textContent = `${ingredientUsage.length} ${pluralRu(ingredientUsage.length, "ингредиент", "ингредиента", "ингредиентов")}`;
  $("#abcIngredientUsageTable").innerHTML = ingredientUsage.length ? ingredientUsage.map(row => `<tr><td>${escapeHtml(row.name)}</td><td>${decimal(row.quantity, 3)}</td><td>${escapeHtml(row.unit)}</td></tr>`).join("") : '<tr class="table-empty"><td colspan="3">По выбранным условиям расхода ингредиентов нет</td></tr>';
  listResult("abc",ingredientMode ? ingredientUsage.length : visible.length,ingredientMode ? ingredients.length : allRows.length);
}

function visibleReceipts(context = reportContext()) {
  const search = $("#receiptSearch").value.trim().toLowerCase().replace(/^№\s*/, "");
  const paymentMethod = $("#receiptPaymentFilter").value;
  return (context.allSales || context.sales).filter((sale) => {
    if (paymentMethod !== "all" && salePaymentAmount(sale,paymentMethod) <= 0) return false;
    const cashier = $("#receiptCashierFilter").value;
    const status = $("#receiptStatusFilter").value;
    if (cashier !== "all" && (sale.cashier || "Не указан") !== cashier) return false;
    if (status === "paid" && sale.refundedAt || status === "refunded" && !sale.refundedAt) return false;
    if (!listMatches("receipts",sale)) return false;
    if (!search) return true;
    const searchable = [
      sale.number,
      sale.offlineNumber,
      sale.requestId,
      sale.id,
      sale.branch,
      branchById(sale.branchId)?.name,
      sale.cashier,
      paymentMethodLabel(sale.paymentMethod),
      ...(sale.items || []).flatMap((item) => [item.name, item.category])
    ].filter(Boolean).join(" ").toLowerCase();
    return searchable.includes(search);
  }).sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt));
}

let expandedReceiptId = null;
let expandedReceiptTab = "bill";
function receiptConsumption(sale) {
  const ingredientRow = row => {
    const ingredient = ingredients.find(item=>String(item.id)===String(row.itemId));
    const unit=row.unit||ingredient?.unit||"—";
    return `<tr class="receipt-ingredient-row"><td>— ${escapeHtml(row.name || ingredient?.name || "Удалённый ингредиент")}</td><td>${decimal(catalogDisplayQuantity(Number(row.quantity),unit), 3)} ${escapeHtml(catalogDisplayUnit(unit))}</td><td>${money(Number(row.quantity)*Number(row.unitCost || 0))}</td></tr>`;
  };
  const rows = (sale.items || []).map(item=> {
    const batches = item.batchAllocations || [];
    const raw = item.ingredientAllocations || [];
    const cost = Number.isFinite(Number(item.unitCost)) ? money(Number(item.unitCost)*Number(item.quantity)) : "—";
    let details = raw.map(ingredientRow).join("");
    if (batches.length) details += batches.map(allocation=> {
      const batch = (logisticsState.batches || []).find(row=>String(row.id)===String(allocation.batchId) && row.branchId===sale.branchId);
      let components = allocation.productionIngredients || [];
      if (!components.length && batch && Number(batch.actualWeight)>0 && Number(allocation.weight)>0) {
        const snapshot = batch.ingredientSnapshot?.length ? batch.ingredientSnapshot : (logisticsState.stockLedger || [])
          .filter(row=>row.branchId===sale.branchId && row.documentNumber===batch.number && row.movementType==='production_consumption' && Number(row.quantity)<0)
          .map(row=>({...row,quantity:-Number(row.quantity)}));
        components = snapshot.map(row=>({...row,quantity:Number(row.quantity)*Number(allocation.weight)/Number(batch.actualWeight)}));
      }
      const number = allocation.batchNumber || batch?.number;
      const label = number ? `Партия ${escapeHtml(number)} · ` : '';
      return `<tr class="receipt-consumption-note"><td colspan="3">${label}Списано при производстве${components.length ? '' : ' · детализация ингредиентов не сохранена'}</td></tr>${components.map(ingredientRow).join("")}`;
    }).join("");
    if (!raw.length && !batches.length && item.unit === "порция") details = '<tr class="receipt-consumption-note"><td colspan="3">Состав списания для этого чека не сохранён.</td></tr>';
    return `<tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${decimal(saleLineQuantity(item),3)} ${escapeHtml(saleLineUnit(item) || "ед.")}</td><td><strong>${cost}</strong></td></tr>${details}`;
  }).join("");
  const knownCosts = (sale.items || []).every(item=>item.unitCost != null && Number.isFinite(Number(item.unitCost)));
  const total = (sale.items || []).reduce((sum,item)=>sum+Number(item.quantity)*Number(item.unitCost || 0),0);
  return `${sale.refundedAt ? '<div class="receipt-inline-total">Чек возвращён. Ниже показано исходное списание.</div>' : ''}<table class="data-table"><thead><tr><th>Товар и ингредиенты</th><th>Количество</th><th>Себестоимость</th></tr></thead><tbody>${rows}</tbody></table><div class="receipt-inline-total"><strong>Итоговая себестоимость</strong><strong>${knownCosts ? money(total) : "Не сохранена"}</strong></div>`;
}
function receiptInlineDetails(sale) {
  const time = value => new Date(value).toLocaleString("ru-RU", {day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
  const events = [{at:sale.createdAt, text:"Закрыли чек", actor:sale.cashier, kind:"closed"}];
  if (sale.refundedAt) events.unshift({at:sale.refundedAt,text:"Оформили возврат" + (sale.refundReason ? ": " + sale.refundReason : ""),actor:sale.refundedBy,kind:"refund"});
  const history = `<table class="data-table"><thead><tr><th>Время</th><th>Действие</th><th>Сотрудник</th></tr></thead><tbody>${events.map(event=>`<tr class="receipt-event-${event.kind}"><td>${escapeHtml(time(event.at))}</td><td>${escapeHtml(event.text)}</td><td>${escapeHtml(event.actor || "—")}</td></tr>`).join("")}</tbody></table>`;
  const bill = `<table class="data-table"><thead><tr><th>Наименование</th><th>Количество</th><th>Цена</th><th>Сумма</th></tr></thead><tbody>${(sale.items || []).map(item=>`<tr><td>${escapeHtml(item.name)}</td><td>${decimal(saleLineQuantity(item),3)} ${escapeHtml(saleLineUnit(item) || "ед.")}</td><td>${money(catalogDisplayPrice(item.price,item.unit||"шт"))}</td><td>${money(saleLineRevenue(item))}</td></tr>`).join("")}</tbody></table><div class="receipt-inline-total"><span>${escapeHtml(salePaymentSummary(sale))}</span><span>Скидка: ${money(sale.discountAmount || 0)}</span><strong>Итого: ${money(sale.total)}</strong></div>`;
  return `<tr class="receipt-expanded"><td colspan="9"><div class="receipt-inline-tabs" role="tablist" aria-label="Детали чека"><button type="button" role="tab" data-receipt-tab="bill" aria-selected="${expandedReceiptTab==='bill'}">Счёт</button><button type="button" role="tab" data-receipt-tab="history" aria-selected="${expandedReceiptTab==='history'}">История</button><button type="button" role="tab" data-receipt-tab="consumption" aria-selected="${expandedReceiptTab==='consumption'}">Списания</button></div><div class="receipt-inline-content">${expandedReceiptTab==='consumption' ? receiptConsumption(sale) : expandedReceiptTab==='history' ? history : bill}</div></td></tr>`;
}
function renderReceipts() {
  window.AdminFilters?.sync("receipts");
  if (!document.querySelector("#receiptsTable")) return;
  const context = reportContext();
  const cashierFilter = $("#receiptCashierFilter"), selectedCashier = cashierFilter.value;
  const cashiers = [...new Set(context.allSales.map(sale=>sale.cashier || "Не указан"))].sort((a,b)=>a.localeCompare(b,"ru"));
  cashierFilter.innerHTML = '<option value="all">Все кассиры</option>' + cashiers.map(name=>`<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("");
  cashierFilter.value = cashiers.includes(selectedCashier) ? selectedCashier : "all";
  window.AdminFilters?.sync("receipts");
  const sales = visibleReceipts(context);
  const paidSales = sales.filter(sale=>!sale.refundedAt);
  const metrics = salesMetrics(paidSales);
  ["cash","card","qr"].forEach(method=>$("#receiptSummary"+({cash:"Cash",card:"Card",qr:"Qr"}[method])).textContent=money(paidSales.reduce((sum,sale)=>sum+salePaymentAmount(sale,method),0)));
  $("#receiptSummaryDiscount").textContent=money(paidSales.reduce((sum,sale)=>sum+Number(sale.discountAmount || 0),0));
  const receiptCount = sales.filter((sale) => !isExternalSale(sale)).length;
  const importCount = sales.length - receiptCount;
  $("#receiptSummaryCount").textContent = receiptCount;
  $("#receiptSummaryRevenue").textContent = money(metrics.revenue);
  $("#receiptSummaryAverage").textContent = money(metrics.average);
  $("#receiptSummaryProfit").textContent = money(metrics.profit);
  $("#receiptResultCount").textContent = `${receiptCount} ${pluralRu(receiptCount, "чек", "чека", "чеков")}${importCount ? ` · ${importCount} ${pluralRu(importCount, "реестр", "реестра", "реестров")}` : ""}`;
  $("#receiptsTable").innerHTML = sales.length ? sales.map((sale) => {
    const date = new Date(sale.createdAt);
    const quantity = (sale.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const branchName = sale.branch || branchById(sale.branchId)?.name || "Точка не указана";
    return `<tr class="${String(sale.id)===expandedReceiptId ? "receipt-selected" : ""}"><td><span class="document-number">№ ${escapeHtml(sale.number)}</span></td><td>${date.toLocaleDateString("ru-RU")} ${date.toLocaleTimeString("ru-RU", {hour:"2-digit",minute:"2-digit"})}</td><td>${escapeHtml(branchName)}</td><td>${escapeHtml(sale.cashier || "Не указан")}</td><td>${money(sale.discountAmount || 0)}</td><td>${escapeHtml(salePaymentSummary(sale))}</td><td><strong>${money(sale.total)}</strong><small>${sale.refundedAt ? "—" : money(Number(sale.total)-saleCost(sale))}</small></td><td>${sale.refundedAt ? "Возврат" : "Закрыт"}</td><td><button class="receipt-open-action secondary-action" data-receipt-open="${escapeHtml(sale.id)}" aria-expanded="${String(sale.id)===expandedReceiptId}" type="button">${String(sale.id)===expandedReceiptId ? "Свернуть" : "Детали"}</button></td></tr>${String(sale.id)===expandedReceiptId ? receiptInlineDetails(sale) : ""}`;
  }).join("") : '<tr class="table-empty"><td colspan="9">По выбранным условиям чеки не найдены</td></tr>';
}

function openReceiptDetails(receiptId) {
  const sale = getSales().find((entry) => String(entry.id) === String(receiptId));
  if (!sale) { showToast("Чек не найден"); return; }
  const date = new Date(sale.createdAt);
  const branchName = sale.branch || branchById(sale.branchId)?.name || "Точка не указана";
  const cost = saleCost(sale);
  const profit = Number(sale.total || 0) - cost;
  const received = Number.isFinite(Number(sale.received)) ? Number(sale.received) : Number(sale.total || 0);
  const change = Number.isFinite(Number(sale.change)) ? Number(sale.change) : Math.max(0, received - Number(sale.total || 0));
  $("#receiptModalTitle").textContent = `Чек №${sale.number}`;
  $("#receiptDetailsMeta").innerHTML = `<div><span>Дата и время</span><strong>${date.toLocaleDateString("ru-RU")}</strong><small>${date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</small></div><div><span>Точка</span><strong>${escapeHtml(branchName)}</strong><small>${escapeHtml(sale.branchId || "—")}</small></div><div><span>Кассир</span><strong>${escapeHtml(sale.cashier || "Не указан")}</strong><small>закрыл чек</small></div><div><span>Способ оплаты</span><strong>${escapeHtml(salePaymentSummary(sale))}</strong><small>чек оплачен</small></div>`;
  $("#receiptItemsTable").innerHTML = (sale.items || []).map((item) => {
    const quantity = Number(item.quantity || 0);
    const revenue = saleLineRevenue(item);
    const lineCost = saleUnitCost(sale, item) * quantity;
    return `<tr><td><strong>${escapeHtml(item.name || "Без названия")}</strong><small>${escapeHtml(item.category || "Без категории")}</small></td><td>${decimal(saleLineQuantity(item), 3)} ${escapeHtml(saleLineUnit(item) || "ед.")}</td><td>${money(catalogDisplayPrice(item.price,item.unit||"шт"))}</td><td><strong>${money(revenue)}</strong></td><td>${money(lineCost)}</td><td><strong class="${revenue - lineCost < 0 ? "negative" : "positive"}">${money(revenue - lineCost)}</strong></td></tr>`;
  }).join("") || '<tr class="table-empty"><td colspan="6">В чеке нет позиций</td></tr>';
  $("#receiptDetailTotal").textContent = money(sale.total);
  $("#receiptDetailCost").textContent = money(cost);
  $("#receiptDetailProfit").textContent = money(profit);
  $("#receiptDetailPayment").textContent = `${money(received)} / ${money(change)}`;
  $("#receiptModal").classList.remove("hidden");
}

function switchAnalyticsTab(tab) {
  activeAnalyticsTab = ["sales", "receipts", "abc"].includes(tab) ? tab : "sales";
  document.querySelector(".analytics-page-heading h1").textContent = ({sales:"Статистика продаж",receipts:"Чеки",abc:"ABC-анализ"})[activeAnalyticsTab];
  document.querySelectorAll("[data-analytics-tab]").forEach((button) => button.classList.toggle("active", button.dataset.analyticsTab === activeAnalyticsTab));
  document.querySelectorAll("[data-owner-analytics-tab]").forEach((button) => button.classList.toggle("active", button.dataset.ownerAnalyticsTab === activeAnalyticsTab));
  document.querySelectorAll(".analytics-pane").forEach((pane) => pane.classList.toggle("active", pane.id === `analytics-pane-${activeAnalyticsTab}`));
  if (activeAnalyticsTab === "abc") renderABC();
  else if (activeAnalyticsTab === "receipts") renderReceipts();
  else renderAnalyticsSales();
  if ($("#view-reports").classList.contains("active")) history.replaceState(null, "", `#reports/${activeAnalyticsTab}`);
}

function renderReports() {
  initializeReportFilters();
  const selectedBranch = $("#reportBranchFilter").value || "all";
  $("#reportBranchFilter").innerHTML = `<option value="all">Вся сеть</option>${branches.map((branch) => `<option value="${escapeHtml(branch.id)}">${escapeHtml(branch.name)}</option>`).join("")}`;
  $("#reportBranchFilter").value = selectedBranch === "all" || branchById(selectedBranch) ? selectedBranch : "all";
  if (activeAnalyticsTab === "abc") renderABC();
  else if (activeAnalyticsTab === "receipts") renderReceipts();
  else renderAnalyticsSales();
}

function exportAnalyticsCsv() {
  const context = reportContext();
  let header;
  let csvRows;
  let filePrefix = "ashkana-statistics";
  if (activeAnalyticsTab === "receipts") {
    header = ["Чек / реестр", "Дата и время", "Точка", "Кассир", "Оплата", "Позиция", "Количество", "Единица", "Цена", "Сумма", "Себестоимость", "Прибыль"];
    csvRows = visibleReceipts(context).flatMap((sale) => (sale.items || []).map((item) => {
      const quantity = Number(item.quantity || 0);
      const revenue = saleLineRevenue(item);
      const cost = saleUnitCost(sale, item) * quantity;
      return [`${isExternalSale(sale) ? "Реестр " : ""}№ ${sale.number}`, new Date(sale.createdAt).toLocaleString("ru-RU"), sale.branch || branchById(sale.branchId)?.name || "", sale.cashier || "", salePaymentSummary(sale), item.name, quantity, saleLineUnit(item), item.price, revenue, cost, revenue - cost];
    }));
    filePrefix = "ashkana-receipts";
  } else {
    const rows = activeAnalyticsTab === "abc" ? filteredAbcRows(itemAnalyticsRows(context.sales,true)) : itemAnalyticsRows(context.sales,true);
    if (activeAnalyticsTab === "abc") {
      header = ["Наименование", "Категория", "Себес.", "Цена", "% себес.", "Кол-во", "Выручка", "Выручка СС", "%", "Маржа"];
      csvRows = rows.map((row) => {
        const averageCost = row.quantity ? row.cost / row.quantity : 0;
        const unitPrice = row.quantity ? row.revenue / row.quantity : row.item.price || 0;
        const costPercent = unitPrice ? averageCost / unitPrice * 100 : 0;
        const salesCostPercent = row.revenue ? row.cost / row.revenue * 100 : 0;
        return [row.item.name, row.item.category, averageCost, unitPrice, costPercent, row.quantity, row.revenue, row.cost, salesCostPercent, row.profit];
      });
    } else {
      header = ["Тип", "Позиция", "Категория", "Продано", "Единица", "Выручка", "Себестоимость", "Прибыль"];
      csvRows = rows.map((row) => [row.item.itemType === "recipe" ? "Блюдо" : "Товар", row.item.name, row.item.category, row.quantity, row.unit, row.revenue, row.cost, row.profit]);
    }
  }
  const csv = [header, ...csvRows].map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(";")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" }));
  link.download = `${filePrefix}-${$("#reportDateFrom").value}-${$("#reportDateTo").value}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function financeAccount(id) { return financeState.accounts.find((account) => String(account.id) === String(id)); }
function financeCategory(id) { return financeState.categories.find((category) => String(category.id) === String(id)); }
function financeAccountTypeLabel(type) { return ({ cash: "Наличные", bank: "Банковский счёт", card: "Эквайринг / карта", safe: "Сейф", other: "Другой" })[type] || "Другой"; }
function financeTypeLabel(type) { return ({ sale: "Продажа", income: "Поступление", expense: "Расход", transfer: "Перевод" })[type] || type; }

function financeDate(transaction) {
  const value = transaction.occurredAt || transaction.createdAt;
  const date = new Date(String(value).length === 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}

function initializeFinanceFilters() {
  const selectedBranch = $("#financeBranchFilter").value || "all";
  $("#financeBranchFilter").innerHTML = `<option value="all">Вся сеть</option>${branches.map((branch) => `<option value="${escapeHtml(branch.id)}">${escapeHtml(branch.name)}</option>`).join("")}`;
  $("#financeBranchFilter").value = selectedBranch === "all" || branchById(selectedBranch) ? selectedBranch : "all";
  if (financeFiltersInitialized) return;
  financeFiltersInitialized = true;
  setFinancePeriod("30");
}

function setFinancePeriod(preset) {
  if (preset === "custom") {
    $("#financeDateFrom").disabled = false;
    $("#financeDateTo").disabled = false;
    return;
  }
  const today = new Date();
  let from = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const to = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (["7", "30"].includes(preset)) from.setDate(from.getDate() - Number(preset) + 1);
  else if (preset === "month") from = new Date(today.getFullYear(), today.getMonth(), 1);
  else if (preset === "all") {
    const dates = [...getSales().map((sale) => new Date(sale.createdAt)), ...financeState.transactions.map(financeDate)].filter((date) => !Number.isNaN(date.getTime())).sort((left, right) => left - right);
    from = dates[0] || from;
  }
  $("#financeDateFrom").value = analyticsDateValue(from);
  $("#financeDateTo").value = analyticsDateValue(to);
  $("#financeDateFrom").disabled = preset !== "custom";
  $("#financeDateTo").disabled = preset !== "custom";
}

function financeContext() {
  initializeFinanceFilters();
  const from = analyticsInputDate($("#financeDateFrom").value) || new Date(0);
  const to = analyticsInputDate($("#financeDateTo").value, true) || new Date();
  const branchId = $("#financeBranchFilter").value || "all";
  const sales = salesPeriodEvents(getSales(), from, to, branchId);
  const transactions = financeState.transactions.filter((transaction) => {
    const date = financeDate(transaction);
    return date >= from && date <= to && (branchId === "all" || String(transaction.branchId) === String(branchId));
  });
  return { from, to, branchId, sales, transactions };
}

function financeSaleAccountId(sale) {
  if (sale.paymentMethod === "cash") return `finance-cash-${sale.branchId}`;
  const accounts = financeState.accounts.filter((account) => account.status === "active" && ["bank", "card"].includes(account.type));
  return accounts.find((account) => String(account.branchId) === String(sale.branchId))?.id
    || accounts.find((account) => !account.branchId)?.id || null;
}

function financeAccountBalance(accountId) {
  const account = financeAccount(accountId);
  if (!account) return 0;
  let balance = Number(account.openingBalance || 0);
  getSales().filter((sale) => !sale.refundedAt && sale.paymentMethod !== "external").forEach((sale) => salePaymentParts(sale).forEach(part => { if (String(financeSaleAccountId({...sale,paymentMethod:part.method})) === String(accountId)) balance += Number(part.amount || 0); }));
  financeState.transactions.forEach((transaction) => {
    const amount = Number(transaction.amount || 0);
    if (transaction.type === "income" && String(transaction.accountId) === String(accountId)) balance += amount;
    if (transaction.type === "expense" && String(transaction.accountId) === String(accountId)) balance -= amount;
    if (transaction.type === "transfer") {
      if (String(transaction.accountId) === String(accountId)) balance -= amount;
      if (String(transaction.destinationAccountId) === String(accountId)) balance += amount;
    }
  });
  return balance;
}

function financeMetrics(context = financeContext()) {
  const revenue = context.sales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);
  const cost = context.sales.reduce((sum, sale) => sum + saleCost(sale), 0);
  const otherIncome = context.transactions.filter((transaction) => transaction.type === "income" && transaction.affectsProfit !== false && transaction.categoryId !== "finance-income-supplier-refunds").reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
  const expenses = context.transactions.filter((transaction) => transaction.type === "expense" && transaction.affectsProfit !== false && transaction.categoryId !== "finance-expense-purchases").reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
  return { revenue, cost, gross: revenue - cost, otherIncome, expenses, net: revenue - cost + otherIncome - expenses };
}

function renderFinancePnl(context, metrics) {
  const expensesByCategory = new Map();
  context.transactions.filter((transaction) => transaction.type === "expense" && transaction.affectsProfit !== false && transaction.categoryId !== "finance-expense-purchases").forEach((transaction) => expensesByCategory.set(transaction.categoryId, (expensesByCategory.get(transaction.categoryId) || 0) + Number(transaction.amount || 0)));
  const expenseRows = [...expensesByCategory.entries()].sort((left, right) => right[1] - left[1]).map(([categoryId, amount]) => `<div class="pnl-row"><span>${escapeHtml(financeCategory(categoryId)?.name || "Без категории")}</span><strong class="negative">−${money(amount)}</strong></div>`).join("");
  $("#financePnlRows").innerHTML = `<div class="pnl-row main"><span>Выручка по чекам</span><strong>${money(metrics.revenue)}</strong></div><div class="pnl-row"><span>Себестоимость проданных блюд и товаров</span><strong class="${metrics.cost > 0 ? "negative" : metrics.cost < 0 ? "positive" : ""}">${metrics.cost > 0 ? "−" : metrics.cost < 0 ? "+" : ""}${money(Math.abs(metrics.cost))}</strong></div><div class="pnl-row subtotal"><span>Валовая прибыль</span><strong>${money(metrics.gross)}</strong></div>${metrics.otherIncome ? `<div class="pnl-row"><span>Прочие поступления</span><strong class="positive">+${money(metrics.otherIncome)}</strong></div>` : ""}${expenseRows || '<div class="pnl-row"><span>Операционные расходы</span><strong>0 сом</strong></div>'}<div class="pnl-row total"><span>Чистая прибыль</span><strong class="${metrics.net < 0 ? "negative" : ""}">${money(metrics.net)}</strong></div>`;
  $("#financePnlCaption").textContent = `${context.branchId === "all" ? "Вся сеть" : branchById(context.branchId)?.name || "Точка"} · ${formatReportPeriod(context.from, context.to)}`;
  const accounts = financeState.accounts.filter((account) => account.status === "active" && (context.branchId === "all" || !account.branchId || String(account.branchId) === String(context.branchId)));
  $("#financeBalanceList").innerHTML = accounts.length ? accounts.map((account) => `<div class="finance-balance-row"><i>${uiIcon(account.type === "cash" ? "cashier" : "wallet")}</i><div><span>${escapeHtml(account.name)}</span><small>${escapeHtml(financeAccountTypeLabel(account.type))}${account.branchId ? ` · ${escapeHtml(branchById(account.branchId)?.short || "Точка")}` : ""}</small></div><strong class="${financeAccountBalance(account.id) < 0 ? "negative" : ""}">${money(financeAccountBalance(account.id))}</strong></div>`).join("") : '<div class="analytics-list-empty">Активных счетов нет</div>';
}

function financeTransactionRows(context = financeContext()) {
  const sales = context.sales.filter(sale => sale.paymentMethod !== 'external').flatMap(sale => salePaymentParts(sale).map(part => ({
    id: `${sale.id}-${part.method}`, number: `${sale._reportRefund ? "Возврат чека" : "Чек"} №${sale.number}`, type: sale._reportRefund ? "expense" : "sale", occurredAt: sale.createdAt, branchId: sale.branchId,
    accountId: financeSaleAccountId({...sale,paymentMethod:part.method}), categoryName: sale._reportRefund ? "Возврат продажи" : "Выручка", counterparty: (sale._reportRefund ? sale.refundedBy : sale.cashier) || "Касса", comment: paymentMethodLabel(part.method), amount: Math.abs(Number(part.amount || 0)), automatic: true
  })));
  return [...sales, ...context.transactions].sort((left, right) => financeDate(right) - financeDate(left));
}

function filteredFinanceTransactions(context = financeContext()) {
  const search = $("#financeTransactionSearch").value.trim().toLowerCase();
  const type = $("#financeTransactionTypeFilter").value;
  const accountId = $("#financeTransactionAccountFilter").value;
  const currentAccount = accountId || "all";
  $("#financeTransactionAccountFilter").innerHTML = `<option value="all">Все счета</option>${financeState.accounts.map((account) => `<option value="${escapeHtml(account.id)}">${escapeHtml(account.name)}</option>`).join("")}`;
  $("#financeTransactionAccountFilter").value = financeAccount(currentAccount) ? currentAccount : "all";
  window.AdminFilters?.sync("finance-operations");
  return financeTransactionRows(context).filter((row) => {
    if (type !== "all" && row.type !== type) return false;
    if ($("#financeTransactionAccountFilter").value !== "all" && ![row.accountId, row.destinationAccountId].map(String).includes($("#financeTransactionAccountFilter").value)) return false;
    const category = row.categoryName || financeCategory(row.categoryId)?.name || "Перевод между счетами";
    return listMatches("finance-operations",row) && (!search || [row.number, row.counterparty, row.comment, category].filter(Boolean).join(" ").toLowerCase().includes(search));
  });
}

function renderFinanceTransactions(context) {
  const rows = filteredFinanceTransactions(context);
  $("#financeTransactionCount").textContent = `${rows.length} ${pluralRu(rows.length, "операция", "операции", "операций")}`;
  $("#financeTransactionsTable").innerHTML = rows.length ? rows.map((row) => {
    const source = financeAccount(row.accountId);
    const destination = financeAccount(row.destinationAccountId);
    const category = row.categoryName || financeCategory(row.categoryId)?.name || (row.type === "transfer" ? "Перевод между счетами" : "Без категории");
    const date = financeDate(row);
    const sign = row.type === "expense" ? "−" : row.type === "transfer" ? "" : "+";
    const amountClass = row.type === "expense" ? "negative" : row.type === "transfer" ? "" : "positive";
    return `<tr><td><span class="document-number">${escapeHtml(row.number || "Операция")}</span><small><span class="finance-type-badge ${escapeHtml(row.type)}">${escapeHtml(financeTypeLabel(row.type))}</span></small></td><td>${date.toLocaleDateString("ru-RU")}<small>${date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</small></td><td>${escapeHtml(branchById(row.branchId)?.name || "Вся компания")}</td><td>${escapeHtml(category)}</td><td><strong>${escapeHtml(source?.name || "Счёт не найден")}</strong>${destination ? `<small>→ ${escapeHtml(destination.name)}</small>` : ""}</td><td>${escapeHtml(row.counterparty || "—")}<small>${escapeHtml(row.comment || "")}</small></td><td><strong class="${amountClass}">${sign}${money(row.amount)}</strong></td><td>${row.automatic ? '<span title="Создано из чека">Авто</span>' : `<button class="finance-delete-action danger-button" data-delete-finance-transaction="${escapeHtml(row.id)}" type="button">Удалить</button>`}</td></tr>`;
  }).join("") : '<tr class="table-empty"><td colspan="8">По выбранным условиям операций нет</td></tr>';
  listResult("finance-operations",rows.length,financeTransactionRows(context).length);
}

function renderFinanceShifts(context) {
  const allShifts = posShifts.filter((shift) => {
    const opened = new Date(shift.openedAt);
    return opened >= context.from && opened <= context.to && (context.branchId === "all" || String(shift.branchId) === String(context.branchId));
  });
  const shifts = allShifts.filter(row=>listMatches("finance-shifts",row));
  $("#financeShiftsTable").innerHTML = shifts.length ? shifts.map((shift) => {
    const cashSales = getSales().filter((sale) => String(sale.shiftId) === String(shift.id)).reduce((sum, sale) => sum + salePaymentAmount(sale,"cash"), 0);
    const cashRefunds = getSales().filter((sale) => String(sale.refundShiftId) === String(shift.id)).reduce((sum, sale) => sum + salePaymentAmount(sale,"cash"), 0);
    const expected = shift.expectedCash == null ? Number(shift.openingCash || 0) + cashSales - cashRefunds : Number(shift.expectedCash || 0);
    const variance = shift.variance == null ? null : Number(shift.variance || 0);
    const opened = new Date(shift.openedAt);
    return `<tr><td><span class="document-number">№ ${escapeHtml(shift.id)}</span><small>${opened.toLocaleDateString("ru-RU")} ${opened.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</small></td><td><strong>${escapeHtml(shift.registerName || "Касса")}</strong><small>${escapeHtml(branchById(shift.branchId)?.name || "Точка")}</small></td><td>${escapeHtml(shift.openedBy || "—")}</td><td>${money(shift.openingCash)}</td><td>${money(cashSales)}</td><td><strong>${money(expected)}</strong></td><td>${shift.closedAt ? money(shift.closingCash) : "—"}</td><td><strong class="${variance == null || variance === 0 ? "" : variance < 0 ? "negative" : "positive"}">${variance == null ? "—" : `${variance > 0 ? "+" : ""}${money(variance)}`}</strong></td><td><span class="status-badge ${shift.closedAt ? "good" : "pending"}">${shift.closedAt ? "Закрыта" : "Открыта"}</span>${shift.closedBy ? `<small>${escapeHtml(shift.closedBy)}</small>` : ""}</td></tr>`;
  }).join("") : '<tr class="table-empty"><td colspan="9">За выбранный период кассовых смен нет</td></tr>';
  listResult("finance-shifts",shifts.length,allShifts.length);
}

function renderFinanceAccounts() {
  const visibleAccounts = financeState.accounts.filter(row=>listMatches("finance-accounts",row));
  $("#financeAccountsTable").innerHTML = visibleAccounts.length ? visibleAccounts.map((account) => `<tr><td><strong>${escapeHtml(account.name)}</strong></td><td>${escapeHtml(financeAccountTypeLabel(account.type))}</td><td>${escapeHtml(branchById(account.branchId)?.name || "Вся компания")}</td><td>${money(account.openingBalance)}</td><td><strong class="${financeAccountBalance(account.id) < 0 ? "negative" : ""}">${money(financeAccountBalance(account.id))}</strong></td><td><span class="status-badge ${account.status === "active" ? "good" : "neutral"}">${account.status === "active" ? "Активный" : "Архивный"}</span></td><td><button class="finance-edit-action secondary-action" data-edit-finance-account="${escapeHtml(account.id)}" type="button">Изменить</button></td></tr>`).join("") : '<tr class="table-empty"><td colspan="7">Счетов пока нет</td></tr>';
  listResult("finance-accounts",visibleAccounts.length,financeState.accounts.length);
}

function renderFinanceCategories() {
  ["income", "expense"].forEach((kind) => {
    const target = kind === "income" ? $("#financeIncomeCategories") : $("#financeExpenseCategories");
    const categories = financeState.categories.filter((category) => category.kind === kind);
    target.innerHTML = categories.length ? categories.map((category) => `<div class="finance-category-row"><div><strong>${escapeHtml(category.name)}</strong><small>${category.status === "active" ? "Активная" : "Архивная"}</small></div><button class="finance-edit-action secondary-action" data-edit-finance-category="${escapeHtml(category.id)}" type="button">Изменить</button></div>`).join("") : '<div class="analytics-list-empty">Категорий нет</div>';
  });
}

function renderFinance() {
  if (!document.querySelector("#view-finance")) return;
  financeState = normalizeFinanceState(financeState);
  initializeFinanceFilters();
  const context = financeContext();
  const metrics = financeMetrics(context);
  const activeAccounts = financeState.accounts.filter((account) => account.status === "active" && (context.branchId === "all" || !account.branchId || String(account.branchId) === String(context.branchId)));
  $("#financeNetProfit").textContent = money(metrics.net);
  $("#financeNetProfit").classList.toggle("negative", metrics.net < 0);
  $("#financeRevenue").textContent = money(metrics.revenue);
  const counts = salesMetrics(context.sales);
  $("#financeReceiptsCount").textContent = `${counts.receipts} ${pluralRu(counts.receipts, "чек", "чека", "чеков")}${counts.refunds ? ` · ${counts.refunds} ${pluralRu(counts.refunds, "возврат", "возврата", "возвратов")}` : ""}${counts.imports ? ` · ${counts.imports} ${pluralRu(counts.imports, "реестр", "реестра", "реестров")}` : ""}`;
  $("#financeExpenses").textContent = money(metrics.expenses);
  $("#financeTotalBalance").textContent = money(activeAccounts.reduce((sum, account) => sum + financeAccountBalance(account.id), 0));
  $("#financeAccountsCount").textContent = `${activeAccounts.length} ${pluralRu(activeAccounts.length, "активный счёт", "активных счёта", "активных счетов")}`;
  $("#financeNetCaption").textContent = formatReportPeriod(context.from, context.to);
  renderFinancePnl(context, metrics);
  renderFinanceTransactions(context);
  renderFinanceShifts(context);
  renderFinanceAccounts();
  renderFinanceCategories();
  window.OimoPnl?.refresh();
}

function switchFinanceTab(tab) {
  $("#view-finance").classList.toggle("payroll-view", tab === "payroll" && currentRole === "owner");
  activeFinanceTab = ["pnl", "transactions", "shifts", "accounts", "categories", ...(currentRole === "owner" ? ["payroll"] : [])].includes(tab) ? tab : "pnl";
  document.querySelectorAll("[data-finance-tab]").forEach((button) => button.classList.toggle("active", button.dataset.financeTab === activeFinanceTab));
  document.querySelectorAll("[data-owner-finance-tab]").forEach((button) => button.classList.toggle("active", button.dataset.ownerFinanceTab === activeFinanceTab));
  document.querySelectorAll(".finance-pane").forEach((pane) => pane.classList.toggle("active", pane.id === `finance-pane-${activeFinanceTab}`));
  $("#openFinanceTransactionButton").classList.toggle("hidden", !["pnl", "transactions"].includes(activeFinanceTab));
  const title = { pnl: "Прибыль и убытки", transactions: "Транзакции", shifts: "Кассовые смены", accounts: "Счета", categories: "Категории", payroll: "Зарплата" }[activeFinanceTab];
  if ($("#view-finance").classList.contains("active")) $("#breadcrumbTitle").textContent = `Финансы / ${title}`;
  if ($("#view-finance").classList.contains("active")) history.replaceState(null, "", `#finance/${activeFinanceTab}`);
  if (activeFinanceTab === "payroll") window.OimoPayroll?.open();
  if (activeFinanceTab === "transactions") window.OimoOfflineReview?.open();
  $("#exportFinanceButton").disabled = activeFinanceTab === "pnl" && Boolean(window.OimoPnl?.enabled()) && !window.OimoPnl.ready();
}

function updateFinanceTransactionForm() {
  const type = $("#financeTransactionType").value;
  const activeAccounts = financeState.accounts.filter((account) => account.status === "active");
  const selectedAccount = $("#financeTransactionAccount").value;
  const selectedDestination = $("#financeTransactionDestination").value;
  $("#financeTransactionAccount").innerHTML = activeAccounts.map((account) => `<option value="${escapeHtml(account.id)}">${escapeHtml(account.name)}</option>`).join("");
  $("#financeTransactionDestination").innerHTML = activeAccounts.map((account) => `<option value="${escapeHtml(account.id)}">${escapeHtml(account.name)}</option>`).join("");
  if (financeAccount(selectedAccount)?.status === "active") $("#financeTransactionAccount").value = selectedAccount;
  if (financeAccount(selectedDestination)?.status === "active") $("#financeTransactionDestination").value = selectedDestination;
  $("#financeDestinationAccountField").classList.toggle("hidden", type !== "transfer");
  $("#financeCategoryField").classList.toggle("hidden", type === "transfer");
  $("#financeSourceAccountLabel").textContent = type === "transfer" ? "Счёт списания" : "Счёт";
  if (type !== "transfer") {
    const categories = financeState.categories.filter((category) => category.kind === type && category.status === "active");
    $("#financeTransactionCategory").innerHTML = categories.map((category) => `<option value="${escapeHtml(category.id)}">${escapeHtml(category.name)}</option>`).join("");
  }
}

function syncFinanceTransactionBranch() {
  const account = financeAccount($("#financeTransactionAccount").value);
  if (account?.branchId) $("#financeTransactionBranch").value = account.branchId;
}

function openFinanceTransactionForm() {
  $("#financeTransactionType").value = "expense";
  $("#financeTransactionDate").value = analyticsDateValue(new Date());
  $("#financeTransactionAmount").value = "";
  $("#financeTransactionCounterparty").value = "";
  $("#financeTransactionComment").value = "";
  $("#financeRecognitionDate").value = "";
  $("#financeAffectsProfit").value = "yes";
  $("#financeTransactionBranch").innerHTML = `<option value="">Вся компания</option>${branches.map((branch) => `<option value="${escapeHtml(branch.id)}">${escapeHtml(branch.name)}</option>`).join("")}`;
  $("#financeTransactionBranch").value = $("#financeBranchFilter").value === "all" ? "" : $("#financeBranchFilter").value;
  updateFinanceTransactionForm();
  syncFinanceTransactionBranch();
  if (!financeState.accounts.some((account) => account.status === "active")) { showToast("Сначала создайте активный финансовый счёт"); switchFinanceTab("accounts"); return; }
  $("#financeTransactionModal").classList.remove("hidden");
}

async function saveFinanceTransaction() {
  const type = $("#financeTransactionType").value;
  const payload = { type, occurredAt: $("#financeTransactionDate").value, accountId: $("#financeTransactionAccount").value, destinationAccountId: type === "transfer" ? $("#financeTransactionDestination").value : null, categoryId: type === "transfer" ? null : $("#financeTransactionCategory").value, branchId: $("#financeTransactionBranch").value || null, amount: Number($("#financeTransactionAmount").value), counterparty: $("#financeTransactionCounterparty").value.trim(), comment: $("#financeTransactionComment").value.trim() };
  if (!payload.occurredAt || !payload.accountId || !(payload.amount > 0) || (type !== "transfer" && !payload.categoryId) || (type === "transfer" && (!payload.destinationAccountId || payload.destinationAccountId === payload.accountId))) { showToast("Проверьте дату, счета, категорию и сумму"); return; }
  payload.recognitionDate = $("#financeRecognitionDate").value || null;
  payload.affectsProfit = $("#financeAffectsProfit").value !== "no";
  if (serverMode) {
    const response = await runServerAction("finance.transaction.create", payload);
    if (!response) return;
  } else {
    financeState.transactions.unshift({ id: `finance-transaction-${Date.now()}`, number: `ФО-${String(financeState.transactions.length + 1).padStart(4, "0")}`, ...payload, createdAt: new Date().toISOString(), createdBy: currentSession.name });
    saveFinanceState(); renderAll();
  }
  $("#financeTransactionModal").classList.add("hidden");
  switchFinanceTab("transactions");
  showToast("Финансовая операция проведена");
}

function openFinanceAccountForm(accountId = null) {
  const account = financeAccount(accountId);
  editingFinanceAccountId = account?.id || null;
  $("#financeAccountModalTitle").textContent = account ? "Изменить счёт" : "Новый счёт";
  $("#financeAccountName").value = account?.name || "";
  $("#financeAccountType").value = account?.type || "bank";
  $("#financeAccountBranch").innerHTML = `<option value="">Вся компания</option>${branches.map((branch) => `<option value="${escapeHtml(branch.id)}">${escapeHtml(branch.name)}</option>`).join("")}`;
  $("#financeAccountBranch").value = account?.branchId || "";
  $("#financeAccountOpening").value = Number(account?.openingBalance || 0);
  $("#financeAccountStatus").value = account?.status || "active";
  $("#financeAccountModal").classList.remove("hidden");
}

async function saveFinanceAccount() {
  const payload = { id: editingFinanceAccountId, name: $("#financeAccountName").value.trim(), type: $("#financeAccountType").value, branchId: $("#financeAccountBranch").value || null, openingBalance: Number($("#financeAccountOpening").value || 0), status: $("#financeAccountStatus").value };
  if (!payload.name) { showToast("Укажите название счёта"); return; }
  if (serverMode) {
    const response = await runServerAction("finance.account.upsert", payload);
    if (!response) return;
  } else {
    const account = financeAccount(payload.id) || { id: `finance-account-${Date.now()}` };
    Object.assign(account, payload); if (!financeAccount(account.id)) financeState.accounts.push(account); saveFinanceState(); renderAll();
  }
  $("#financeAccountModal").classList.add("hidden"); showToast("Финансовый счёт сохранён");
}

function openFinanceCategoryForm(kind, categoryId = null) {
  const category = financeCategory(categoryId);
  editingFinanceCategoryId = category?.id || null;
  $("#financeCategoryModalTitle").textContent = category ? "Изменить категорию" : "Новая категория";
  $("#financeCategoryName").value = category?.name || "";
  $("#financeCategoryKind").value = category?.kind || kind;
  $("#financeCategoryStatus").value = category?.status || "active";
  $("#financeCategoryModal").classList.remove("hidden");
}

async function saveFinanceCategory() {
  const payload = { id: editingFinanceCategoryId, name: $("#financeCategoryName").value.trim(), kind: $("#financeCategoryKind").value, status: $("#financeCategoryStatus").value };
  if (!payload.name) { showToast("Укажите название категории"); return; }
  if (serverMode) {
    const response = await runServerAction("finance.category.upsert", payload);
    if (!response) return;
  } else {
    const category = financeCategory(payload.id) || { id: `finance-category-${Date.now()}` };
    Object.assign(category, payload); if (!financeCategory(category.id)) financeState.categories.push(category); saveFinanceState(); renderAll();
  }
  $("#financeCategoryModal").classList.add("hidden"); showToast("Финансовая категория сохранена");
}

async function deleteFinanceTransaction(transactionId) {
  const transaction = financeState.transactions.find((entry) => String(entry.id) === String(transactionId));
  if (!transaction || !window.confirm(`Удалить операцию ${transaction.number}?`)) return;
  if (serverMode) {
    const response = await runServerAction("finance.transaction.delete", { id: transaction.id });
    if (!response) return;
  } else {
    financeState.transactions = financeState.transactions.filter((entry) => entry !== transaction); saveFinanceState(); renderAll();
  }
  showToast("Финансовая операция удалена");
}

function exportFinanceCsv() {
  if (typeof activeFinanceTab !== "undefined" && activeFinanceTab === "pnl" && window.OimoPnl?.enabled()) { window.OimoPnl.exportXlsx(); return; }
  const context = financeContext();
  const rows = filteredFinanceTransactions(context);
  const csvRows = [["Номер", "Дата", "Тип", "Точка", "Категория", "Счёт", "Контрагент", "Комментарий", "Сумма"], ...rows.map((row) => [row.number, financeDate(row).toLocaleString("ru-RU"), financeTypeLabel(row.type), branchById(row.branchId)?.name || "Вся компания", row.categoryName || financeCategory(row.categoryId)?.name || "Перевод", financeAccount(row.accountId)?.name || "", row.counterparty || "", row.comment || "", row.type === "expense" ? -Number(row.amount || 0) : Number(row.amount || 0)])];
  const csv = csvRows.map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(";")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" }));
  link.download = `ashkana-finance-${$("#financeDateFrom").value}-${$("#financeDateTo").value}.csv`;
  link.click(); URL.revokeObjectURL(link.href);
}

async function exportTechnicalCards(event) {
  const kind = event?.currentTarget?.id === 'exportPreparationsButton' || document.querySelector('#menu-pane-preparations.active') ? 'preparations' : 'recipes';
  const button = document.getElementById(kind === 'preparations' ? 'exportPreparationsButton' : 'exportTechnicalCardsButton');
  const roots = kind === 'recipes' ? filteredRecipes() : filteredPreparations();
  const selected = new Map(roots.map(row=>[String(row.id),row]));
  const query = $("#recipeSearch").value.trim().toLowerCase();
  const ids = kind === 'recipes' ? recipes.filter(row=>{
    const root = selected.get(String(row.id)) || selected.get(String(row.parentId));
    return root && (!query || row.name.toLowerCase().includes(query)) && listMatches('recipe-list',{...row,_groupActive:root.is_active!==false&&row.is_active!==false});
  }).map(row=>row.id) : roots.map(row=>row.id);
  if (!ids.length) { showToast('По выбранным фильтрам нет позиций для экспорта'); return; }
  if (!serverMode) { showToast("Экспорт техкарт доступен на сервере"); return; }
  button.disabled = true;
  try {
    const {xlsx, filename} = await AshkanaApi.exportTechnicalCards({kind, ids});
    const bytes = Uint8Array.from(atob(xlsx), character => character.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const link = document.createElement("a");
    link.href = url; link.download = filename; link.click(); URL.revokeObjectURL(url);
    showToast("Техкарты выгружены");
  } catch (error) { showToast(error.message || "Не удалось выгрузить техкарты"); }
  finally { button.disabled = false; }
}

let technicalCardsPreviewRows = [];
let technicalCardsImportBusy = false;
let technicalCardsServerError = "";

async function openTechnicalCardsImport() {
  $("#technicalCardsImportFile").value = "";
  $("#technicalCardsImportFile").click();
}

async function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function cleanImportNumber(value) {
  if (value === null || value === undefined || value === '') return value;
  const number = Number(value);
  return Number.isFinite(number) ? Number(number.toPrecision(15)) : number;
}
function cleanImportRow(row) {
  for (const key of ['gross','net','yield','weight','price','pieceWeightGrams','netWeightGrams','limit','averageCost']) {
    if (key in row) row[key] = cleanImportNumber(row[key]);
  }
  return row;
}
function importCardKey(row) { return `${row.kind || "техкарта"}:${row.card.trim().toLocaleLowerCase("ru")}`; }
function importUnitFamily(unit) { return ({"кг":"mass","г":"mass","л":"volume","мл":"volume","шт":"count"})[unit]; }
function calculateImportYields() {
  technicalCardsPreviewRows.forEach(cleanImportRow);
  const groups = new Map();
  for (const row of technicalCardsPreviewRows) {
    const key = importCardKey(row);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  for (const rows of groups.values()) {
    if (!rows[0].autoYield) continue;
    let output = 0, complete = true;
    for (const row of rows) {
      if (row.netWeightGrams != null) {output += Number(row.netWeightGrams); continue;}
      const net = row.net === null || row.net === undefined || row.net === '' ? Number(row.gross) : Number(row.net);
      const ingredient = componentSourceByValue(row.ingredientId);
      const unit = row.unit || ingredient?.unit || 'кг';
      if (unit === 'шт') {
        const weight = Number(row.pieceWeightGrams || ingredient?.pieceWeightGrams);
        if (!Number.isFinite(weight) || weight <= 0) {complete = false; continue;}
        output += net * weight;
      } else output += net * 1000;
    }
    rows.forEach(row => {row.yield = complete && output > 0 ? cleanImportNumber(output / 1000) : null;});
  }
  document.querySelectorAll('#technicalCardsImportPreview [data-import-yield]').forEach(input => {
    const row = technicalCardsPreviewRows[Number(input.dataset.importYield)];
    if (row?.autoYield) input.value = row.yield ?? '';
  });
}
function technicalImportIssues() {
  calculateImportYields();
  const issues = new Set();
  for (const row of technicalCardsPreviewRows) {
    const ingredient = componentSourceByValue(row.ingredientId);
    if (!ingredient) issues.add("Сопоставьте все ингредиенты и полуфабрикаты со справочником.");
    else if (row.unit && (!importUnitFamily(row.unit) || importUnitFamily(row.unit) !== importUnitFamily(ingredient.unit))) issues.add(`«${row.ingredient}»: в файле ${row.unit}, в справочнике ${ingredient.unit}. Исправьте единицу и количество.`);
    if (!Number.isFinite(Number(row.gross)) || (row.net !== null && row.net !== undefined && row.net !== '' && (!Number.isFinite(Number(row.net)) || Number(row.net) <= 0 || Number(row.gross) < Number(row.net))) || Number(row.gross) <= 0) issues.add("Проверьте брутто и нетто: оба больше нуля, нетто не больше брутто.");
    if (row.netWeightGrams != null && (!Number.isFinite(Number(row.netWeightGrams)) || Number(row.netWeightGrams) <= 0)) issues.add("Нетто в килограммах должно быть больше нуля.");
    if (!row.station?.trim()) issues.add("Укажите цех для каждой карты.");
    if (!Number.isFinite(Number(row.yield)) || Number(row.yield) <= 0) issues.add(`«${row.card}»: для автоматического выхода укажите массу штучных ингредиентов или задайте выход вручную.`);
  }
  document.querySelectorAll('#technicalCardsImportPreview [data-import-yield]').forEach(input => {
    const row = technicalCardsPreviewRows[Number(input.dataset.importYield)];
    const invalid = !row || !Number.isFinite(Number(row.yield)) || Number(row.yield) <= 0;
    input.setAttribute('aria-invalid', String(invalid));
    input.setCustomValidity(invalid ? 'Укажите фактический выход готового продукта в килограммах' : '');
  });
  const error = $("#technicalCardsImportError");
  error.textContent = [...issues, technicalCardsServerError].filter(Boolean).join(" "); error.hidden = !error.textContent;
  $("#applyTechnicalCardsImport").disabled = technicalCardsImportBusy || !technicalCardsPreviewRows.length || issues.size > 0;
  return issues.size;
}
function renderTechnicalCardsImportPreview(rows) {
  rows.forEach(row => {
    row.autoYield = row.yield === null || row.yield === undefined || row.yield === "";
    if (!row.autoYield) row.yield = Number(row.yield) / 1000;
    const item = componentSourceByValue(row.ingredientId);
    if (row.unit === 'г') { row.gross /= 1000; if (row.net != null) row.net /= 1000; row.unit = 'кг'; }
    else if (row.unit === 'мл') { row.gross /= 1000; if (row.net != null) row.net /= 1000; row.unit = 'л'; }
    else if (!row.unit && item) {
      row.gross /= 1000;
      if (row.net != null) row.net /= 1000;
      row.unit = item.unit;
    }
    row.pieceWeightGrams ||= item?.pieceWeightGrams || null;
    const net = Number(row.net ?? row.gross);
    row.netWeightGrams ??= row.unit === 'шт' ? row.pieceWeightGrams > 0 ? net*row.pieceWeightGrams : null : net*1000;
    cleanImportRow(row);
  });
  technicalCardsPreviewRows = rows;
  calculateImportYields();
  technicalCardsServerError = "";
  const groups = new Map();
  rows.forEach((row, index) => {
    const key = importCardKey(row);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({row, index});
  });
  const options = selected => '<option value="">Выберите ингредиент или п/ф</option>' + ingredientOptions(selected);
  let html = `<p>${rows.length} строк состава · ${groups.size} карт. Повторы ингредиентов объединяются.</p><details class="catalog-disclosure"><summary>Как считаются нетто и выход</summary><p>Вес, нетто и выход указываются в килограммах. Для жидкостей по умолчанию 1 л = 1 кг; для штук укажите массу одной штуки в килограммах. Выход можно скорректировать.</p></details>`;
  for (const entries of groups.values()) {
    const {row: first, index: firstIndex} = entries[0];
    html += `<section class="import-card-review"><h3>${escapeHtml(first.card)} <small>${escapeHtml(first.kind)}</small></h3><div class="import-card-fields"><label>Цех<input data-import-station="${firstIndex}" value="${escapeHtml(first.station || "")}" required></label><label>Выход готового продукта, кг<input data-import-yield="${firstIndex}" type="number" min="0.001" step="0.001" value="${first.yield ?? ""}" placeholder="Автоматически по нетто"></label><button type="button" class="secondary-action" data-import-auto-yield="${firstIndex}">Рассчитать по нетто</button></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Ингредиент</th><th>Брутто</th><th>Нетто, кг</th></tr></thead><tbody>`;
    for (const {row, index} of entries) html += `<tr><td><select data-import-ingredient="${index}" aria-label="Ингредиент">${options(row.ingredientId)}</select><small>Из файла: ${escapeHtml(row.ingredient)}</small>${`<label data-import-piece-field="${index}" ${row.unit === 'шт' ? '' : 'hidden'}>Масса штуки, кг<input aria-label="Масса штуки" data-import-piece-weight="${index}" type="number" min="0" step="any" value="${row.pieceWeightGrams == null ? '' : row.pieceWeightGrams / 1000}"></label>`}</td><td><div class="composition-quantity"><input aria-label="Брутто" data-import-gross="${index}" type="number" min="0" step="any" value="${row.gross}"><select aria-label="Единица брутто" data-import-unit="${index}">${['кг','л','шт'].map(unit=>`<option ${unit === row.unit ? 'selected' : ''}>${unit}</option>`).join('')}</select></div></td><td><div class="composition-quantity"><input aria-label="Нетто в килограммах" data-import-net="${index}" type="number" min="0" step="0.001" value="${row.netWeightGrams == null ? '' : row.netWeightGrams / 1000}" placeholder="По брутто"><span>кг</span></div></td></tr>`;
    html += '</tbody></table></div></section>';
  }
  const container = $("#technicalCardsImportPreview");
  container.innerHTML = html;
  container.onclick = event => {
    const button = event.target.closest('[data-import-auto-yield]');
    if (!button) return;
    const key = importCardKey(rows[Number(button.dataset.importAutoYield)]);
    rows.filter(row => importCardKey(row) === key).forEach(row => {row.autoYield = true;});
    technicalCardsServerError = "";
    technicalImportIssues();
  };
  container.oninput = event => {
    technicalCardsServerError = "";
    const input = event.target;
    if (input.matches('[data-import-ingredient]')) {
      const source = rows[Number(input.dataset.importIngredient)];
      // Apply the same explicit mapping to equal names throughout this file.
      rows.filter(row => row.ingredient.trim().toLocaleLowerCase("ru") === source.ingredient.trim().toLocaleLowerCase("ru")).forEach(row => { row.ingredientId = input.value; });
      container.querySelectorAll('[data-import-ingredient]').forEach(select => { select.value = rows[Number(select.dataset.importIngredient)].ingredientId; });
    } else if (input.matches('[data-import-piece-weight]')) {
      const row = rows[Number(input.dataset.importPieceWeight)];
      row.pieceWeightGrams = input.value === '' ? null : Number(input.value) * 1000;
      row.netWeightGrams = row.pieceWeightGrams > 0 ? Number(row.net ?? row.gross)*row.pieceWeightGrams : null;
      container.querySelector(`[data-import-net="${Number(input.dataset.importPieceWeight)}"]`).value = row.netWeightGrams == null ? '' : cleanImportNumber(row.netWeightGrams / 1000);
    } else if (input.matches('[data-import-gross],[data-import-net],[data-import-unit]')) {
      const field = input.dataset.importGross !== undefined ? 'gross' : input.dataset.importNet !== undefined ? 'net' : 'unit';
      const index = Number(input.dataset.importGross ?? input.dataset.importNet ?? input.dataset.importUnit);
      const row = rows[index];
      if (field === 'net') {
        row.netWeightGrams = input.value === '' ? null : Number(input.value) * 1000;
        row.net = row.unit === 'шт' ? row.pieceWeightGrams > 0 && row.netWeightGrams != null ? row.netWeightGrams/row.pieceWeightGrams : row.gross : row.netWeightGrams / 1000;
      } else {
        row[field] = field === 'unit' ? input.value : input.value === '' ? null : Number(input.value);
        container.querySelector(`[data-import-piece-field="${index}"]`).hidden = row.unit !== 'шт';
        row.net = row.gross;
        row.netWeightGrams = row.unit === 'шт' ? row.pieceWeightGrams > 0 ? row.gross*row.pieceWeightGrams : null : row.gross * 1000;
        container.querySelector(`[data-import-net="${index}"]`).value = row.netWeightGrams == null ? '' : cleanImportNumber(row.netWeightGrams / 1000);
      }
    } else if (input.matches('[data-import-station],[data-import-yield]')) {
      const index = Number(input.dataset.importStation ?? input.dataset.importYield);
      const key = importCardKey(rows[index]);
      rows.filter(row => importCardKey(row) === key).forEach(row => {
        if (input.dataset.importStation !== undefined) row.station = input.value;
        else {row.autoYield = input.value === ""; row.yield = input.value === "" ? null : Number(input.value);}
      });
    }
    technicalImportIssues();
  };
  technicalImportIssues();
}

async function applyTechnicalCardsImport() {
  if (technicalCardsImportBusy || technicalImportIssues()) return;
  technicalCardsImportBusy = true;
  technicalCardsServerError = "";
  technicalImportIssues();
  try {
    const response = await AshkanaApi.importTechnicalCardsApply({ items: technicalCardsPreviewRows.map(row => ({...row, yield: row.yield == null ? null : Number(row.yield) * 1000})) });
    hydrateServerWorkspace(await AshkanaApi.workspace());
    showToast(`Импортировано карт: ${response.results.length}`);
    $("#closeTechnicalCardsImportCancel").click();
    switchMenuPage(technicalCardsPreviewRows.every(row => row.kind === "полуфабрикат") ? "preparations" : "recipes");
    renderAll();
  } catch (error) {
    technicalCardsServerError = error.message || "Не удалось применить импорт";
    showToast(technicalCardsServerError);
    $("#technicalCardsImportError").scrollIntoView({block:"nearest", behavior:"smooth"});
  } finally {
    technicalCardsImportBusy = false;
    technicalImportIssues();
  }
}

function exportIngredientsCsv() {
  const url = URL.createObjectURL(new Blob([IngredientsList.csvText()], {type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url; link.download = 'ingredients.csv'; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

async function importIngredientsCsv(file) {
  const text = await file.text();
  let lines;
  for (const delim of [";", ","]) {
    try { lines = csvParse(text, delim); } catch (_) { continue; }
    if (lines.length > 1 && lines[0].length > 1 && lines[0].some(c => /наимен|название|ингредиент|name/i.test(c))) break;
  }
  if (!lines || lines.length < 2) throw new Error("Не найдены данные в CSV");
  const header = lines[0].map(c => c.trim().toLowerCase());
  const idx = {};
  header.forEach((h, i) => {
    if (/наимен|название|ингредиент|name/.test(h)) idx.name = i;
    else if (/категори/.test(h)) idx.category = i;
    else if (/цена за|единица цены|price unit/.test(h)) idx.priceUnit = i;
    else if (/ед\.|единица|unit/.test(h)) idx.unit = i;
    else if (/штрих|barcode/.test(h)) idx.barcode = i;
    else if (/лимит/.test(h)) idx.limit = i;
    else if (/себесто|cost|cena/.test(h)) idx.cost = i;
    else if (/потери варки/.test(h)) idx.boil = i;
    else if (/потери жарки/.test(h)) idx.fry = i;
    else if (/потери выпекания/.test(h)) idx.bake = i;
    else if (/потери очистки/.test(h)) idx.clean = i;
    else if (/масса штуки/.test(h)) { idx.pieceWeight = i; idx.pieceWeightUnit = /(?:кг|kg)/.test(h) ? 'кг' : 'г'; }
  });
  if (idx.name === undefined) throw new Error("Не найден столбец «Наименование»");
  const parsed = [];
  const number = (value, label) => {
    const result = Number(String(value || "0").replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(result) || result < 0) throw new Error(`Некорректное число: ${label}`);
    return cleanImportNumber(result);
  };
  const names = new Set();
  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i];
    if (!cells.some(c => c.trim())) continue;
    const name = String(cells[idx.name] || "").trim();
    if (!name) continue;
    const existing = ingredients.find(item => item.name.trim().toLocaleLowerCase("ru") === name.toLocaleLowerCase("ru"));
    const payload = {
      id: existing?.id || ingredientIdFromName(name),
      name,
      category: (idx.category !== undefined ? String(cells[idx.category] || "").trim() : "") || "Без категории",
      unit: (idx.unit !== undefined ? String(cells[idx.unit] || "").trim() : "") || "кг",
      barcode: idx.barcode !== undefined ? String(cells[idx.barcode] || "").trim() : "",
      limit: idx.limit === undefined ? existing?.limit || 0 : number(cells[idx.limit], "Лимит"),
      averageCost: idx.cost === undefined ? existing?.averageCost || 0 : number(cells[idx.cost], "Себестоимость"),
      losses: Object.fromEntries(["boil", "fry", "bake", "clean"].map(key => [key, idx[key] === undefined ? existing?.losses?.[key] || 0 : number(cells[idx[key]], "Потери")])),
    };
    const inputUnit = payload.unit;
    if (['г','мл'].includes(inputUnit)) {
      payload.unit = inputUnit === 'г' ? 'кг' : 'л';
      if (idx.limit !== undefined) payload.limit /= 1000;
      if (idx.cost !== undefined && idx.priceUnit === undefined) payload.averageCost *= 1000;
    }
    if (idx.priceUnit !== undefined && idx.cost !== undefined) {
      const priceUnit = String(cells[idx.priceUnit] || '').trim();
      const stockUnit = ({'г':'кг','мл':'л'})[priceUnit] || priceUnit;
      if (stockUnit !== payload.unit) throw new Error(`Строка ${i+1}: единица цены не соответствует ингредиенту`);
      if (['г','мл'].includes(priceUnit)) payload.averageCost *= 1000;
    }
    payload.pieceWeightGrams = idx.pieceWeight === undefined ? existing?.pieceWeightGrams || 0 : number(cells[idx.pieceWeight], 'Масса штуки') * (idx.pieceWeightUnit === 'кг' ? 1000 : 1);
    if (!["кг", "л", "шт"].includes(payload.unit)) throw new Error(`Строка ${i + 1}: неизвестная единица измерения`);
    const key = name.toLocaleLowerCase("ru");
    if (names.has(key)) throw new Error(`Повторяется ингредиент: ${name}`);
    names.add(key);
    parsed.push(cleanImportRow(payload));
  }
  if (!parsed.length || parsed.length > 500) throw new Error("Импортируйте от 1 до 500 ингредиентов");
  if (serverMode) {
    if (!await runServerAction("ingredient.import", {items: parsed, updateExisting: true})) return;
  } else parsed.forEach(runLocalIngredientUpsert);
  showToast(`Импортировано ингредиентов: ${parsed.length}`);
  renderAll();
}

function csvParse(text, delim) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < text.length && text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delim) { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (ch === "\r") {}
    else field += ch;
  }
  if (inQuotes) throw new Error("В CSV не закрыты кавычки");
  row.push(field); rows.push(row);
  return rows;
}

function runLocalIngredientUpsert(payload) {
  let existing = ingredientById(payload.id);
  if (!existing) {
    existing = {id: payload.id, stock: 0, averageCost: 0};
    ingredients.push(existing);
  }
  Object.assign(existing, {
    name: payload.name, category: payload.category, unit: payload.unit,
    barcode: payload.barcode, limit: payload.limit, averageCost: payload.averageCost,
    losses: payload.losses, pieceWeightGrams:payload.pieceWeightGrams,
  });
  saveIngredients();
}

function openRecipe(recipeId) {
  const recipe = recipes.find((entry) => entry.id === recipeId);
  if (!recipe) return;
  currentRecipeId = recipeId;
  const cost = recipeCost(recipe);
  $("#drawerRecipeName").textContent = recipe.name;
  renderRecipeImportNotes("#drawerRecipeImportNotes", recipe);
  $("#drawerSalePrice").textContent = money(recipe.price);
  $("#drawerCost").textContent = money(cost);
  $("#drawerFoodCost").textContent = `${decimal(foodCost(recipe))}%`;
  $("#drawerYield").textContent = `${decimal(recipe.yield / 1000, 3)} ${recipe.yieldUnit === "л" ? "л" : "кг"}`;
  $("#drawerTotalCost").textContent = money(cost);
  $("#compositionTable").innerHTML = recipe.components.map((component) => {
    const ingredient = componentSource(component);
    const scale = compositionScale(ingredient);
    const measure = compositionMeasure(ingredient);
    const netScale = compositionScale(ingredient,true);
    const netMeasure = compositionMeasure(ingredient,true);
    const net = CatalogUnits.netWeight(component,ingredient);
    return `<tr><td><strong>${escapeHtml(ingredient?.name || "Не найден")}</strong><small>${component.preparationId != null ? "П/Ф · " : ""}${money(CatalogUnits.price(ingredient?.averageCost || 0,ingredient?.unit || "кг"))} / ${CatalogUnits.label(ingredient?.unit || "кг")}</small></td><td>${decimal(component.gross / scale, 3)} ${measure}</td><td>${net == null ? "Не задано" : `${decimal(net/netScale,3)} ${netMeasure}`}</td><td><strong>${money(componentCost(component))}</strong></td></tr>`;
  }).join("");
  $("#recipeDrawer").classList.remove("hidden");
}

function renderRecipeImportNotes(selector, recipe) {
  const target = $(selector);
  const notes = Array.isArray(recipe?.importReviewNotes) ? recipe.importReviewNotes : [];
  target.hidden = !notes.length;
  target.innerHTML = notes.length ? `<details class="catalog-form-section"><summary>Временная техкарта · проверить ${notes.length} замечаний</summary><ul>${notes.map((note) => `<li>${escapeHtml(String(note))}</li>`).join("")}</ul></details>` : "";
}

function ingredientOptions(selectedId, excludePreparationId = null) {
  return '<optgroup label="Ингредиенты">' + ingredients.map(ingredient=>`<option value="${escapeHtml(ingredient.id)}" ${String(ingredient.id)===String(selectedId)?'selected':''}>${escapeHtml(ingredient.name)}</option>`).join('') + '</optgroup>' +
    '<optgroup label="Полуфабрикаты">' + preparations.filter(row=>String(row.id)!==String(excludePreparationId)).map(row=>`<option value="${escapeHtml('preparation:'+row.id)}" ${'preparation:'+row.id===String(selectedId)?'selected':''}>П/Ф · ${escapeHtml(row.name)}</option>`).join('') + '</optgroup>';
}

const cookingMethods = {none:'Без обработки',clean:'Очистка',boil:'Варка',fry:'Жарка',bake:'Запекание'};
// Keep the original precision until the displayed quantity is edited.
function compositionQuantityAttributes(value) {
  const displayed = value == null ? '' : Number(Number(value).toFixed(6));
  return `value="${displayed}" data-quantity-display="${displayed}" data-quantity-raw="${value ?? ''}"`;
}
function compositionScale(item, net = false) {
  const unit = item?.unit || 'кг';
  if (['кг', 'г', 'л', 'мл'].includes(unit) || (net && unit === 'шт')) return 1000;
  if (!net && unit === 'шт') return 1000;
  return 1;
}
function compositionMeasure(item, net = false) {
  const unit = item?.unit || 'кг';
  if (net && unit === 'шт') return 'кг';
  return CatalogUnits.label(unit);
}
function compositionQuantityValue(input) {
  return input.value === input.dataset.quantityDisplay ? input.dataset.quantityRaw : input.value;
}
function setCompositionQuantity(input, value) {
  input.value = value == null ? '' : Number(Number(value).toFixed(6));
  input.dataset.quantityDisplay = input.value;
  input.dataset.quantityRaw = value ?? '';
}
function compositionRows(components, preparation = false) {
  const prefix = preparation ? 'preparation-component' : 'component';
  return `<div class="component-editor-head"><span>Ингредиент / п/ф</span>${preparation ? '<span>Обработка</span>' : ''}<span>Брутто</span><span>Нетто</span><span>Себестоимость</span><span></span></div>` + components.map((component,index) => {
    const item = componentSource(component);
    const scale = compositionScale(item);
    const netScale = compositionScale(item, true);
    const measure = compositionMeasure(item);
    const netMeasure = compositionMeasure(item, true);
    const net = CatalogUnits.netWeight(component,item);
    const selection = componentSelectionValue(component) || '';
    return `<div class="component-editor-row ${preparation ? 'preparation-component-row' : ''}" data-method="${escapeHtml(component.method || 'none')}" data-component-index="${index}" data-preparation-component-index="${index}" data-scale="${scale}" data-gross-scale="${scale}" data-net-scale="${netScale}" data-piece-weight="${component.pieceWeightGrams || item?.pieceWeightGrams || 0}"><select class="${prefix}-ingredient">${selection ? '' : '<option value="" selected disabled>Выберите ингредиент</option>'}${ingredientOptions(selection, preparation ? editingPreparationId : null)}</select>${preparation ? `<select class="component-method" aria-label="Метод обработки">${Object.entries(cookingMethods).map(([key,label])=>`<option value="${key}" ${key === (component.method || 'none') ? 'selected' : ''}>${label}</option>`).join('')}</select>` : ''}<div class="composition-quantity"><input class="${prefix}-gross" aria-label="Брутто" type="number" min="0" step="any" ${compositionQuantityAttributes(Number(component.gross || 0)/scale)}><span>${measure}</span></div><div class="composition-quantity"><input class="${prefix}-net" aria-label="Нетто" type="number" min="0" step="any" ${compositionQuantityAttributes(net == null ? null : net/netScale)} placeholder="Нетто"><span>${netMeasure}</span></div><span class="component-cost">${money(componentCost(component))}</span><button class="remove-component icon-button danger-button" data-remove-preparation-component="${index}" type="button" aria-label="Удалить ингредиент">${uiIcon('close')}</button></div>`;
  }).join('');
}
function readComposition(editor, preparation = false) {
  const prefix = preparation ? 'preparation-component' : 'component';
  return [...document.querySelectorAll(`${editor} .component-editor-row`)].map(row => {
    const item = componentSourceByValue(row.querySelector(`.${prefix}-ingredient`).value);
    const gross = Number(compositionQuantityValue(row.querySelector(`.${prefix}-gross`)) || 0) * compositionScale(item);
    const massInput = row.querySelector(`.${prefix}-net`);
    const rawMass = compositionQuantityValue(massInput);
    const netWeightGrams = rawMass === '' ? CatalogUnits.netWeight({gross,net:gross},item) : Number(rawMass) * compositionScale(item,true);
    const weight = Number(row.dataset.pieceWeight || CatalogUnits.pieceWeight(item));
    const net = item?.unit === 'шт' ? weight > 0 && netWeightGrams != null ? netWeightGrams/weight*1000 : gross : netWeightGrams ?? gross;
    return {...(item?.preparationId != null ? {preparationId:item.preparationId} : {ingredientId:item?.id}), gross, net, ...(netWeightGrams != null ? {netWeightGrams} : {}), ...(weight > 0 ? {pieceWeightGrams:weight} : {}), method:row.querySelector('.component-method')?.value || row.dataset.method || 'none'};
  });
}
function updateCompositionInput(event, preparation = false) {
  const prefix = preparation ? 'preparation-component' : 'component';
  const row = event.target.closest('.component-editor-row');
  if (!row) return;
  const item = componentSourceByValue(row.querySelector(`.${prefix}-ingredient`).value);
  const grossInput = row.querySelector(`.${prefix}-gross`), netInput = row.querySelector(`.${prefix}-net`);
  if (event.target.matches(`.${prefix}-ingredient`)) {
    const previousGross = Number(compositionQuantityValue(grossInput) || 0) * Number(row.dataset.grossScale || 1);
    const previousNet = Number(compositionQuantityValue(netInput) || 0) * Number(row.dataset.netScale || 1);
    const grossScale = compositionScale(item), netScale = compositionScale(item,true);
    row.dataset.grossScale = grossScale;
    row.dataset.netScale = netScale;
    row.dataset.pieceWeight = CatalogUnits.pieceWeight(item);
    const measures = row.querySelectorAll('.composition-quantity > span');
    measures[0].textContent = compositionMeasure(item);
    measures[1].textContent = compositionMeasure(item,true);
    setCompositionQuantity(grossInput, previousGross/grossScale);
    setCompositionQuantity(netInput, previousNet/netScale);
  }
  const method = row.querySelector('.component-method')?.value || row.dataset.method || 'none';
  const loss = Number(item?.losses?.[method] || 0)/100;
  if (event.target === grossInput || event.target.matches('.component-method') || event.target.matches(`.${prefix}-ingredient`)) {
    const gross = Number(compositionQuantityValue(grossInput) || 0)*compositionScale(item);
    const mass = CatalogUnits.netWeight({gross,net:gross,pieceWeightGrams:Number(row.dataset.pieceWeight)},item);
    setCompositionQuantity(netInput, mass == null ? null : mass*(1-loss)/compositionScale(item,true));
  } else if (event.target === netInput && loss > 0) {
    const mass = Number(compositionQuantityValue(netInput) || 0)*compositionScale(item,true)/(1-loss);
    setCompositionQuantity(grossInput, item?.unit === 'шт' ? mass/(Number(row.dataset.pieceWeight) || CatalogUnits.pieceWeight(item) || 1) : mass/compositionScale(item));
  }
}
function renderRecipeComponentsEditor() {
  $('#recipeComponentsEditor').innerHTML = compositionRows(recipeDraftComponents);
  window.mountIngredientPickers($('#recipeComponentsEditor'));
  updateRecipeLiveCalculation();
}
function syncRecipeDraftFromEditor() { recipeDraftComponents = readComposition('#recipeComponentsEditor'); }
function calculateRecipeYield(components = recipeDraftComponents) {return CatalogUnits.output(components,(_,component)=>componentSource(component));}
function updateRecipeYieldControls() {
  const manual = $('#recipeYieldManual').checked;
  $('#recipeYieldInput').readOnly = !manual;
  $('#recipeYieldInput').setAttribute('aria-readonly', String(!manual));
  $('#recipeYieldHelp').textContent = manual
    ? 'Выход задан вручную. Для складского веса 1 л считается равным 1 кг.'
    : 'Выход считается по нетто компонентов. Для ингредиентов в штуках укажите массу одной штуки.';
}
function updateRecipeLiveCalculation(event) {
  if (event?.target) updateCompositionInput(event);
  if (document.querySelector('#recipeComponentsEditor .component-editor-row')) syncRecipeDraftFromEditor();
  const output = calculateRecipeYield();
  if (!$('#recipeYieldManual').checked) $('#recipeYieldInput').value = output == null ? '' : output / 1000;
  updateRecipeYieldControls();
  const price = Number($('#recipePriceInput').value || 0);
  const cost = recipeDraftComponents.reduce((sum, component) => sum + componentCost(component), 0);
  $('#recipeLiveCost').textContent = money(cost);
  $('#recipeLiveFoodCost').textContent = `${decimal(price ? cost/price*100 : 0)}%`;
  $('#recipeLiveMarkup').textContent = `${decimal(cost ? (price-cost)/cost*100 : 0)}%`;
  document.querySelectorAll('#recipeComponentsEditor .component-editor-row').forEach((row,index)=>{row.querySelector('.component-cost').textContent=money(componentCost(recipeDraftComponents[index]));});
}

function openRecipeForm(recipeId = null) {
  if (catalogSavesInProgress.has('recipe')) return;
  setCatalogSaveStatus('recipe', '');
  let recipe = recipes.find((entry) => entry.id === recipeId);
  if (recipe?.parentId) recipe = recipes.find(entry => String(entry.id) === String(recipe.parentId)) || recipe;
  editingRecipeId = recipe?.id || null;
  delete catalogNewIds.recipe;
  catalogEditRevisions.recipe = recipe?.editRevision || (recipe ? null : 'new');
  renderRecipeImportNotes("#recipeImportNotes", recipe);
  recipeCategories = normalizeScopedCategories(recipeCategories, recipes);
  $("#recipeCategoryInput").innerHTML = recipeCategories.length
    ? recipeCategories.map((category) => `<option value="${escapeHtml(category.name)}">${escapeHtml(category.name)}</option>`).join("")
    : '<option value="">Сначала создайте категорию</option>';
  $("#recipeCategoryInput").disabled = !recipeCategories.length;
  const stationNames = stationNamesWithLegacy();
  $("#recipeStationInput").innerHTML = stationNames.length
    ? stationNames.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("")
    : '<option value="">Сначала добавьте цех</option>';
  $("#recipeModalTitle").textContent = recipe ? "Редактировать техкарту" : "Новая техкарта";
  $("#recipeNameInput").value = recipe?.name || "";
  CatalogCover.open("recipe", recipe);
  const recipeCategory = recipeCategories.some((category) => category.name === recipe?.category)
    ? recipe.category
    : recipe ? "" : recipeCategories.find((category) => category.name === "Горячее")?.name || recipeCategories[0]?.name || "";
  $("#recipeCategoryInput").value = recipeCategory;
  $("#recipeStationInput").value = recipe ? recipeStation(recipe) : stationNames[0] || "";
  $("#recipePriceInput").value = recipe?.price || 0;
  $("#recipeYieldUnit").value = recipe?.yieldUnit === 'л' ? 'л' : 'кг';
  $("#recipeYieldManual").checked = Boolean(recipe?.yieldManual);
  $("#recipeYieldInput").value = recipe ? Number(recipe.yield || 0) / 1000 : "";
  updateRecipeYieldControls();
  recipeDraftComponents = recipe ? structuredClone(recipe.components) : [{ ingredientId: "", gross: 100, net: 100 }];
  $("#deleteRecipeButton").classList.toggle("hidden", !recipe);
  renderRecipeComponentsEditor();
  window.RecipeVariants.open(recipe);
  window.CatalogModifiers.open(recipe, { kind: "recipe", serverMode, modifierSets, ingredients, products });
  $("#recipeDrawer").classList.add("hidden");
  $("#recipeModal").classList.remove("hidden");
}

async function saveRecipeForm() {
  return withCatalogSave('recipe', saveRecipeFormContent);
}

async function saveRecipeFormContent() {
  if (!CatalogCover.ready("recipe")) return;
  if (await window.RecipeVariants.save()) return;
  const modifierData = window.CatalogModifiers.read();
  if (!modifierData) return;
  syncRecipeDraftFromEditor();
  if (recipeDraftComponents.some((component) => !componentSource(component))) { showToast("Выберите ингредиент в каждой строке состава"); return; }
  const name = $("#recipeNameInput").value.trim();
  const price = Math.max(0, Number($("#recipePriceInput").value || 0));
  const recipeYield = $('#recipeYieldManual').checked
    ? Number($('#recipeYieldInput').value) * 1000
    : calculateRecipeYield();
  const station = $("#recipeStationInput").value;
  const hasPaidModifier = modifierData.modifierSets.some(group => group.options.some(option => option.price > 0));
  if (!name || !station || (!price && !hasPaidModifier) || !recipeDraftComponents.length || !Number.isFinite(recipeYield) || recipeYield <= 0) {
    showToast("Заполните название, цех и цену или добавьте платный модификатор; проверьте состав и выход");
    return;
  }
  if (!recipeCategories.some((category) => category.name === $("#recipeCategoryInput").value)) {
    showToast("Выберите категорию из списка созданных категорий");
    return;
  }
  const existing = recipes.find((entry) => entry.id === editingRecipeId);
  const updated = {
    id: existing?.id || Math.max(500, ...recipes.map((entry) => Number(entry.id) || 0)) + 1,
    name,
    category: $("#recipeCategoryInput").value,
    station,
    price,
    yield: recipeYield,
    yieldUnit: $('#recipeYieldUnit').value,
    yieldManual: $('#recipeYieldManual').checked,
    ...CatalogCover.read("recipe"),
    components: recipeDraftComponents,
    ...modifierData
  };
  try { rawRecipeComponents(updated); } catch(error) { showToast(error.message); return; }
  if (serverMode) {
    const response = await runServerAction("recipe.upsert", updated);
    if (!response) return;
    $("#recipeModal").classList.add("hidden");
    switchMenuPage("recipes");
    if (!response.refreshFailed) showToast(existing ? "Техкарта обновлена, себестоимость пересчитана" : "Новая техкарта создана");
    return;
  }
  const { modifierSets: ignoredModifierSets, ...localUpdated } = updated;
  if (existing) Object.assign(existing, localUpdated);
  else recipes.push(localUpdated);
  window.CatalogModifiers.saveLocal(modifierData);
  saveRecipes();
  $("#recipeModal").classList.add("hidden");
  renderAll();
  showToast(existing ? "Техкарта обновлена, себестоимость пересчитана" : "Новая техкарта создана");
}

function openPreparationComposition(preparationId) {
  const preparation = preparationById(preparationId);
  if (!preparation) return;
  currentPreparationId = preparation.id;
  const cost = preparationCost(preparation);
  $('#preparationCompositionName').textContent = preparation.name;
  const outputUnit = preparation.yieldUnit === 'л' ? 'л' : 'кг';
  $('#preparationCompositionYield').textContent = `${decimal(Number(preparation.yield || 0) / 1000, 3)} ${outputUnit}`;
  $('#preparationCompositionCost').textContent = money(cost);
  $('#preparationCompositionUnitCost').textContent = money(Number(preparation.yield) > 0 ? cost / Number(preparation.yield) * 1000 : 0);
  $('#preparationCompositionUnitCostLabel').textContent = `Себестоимость 1 ${outputUnit}`;
  const components = Array.isArray(preparation.components) ? preparation.components : [];
  $('#preparationCompositionTable').innerHTML = components.length ? components.map(component => {
    const ingredient = componentSource(component);
    const unit = ingredient?.unit || 'кг';
    const scale = compositionScale(ingredient);
    const measure = compositionMeasure(ingredient);
    const netScale = compositionScale(ingredient,true);
    const netMeasure = compositionMeasure(ingredient,true);
    const net = CatalogUnits.netWeight(component,ingredient);
    return `<tr><td><strong>${escapeHtml(ingredient?.name || 'Ингредиент удалён')}</strong></td><td data-label="Брутто">${decimal(Number(component.gross || 0) / scale, 3)} ${measure}</td><td data-label="Нетто">${net == null ? "Не задано" : `${decimal(net/netScale,3)} ${netMeasure}`}</td><td data-label="Стоимость"><strong>${money(preparationIngredientCost(component))}</strong></td></tr>`;
  }).join('') : '<tr class="table-empty"><td colspan="4">Состав пока не заполнен</td></tr>';
  const usedBy = [...recipes,...preparations].filter(row=>(row.components||[]).some(component=>String(component.preparationId)===String(preparation.id)));
  $('#preparationCompositionUsedBy').textContent = usedBy.length ? usedBy.map(row=>row.name).join(', ') : 'Пока не входит в другие составы';
  $('#preparationCompositionProcess').textContent = preparation.process || '';
  $('#preparationCompositionProcessSection').hidden = !preparation.process;
  $('#preparationCompositionDrawer').classList.remove('hidden');
  $('#closePreparationComposition').focus();
}

function closePreparationComposition() {
  $('#preparationCompositionDrawer').classList.add('hidden');
  const trigger = Array.from(document.querySelectorAll('[data-preparation-compose]')).find(button => button.dataset.preparationCompose === String(currentPreparationId));
  trigger?.focus({preventScroll:true});
}

function preparationIngredientCost(component) {
  if (!componentSource(component)) return 0;
  return stockRecipeComponents({components:[component]}).reduce((sum,row)=>sum+row.gross/1000*catalogDisplayPrice(catalogStockUnitCost(row.ingredientId),stockEntityById(row.ingredientId)?.unit || 'кг'),0);
}

function renderPreparationComponentsEditor() {
  $('#preparationComponentsEditor').innerHTML = compositionRows(preparationDraftComponents,true);
  window.mountIngredientPickers($('#preparationComponentsEditor'));
  updatePreparationCalculation();
}
function syncPreparationDraftFromEditor() { preparationDraftComponents = readComposition('#preparationComponentsEditor',true); }
function updatePreparationYieldControls() {
  const manual = $('#preparationYieldManual').checked;
  $('#preparationYieldInput').readOnly = !manual;
  $('#preparationYieldInput').setAttribute('aria-readonly', String(!manual));
  $('#preparationYieldHelp').textContent = manual
    ? 'Выход задан вручную. Для складского веса 1 л считается равным 1 кг.'
    : 'Выход считается по нетто компонентов. Для ингредиентов в штуках укажите массу одной штуки.';
}
function updatePreparationCalculation(event) {
  if (event?.target) updateCompositionInput(event,true);
  if (document.querySelector('.preparation-component-row')) syncPreparationDraftFromEditor();
  const output = CatalogUnits.output(preparationDraftComponents,(_,component)=>componentSource(component));
  if (!$('#preparationYieldManual').checked) $('#preparationYieldInput').value=output == null ? '' : output / 1000;
  updatePreparationYieldControls();
  const outputWeight = Number($('#preparationYieldInput').value || 0);
  const unit = $('#preparationYieldUnit').value;
  const cost=preparationDraftComponents.reduce((sum,c)=>sum+preparationIngredientCost(c),0);
  $('#preparationNetWeight').textContent=output == null && !$('#preparationYieldManual').checked ? 'Укажите массу штуки в ингредиенте' : `${decimal(outputWeight,3)} ${unit}`;
  $('#preparationBatchCost').textContent=money(cost);
  $('#preparationUnitCost').textContent=money(outputWeight ? cost/outputWeight : 0);
  $('#preparationUnitCostLabel').textContent=`Себестоимость 1 ${unit}`;
  document.querySelectorAll('.preparation-component-row').forEach((row,index)=>{row.querySelector('.component-cost').textContent=money(preparationIngredientCost(preparationDraftComponents[index]));});
}

function openPreparationForm(preparationId = null) {
  if (catalogSavesInProgress.has('preparation')) return;
  setCatalogSaveStatus('preparation', '');
  $('#preparationCompositionDrawer').classList.add('hidden');
  if (!ingredients.length) {
    showToast("Сначала добавьте хотя бы один ингредиент");
    return;
  }
  const preparation = preparationById(preparationId);
  editingPreparationId = preparation?.id || null;
  delete catalogNewIds.preparation;
  catalogEditRevisions.preparation = preparation?.editRevision || (preparation ? null : 'new');
  const categories = [...new Set(["Заготовки кухни", "Холодный цех", "Соусы и заправки", "Выпечка", ...preparations.map((entry) => entry.category).filter(Boolean), "Без категории"] )];
  const stationNames = stationNamesWithLegacy();
  $("#preparationCategoryInput").innerHTML = categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  $("#preparationStationInput").innerHTML = stationNames.map((station) => `<option value="${escapeHtml(station)}">${escapeHtml(station)}</option>`).join("");
  $("#preparationModalTitle").textContent = preparation ? "Редактировать полуфабрикат" : "Новый полуфабрикат";
  $("#preparationNameInput").value = preparation?.name || "";
  CatalogCover.open("preparation", preparation);
  $("#preparationCategoryInput").value = preparation?.category || "Заготовки кухни";
  $("#preparationStationInput").value = preparation?.station || stationNames[0] || "";
  $("#preparationYieldUnit").value = preparation?.yieldUnit === 'л' ? 'л' : 'кг';
  $("#preparationYieldManual").checked = Boolean(preparation?.yieldManual);
  $("#preparationYieldInput").value = preparation ? Number(preparation.yield || 0) / 1000 : "";
  updatePreparationYieldControls();
  $("#preparationProcessInput").value = preparation?.process || "";
  $("#preparationUsedInInput").value = preparation?.usedIn || "";
  preparationDraftComponents = preparation?.components?.length
    ? structuredClone(preparation.components)
    : [{ ingredientId: "", gross: 1000, net: 1000 }];
  $("#deletePreparationButton").classList.toggle("hidden", !preparation);
  $("#savePreparationButton").textContent = "Сохранить";
  renderPreparationComponentsEditor();
  $("#preparationModal").classList.remove("hidden");
  setTimeout(() => $("#preparationNameInput").focus(), 20);
}

async function savePreparationForm() {
  return withCatalogSave('preparation', savePreparationFormContent);
}

async function savePreparationFormContent() {
  if (!CatalogCover.ready("preparation")) return;
  syncPreparationDraftFromEditor();
  if (preparationDraftComponents.some((component) => !componentSource(component))) { showToast("Выберите ингредиент в каждой строке состава"); return; }
  const name = $("#preparationNameInput").value.trim();
  const station = $("#preparationStationInput").value;
  const calculatedYield = CatalogUnits.output(preparationDraftComponents,(_,component)=>componentSource(component));
  const outputYield = $("#preparationYieldManual").checked ? Number($("#preparationYieldInput").value) * 1000 : calculatedYield;
  if (!name || !station || !Number.isFinite(outputYield) || outputYield <= 0 || !preparationDraftComponents.length) {
    showToast("Заполните название и цех; проверьте нетто и массу ингредиентов в штуках");
    return;
  }
  if (preparationDraftComponents.some((component) => component.net <= 0 || component.gross <= 0 || component.net > component.gross)) {
    showToast("Проверьте брутто и нетто: значения должны быть больше нуля, нетто не больше брутто");
    return;
  }
  const ingredientIds = preparationDraftComponents.map(componentSelectionValue);
  if (new Set(ingredientIds).size !== ingredientIds.length) {
    showToast("Один ингредиент нельзя добавлять в состав дважды");
    return;
  }
  const existing = preparationById(editingPreparationId);
  const updated = {
    id: existing?.id || `pf-${Date.now().toString(36)}`,
    name,
    category: $("#preparationCategoryInput").value,
    station,
    yield: outputYield,
    yieldUnit: $("#preparationYieldUnit").value,
    yieldManual: $("#preparationYieldManual").checked,
    process: $("#preparationProcessInput").value.trim(),
    usedIn: $("#preparationUsedInInput").value.trim(),
    ...CatalogCover.read("preparation"),
    components: preparationDraftComponents,
    cost: preparationDraftComponents.reduce((total, component) => total + preparationIngredientCost(component), 0)
  };
  try {
    CatalogComposition.flatten(updated,{ingredients,preparations:[...preparations.filter(row=>String(row.id)!==String(updated.id)),updated]},[String(updated.id)]);
  } catch(error) { showToast(error.message); return; }
  if (serverMode) {
    const response = await runServerAction("preparation.upsert", updated);
    if (!response) return;
    $("#preparationModal").classList.add("hidden");
    switchMenuPage("preparations");
    if (!response.refreshFailed) showToast(existing ? "Полуфабрикат обновлён" : "Полуфабрикат создан и сохранён в техкартах");
    return;
  }
  if (existing) Object.assign(existing, updated);
  else preparations.push(updated);
  savePreparations();
  $("#preparationModal").classList.add("hidden");
  renderAll();
  switchMenuPage("preparations");
  showToast(existing ? "Полуфабрикат обновлён" : "Полуфабрикат создан и сохранён в техкартах");
}

function openIngredientForm(ingredientId = null) {
  if(catalogSavesInProgress.has("ingredient"))return;
  setCatalogSaveStatus("ingredient", "");
  const ingredient = ingredientById(ingredientId);
  editingIngredientId = ingredient?.id || null;
  delete catalogNewIds.ingredient;
  catalogEditRevisions.ingredient=ingredient?.editRevision || (ingredient?null:'new');
  populateBranchSelect($("#ingredientWarehouseInput"));
  $("#ingredientWarehouseInput").value = pendingOwnerObjectScope || branches[0]?.id;
  ingredientCategories = normalizeIngredientCategories(ingredientCategories);
  const categories = [...ingredientCategories];
  if (!categories.includes("Без категории")) categories.push("Без категории");
  $("#ingredientCategoryInput").innerHTML = categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  $("#ingredientModalTitle").textContent = ingredient ? "Редактировать ингредиент" : "Новый ингредиент";
  $("#ingredientNameInput").value = ingredient?.name || "";
  CatalogCover.open("ingredient", ingredient);
  $("#ingredientBarcodeInput").value = ingredient?.barcode || "";
  $("#ingredientCategoryInput").value = ingredient?.category || categories[0];
  $("#ingredientUnitInput").value = catalogDisplayUnit(ingredient?.unit || "кг");
  $("#ingredientUnitInput").disabled = false;
  $("#ingredientLimitInput").value = catalogDisplayQuantity(Number(ingredient?.limit || 0),ingredient?.unit || "кг");
  $("#ingredientPieceWeightInput").value = ingredient?.pieceWeightGrams ? Number(ingredient.pieceWeightGrams) / 1000 : "";
  $("#lossBoilInput").value = ingredient?.losses?.boil || 0;
  $("#lossFryInput").value = ingredient?.losses?.fry || 0;
  $("#lossBakeInput").value = ingredient?.losses?.bake || 0;
  $("#lossCleanInput").value = ingredient?.losses?.clean || 0;
  const ingredientDetails = $("#ingredientModal .catalog-disclosure");
  if (ingredientDetails) ingredientDetails.open = Boolean(ingredient && Object.values(ingredient.losses || {}).some((value) => Number(value) !== 0));
  $("#ingredientStockInput").value = 0;
  $("#ingredientCostInput").value = 0;
  $("#ingredientOpeningBlock").classList.toggle("hidden", Boolean(ingredient) || serverMode);
  $("#editIngredientStockNote").classList.toggle("hidden", !ingredient && !serverMode);
  if (serverMode) $("#editIngredientStockNote p").textContent = "Ингредиент создаётся с нулевым остатком. Фактическое количество появляется только через приёмку поставки или проведённую инвентаризацию точки.";
  $("#deleteIngredientButton").classList.toggle("hidden", !ingredient);
  $("#saveIngredientButton").textContent = "Сохранить";
  updateIngredientOpeningTotal();
  $("#ingredientModal").classList.remove("hidden");
  setTimeout(() => $("#ingredientNameInput").focus(), 20);
}

function updateIngredientOpeningTotal() {
  const unit = $('#ingredientUnitInput').value;
  $('#ingredientPieceWeightField').hidden = unit !== 'шт';
  const displayUnit = unit;
  $('#ingredientStockInput').closest('label').querySelector('span').textContent = `Количество, ${displayUnit}`;
  $('#ingredientCostInput').closest('label').querySelector('span').textContent = `Цена за 1 ${unit}`;
  $('#ingredientLimitInput').closest('label').querySelector('span').textContent = `Лимит остатка, ${displayUnit}`;
  $('#ingredientStockInput').setAttribute('aria-label', `Количество, ${displayUnit}`);
  $('#ingredientCostInput').setAttribute('aria-label', `Цена за 1 ${unit}`);
  $('#ingredientLimitInput').setAttribute('aria-label', `Лимит остатка, ${displayUnit}`);
  $('#ingredientOpeningBlock .catalog-field-help').textContent = `Количество в ${displayUnit}, цена за 1 ${unit}. После сохранения будет создано складское поступление.`;
  const stock = Math.max(0, Number($("#ingredientStockInput").value || 0));
  const cost = Math.max(0, Number($("#ingredientCostInput").value || 0));
  $("#ingredientOpeningTotal").textContent = money(stock * cost);
}

function catalogUnitChangeReason(item,unit) {
  if(!item||catalogDisplayUnit(item.unit)===unit)return '';
  const identity=String(item.id);
  const used=branches.some(branch=>branchStock(branch.id,identity)>1e-9)||logisticsUsesCatalogItem(identity)||
    [...recipes,...preparations].some(row=>(row.components||[]).some(component=>String(component.ingredientId)===identity))||
    modifierSets.some(group=>(group.options||[]).some(option=>String(option.sourceId)===identity))||
    getSales().some(sale=>(sale.items||[]).some(row=>String(row.id)===identity||(row.ingredientAllocations||[]).some(allocation=>String(allocation.itemId)===identity)));
  return used?'Нельзя менять единицу измерения позиции с остатками, составами или историей. Создайте новую позицию с нужной единицей.':'';
}
function recalculateIngredientLosses(ingredient,losses) {
  for(const row of [...recipes,...preparations])for(const component of row.components||[]){
    const method=component.method;
    if(String(component.ingredientId)===String(ingredient.id)&&Object.hasOwn(losses,method)&&Number(ingredient.losses?.[method]||0)!==Number(losses[method])){
      component.gross=Number(component.net??component.gross)/(1-Number(losses[method])/100);
    }
  }
}
function ingredientIdFromName(name) {
  const normalized = name.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 24) || "ingredient";
  let id = normalized;
  let suffix = 2;
  while (ingredientById(id)) id = `${normalized}-${suffix++}`;
  return id;
}

function supplyPackageFor(item, key) {
  const unit = item?.unit || "шт";
  if (!key || key === "base") return { name: catalogDisplayUnit(unit), unit, quantity: 1 / CatalogUnits.factor(unit), base: true };
  const pack = (logisticsState.packings || []).find((row) => String(row.id) === String(key));
  return pack && pack.unit === item?.unit && Number(pack.quantity) > 0 ? { ...pack, base: false } : { name: item?.unit || "шт", unit: item?.unit || "шт", quantity: 1, base: true };
}

function renderPackings() {
  const rows = logisticsState.packings || [];
  $("#packingsTable").innerHTML = rows.map((pack) => `<tr><td><strong>${escapeHtml(pack.name)}</strong></td><td>${escapeHtml(catalogDisplayUnit(pack.unit))}</td><td>${decimal(catalogDisplayQuantity(pack.quantity, pack.unit), 3)} ${escapeHtml(catalogDisplayUnit(pack.unit))}</td><td><div class="table-actions"><button class="secondary-action" type="button" data-edit-packing="${escapeHtml(pack.id)}">Изменить</button><button class="danger-button" type="button" data-delete-packing="${escapeHtml(pack.id)}">Удалить</button></div></td></tr>`).join("");
  $("#packingsEmpty").classList.toggle("hidden", rows.length > 0);
}

function openPackingForm(id = "") {
  const packing = (logisticsState.packings || []).find((row) => String(row.id) === String(id));
  editingPackingId = packing?.id || null;
  $("#packingModalTitle").textContent = packing ? "Изменить фасовку" : "Новая фасовка";
  $("#packingNameInput").value = packing?.name || "";
  $("#packingUnitInput").value = packing ? catalogDisplayUnit(packing.unit) : "шт";
  $("#packingQuantityInput").value = packing ? catalogDisplayQuantity(packing.quantity, packing.unit) : 1;
  $("#packingModal").classList.remove("hidden");
  $("#packingNameInput").focus();
}

async function deletePacking(id) {
  const packing = (logisticsState.packings || []).find((row) => String(row.id) === String(id));
  if (!packing || !window.confirm(`Удалить фасовку «${packing.name}»?`)) return;
  if (serverMode) {
    const response = await runServerAction("packing.delete", { id: packing.id });
    if (!response) return;
  } else {
    logisticsState.packings = (logisticsState.packings || []).filter((row) => String(row.id) !== String(id));
    saveLogisticsState();
  }
  renderPackings();
  showToast("Фасовка удалена");
}

async function savePacking() {
  const name = $("#packingNameInput").value.trim();
  const unit = $("#packingUnitInput").value;
  const quantity = Number($("#packingQuantityInput").value);
  if (!name || !Number.isFinite(quantity) || quantity <= 0) { showToast("Укажите название фасовки и количество больше нуля"); return; }
  const payload = { id: editingPackingId, name, unit, quantity };
  if (serverMode) {
    const response = await runServerAction("packing.upsert", payload);
    if (!response) return;
  } else {
    const row = (logisticsState.packings ||= []).find((entry) => String(entry.id) === String(editingPackingId));
    if (row) Object.assign(row, { name, unit, quantity });
    else logisticsState.packings.unshift({ id: `packing-${Date.now()}`, name, unit, quantity });
    saveLogisticsState();
  }
  editingPackingId = null;
  $("#packingModal").classList.add("hidden");
  renderPackings();
  showToast("Фасовка сохранена");
}

async function saveIngredientForm() {
  return withCatalogSave("ingredient",saveIngredientFormContent);
}

async function saveIngredientFormContent() {
  if (!CatalogCover.ready("ingredient")) return;
  const name = $("#ingredientNameInput").value.trim();
  if (!name) {
    showToast("Введите название ингредиента");
    return;
  }
  const losses=Object.fromEntries([['boil','lossBoilInput'],['fry','lossFryInput'],['bake','lossBakeInput'],['clean','lossCleanInput']].map(([key,id])=>[key,Number($('#'+id).value||0)]));
  if(['lossBoilInput','lossFryInput','lossBakeInput','lossCleanInput'].some(id=>$('#'+id).validity.badInput)||Object.values(losses).some(value=>!Number.isFinite(value)||value<0||value>99)){showToast('Укажите потери от 0 до 99%');setCatalogSaveStatus('ingredient','Укажите потери от 0 до 99%');return;}
  const existing = ingredientById(editingIngredientId);
  const unitReason=catalogUnitChangeReason(existing,$('#ingredientUnitInput').value);
  if(unitReason){showToast(unitReason);return;}
  const selectedUnit=$('#ingredientUnitInput').value;
  const unit=existing && catalogDisplayUnit(existing.unit)===selectedUnit ? existing.unit : selectedUnit;
  const details = {
    name,
    category: $("#ingredientCategoryInput").value,
    ...CatalogCover.read("ingredient"),
    barcode: $("#ingredientBarcodeInput").value.trim(),
    unit,
    pieceWeightGrams: Math.max(0, Number($("#ingredientPieceWeightInput").value || 0) * 1000),
    limit: catalogStoredQuantity(Math.max(0, Number($("#ingredientLimitInput").value || 0)),unit),
    losses
  };

  if (serverMode) {
    const averageCost = Number(existing?.averageCost || 0);
    const response = await runServerAction("ingredient.upsert", {
      id: existing?.id || ingredientIdFromName(name),
      ...details,
      averageCost
    });
    if (!response) return;
    $("#ingredientModal").classList.add("hidden");
    switchMenuPage("ingredients");
    showToast(existing ? "Ингредиент обновлён" : "Ингредиент создан и доступен в техкартах и заказах");
    return;
  }

  if (existing) {
    recalculateIngredientLosses(existing,details.losses);
    Object.assign(existing, details);
    saveRecipes();savePreparations();
  } else {
    const stock = Math.max(0, Number($("#ingredientStockInput").value || 0));
    const averageCost = Math.max(0, Number($("#ingredientCostInput").value || 0));
    const branchId = currentSession.branchId || pendingOwnerObjectScope || branches[0]?.id || "";
    if (stock > 0 && !ensureBranchStockUnlocked(branchId)) return;
    const ingredient = { id: ingredientIdFromName(name), ...details, stock: 0, averageCost };
    ingredients.push(ingredient);
    if (stock > 0) {
      logisticsState.branchStocks[branchId] ||= {};
      logisticsState.branchCosts[branchId] ||= {};
      logisticsState.branchStocks[branchId][ingredient.id] = stock;
      logisticsState.branchCosts[branchId][ingredient.id] = averageCost;
      saveLogisticsState();
    }
  }
  saveIngredients();
  $("#ingredientModal").classList.add("hidden");
  renderAll();
  switchMenuPage("ingredients");
  showToast(existing ? "Ингредиент обновлён" : "Ингредиент создан и доступен в техкартах и заказах");
}

function productById(id) { return products.find((product) => String(product.id) === String(id)); }

let productPhotoDraft = "";
let productPhotoToken = 0, productPhotoBusy = false, productSaveInProgress = false;
let deferredProductForm = null;
function setProductPhotoLoading(busy) {
  productPhotoBusy = busy;
  CatalogCover.loading($('#productCoverPreview'),$('#productPhotoStatus'),busy,'Сжимаем фото…');
}

function openProductForm(productId = null) {
  if(productSaveInProgress){if($('#productModal').classList.contains('hidden'))deferredProductForm={id:productId};return;}
  const product = productById(productId);
  editingProductId = product?.id || null;
  delete catalogNewIds.product;
  catalogEditRevisions.product=product?.editRevision || (product?null:'new');
  populateBranchSelect($("#productWarehouseInput"));
  $("#productWarehouseInput").value = pendingOwnerObjectScope || branches[0]?.id;
  productCategories = normalizeScopedCategories(productCategories, products);
  const categories = productCategories.map((category) => category.name);
  $("#productCategoryInput").innerHTML = categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  $("#productModalTitle").textContent = product ? "Редактировать товар" : "Новый товар";
  $("#productNameInput").value = product?.name || "";
  $("#productCategoryInput").value = categories.includes(product?.category) ? product.category : product ? "" : categories[0] || "";
  $("#productCategoryOptions").innerHTML = categories.map(category => `<option value="${escapeHtml(category)}"></option>`).join("");
  $("#productCategorySearch").value = $("#productCategoryInput").value;
  $("#productCategoryHint").textContent = "";
  $("#productBarcodeInput").value = product?.barcode || "";
  $("#productUnitInput").value = catalogDisplayUnit(product?.unit || "шт");
  productPhotoToken++; setProductPhotoLoading(false);
  productPhotoDraft = product?.image || "";
  $("#productPhotoInput").value = "";
  $("#productColorInput").value = product?.color || "#5b8fbd";
  $("#productMarkupInput").value = product?.markup || 0;
  renderProductCover();
  $("#productCostInput").value = catalogDisplayPrice(product?.averageCost || 0,product?.unit || "шт");
  $("#productPriceInput").value = catalogDisplayPrice(product?.price || 0,product?.unit || "шт");
  $("#productStockInput").value = catalogDisplayQuantity(product?.stock || 0,product?.unit || "шт");
  $("#productLimitInput").value = catalogDisplayQuantity(product?.limit || 0,product?.unit || "шт");
  $("#productWeightedInput").checked = Boolean(product?.weighted);
  $("#productNoDiscountInput").checked = Boolean(product?.noDiscount);
  $("#productCostInput").disabled = Boolean(product) || serverMode;
  $("#productStockInput").disabled = Boolean(product);
  $("#productWarehouseInput").disabled = Boolean(product);
  $("#productOpeningBlock").classList.toggle("hidden", Boolean(product) || serverMode);
  $("#editProductStockNote").classList.toggle("hidden", !product && !serverMode);
  if (serverMode) $("#editProductStockNote p").textContent = "Товар создаётся с нулевым остатком и без закупочной цены. Они появляются только после приёмки поставки или проведённой инвентаризации точки.";
  $("#deleteProductButton").classList.toggle("hidden", !product);
  $("#saveProductButton").textContent = "Сохранить";
  window.ProductVariants.open(product);
  window.CatalogModifiers.open(product, { kind: "product", serverMode, modifierSets, ingredients, products });
  updateProductCalculation();
  $("#productModal").classList.remove("hidden");
  setTimeout(() => $("#productNameInput").focus(), 20);
}

function updateProductCalculation() {
  const cost = Math.max(0, Number($("#productCostInput").value || 0));
  const price = Math.max(0, Number($("#productPriceInput").value || 0));
  const stock = Math.max(0, Number($("#productStockInput").value || 0));
  if (cost > 0) $("#productMarkupInput").value = Math.round((price - cost) / cost * 10000) / 100;
  $("#productMarkupValue").textContent = cost > 0 ? "Цена = себестоимость + наценка" : "Себестоимость появится после поставки. Пока укажите цену вручную.";
  $("#productOpeningTotal").textContent = money(stock * cost);
}

function productIdFromName(name) {
  const base = `product-${name.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 20) || "item"}`;
  let id = base;
  let suffix = 2;
  while (productById(id)) id = `${base}-${suffix++}`;
  return id;
}

async function ensureProductCategory() {
  const name = $("#productCategorySearch").value.trim();
  if (!name || name.length > 80) { showToast("Введите название категории от 1 до 80 символов"); return false; }
  let category = productCategories.find(item => item.name.toLocaleLowerCase("ru") === name.toLocaleLowerCase("ru"));
  if (!category && name !== "Без категории") {
    if (serverMode) {
      if (!await runServerAction("category.upsert", {kind: "menu", originalName: null, name, color: "#5b8fbd"})) return false;
    } else { productCategories.push({name, color: "#5b8fbd"}); menuCategories = mergeMenuCategoryRegistries(recipeCategories, productCategories); saveCategoryRegistries(); }
    category = productCategories.find(item => item.name === name);
  }
  const selected = category?.name || name;
  const select = $("#productCategoryInput");
  if (![...select.options].some(option => option.value === selected)) select.add(new Option(selected, selected));
  select.value = selected;
  $("#productCategorySearch").value = selected;
  $("#productCategoryOptions").innerHTML = productCategories.map(item => `<option value="${escapeHtml(item.name)}"></option>`).join("");
  $("#productCategoryHint").textContent = `Выбрана категория «${selected}»`;
  return true;
}

async function saveProductForm(createAnother = false) {
  if (productSaveInProgress) return;
  if (productPhotoBusy) { showToast("Дождитесь загрузки фото"); return; }
  productSaveInProgress = true;
  const modal=$('#productModal');
  const controls=[...modal.querySelectorAll('button,input,select,textarea')].map(control=>[control,control.disabled]);
  modal.setAttribute('aria-busy','true');
  const buttons = [$("#saveProductButton"), $("#saveProductAndNewButton")];
  const activeButton = buttons[createAnother ? 1 : 0];
  const previousLabel = activeButton.textContent;
  controls.forEach(([control])=>control.disabled=true);
  activeButton.innerHTML = '<span class="admin-loading-spinner" aria-hidden="true"></span><span>Сохраняем…</span>';
  activeButton.setAttribute("aria-busy", "true");
  try {
    await saveProductFormContent(createAnother);
  } finally {
    productSaveInProgress = false;
    activeButton.textContent = previousLabel;
    activeButton.removeAttribute("aria-busy");
    modal.removeAttribute('aria-busy');
    controls.forEach(([control,disabled])=>control.disabled=disabled);
    if(deferredProductForm){const next=deferredProductForm;deferredProductForm=null;openProductForm(next.id);}
  }
}

async function saveProductFormContent(createAnother = false) {
  const selectedUnit=$('#productUnitInput').value;
  const family=editingProductId==null?[]:products.filter(row=>String(row.id)===String(editingProductId)||String(row.parentId)===String(editingProductId));
  const reason=family.map(row=>catalogUnitChangeReason(row,selectedUnit)).find(Boolean);
  if(reason){showToast(reason);return;}
  if (await window.ProductVariants.save(createAnother)) return;
  const modifierData = window.CatalogModifiers.read();
  if (!modifierData) return;
  const name = $("#productNameInput").value.trim();
  const price = Math.max(0, Number($("#productPriceInput").value || 0));
  const hasPaidModifier = modifierData.modifierSets.some(group => group.options.some(option => option.price > 0));
  if (!name || (!price && !hasPaidModifier)) {
    showToast("Введите название и цену товара или добавьте платный модификатор");
    return;
  }
  if (!await ensureProductCategory()) return;
  const existing = productById(editingProductId);
  const unitReason=catalogUnitChangeReason(existing,$('#productUnitInput').value);
  if(unitReason){showToast(unitReason);return;}
  const unit=existing && catalogDisplayUnit(existing.unit)===selectedUnit ? existing.unit : selectedUnit;
  const details = {
    name,
    category: $("#productCategoryInput").value,
    barcode: $("#productBarcodeInput").value.trim(),
    unit,
    price: catalogStoredPrice(price,unit),
    limit: catalogStoredQuantity(Math.max(0, Number($("#productLimitInput").value || 0)),unit),
    weighted: $("#productWeightedInput").checked,
    station: $("#productStationInput").value,
    image: productPhotoDraft,
    color: $("#productColorInput").value,
    markup: Number($("#productMarkupInput").value || 0),
    noDiscount: $("#productNoDiscountInput").checked,
    ...modifierData
  };
  if (serverMode) {
    const averageCost = Number(existing?.averageCost || 0);
    const response = await runServerAction("product.upsert", {
      id: existing?.id || productIdFromName(name),
      ...details,
      averageCost
    });
    if (!response) return;
    $("#productModal").classList.add("hidden");
    switchMenuPage("products");
    showToast(existing ? "Товар обновлён" : "Товар создан и добавлен в остатки точки");
    if (createAnother === true) openProductForm();
    return;
  }
  const { modifierSets: ignoredModifierSets, ...localDetails } = details;
  if (existing) {
    Object.assign(existing, localDetails);
  } else {
    const stock = Math.max(0, Number($("#productStockInput").value || 0));
    const averageCost = Math.max(0, Number($("#productCostInput").value || 0));
    const branchId = currentSession.branchId || pendingOwnerObjectScope || branches[0]?.id || "";
    if (stock > 0 && !ensureBranchStockUnlocked(branchId)) return;
    const product = { id: productIdFromName(name), ...localDetails, stock: 0, averageCost };
    products.push(product);
    if (stock > 0) {
      logisticsState.branchStocks[branchId] ||= {};
      logisticsState.branchCosts[branchId] ||= {};
      logisticsState.branchStocks[branchId][product.id] = stock;
      logisticsState.branchCosts[branchId][product.id] = averageCost;
      saveLogisticsState();
    }
  }
  window.CatalogModifiers.saveLocal(modifierData);
  saveProducts();
  $("#productModal").classList.add("hidden");
  renderAll();
  switchMenuPage("products");
  showToast(existing ? "Товар обновлён" : "Товар создан и добавлен в остатки точки");
  if (createAnother === true) openProductForm();
}

const catalogDeleteConfig = {
  supplier: {label:"Поставщик", deleted:"Поставщик удалён", modal:"supplierModal", page:"suppliers"},
  supply: {label:"Поставка", deleted:"Поставка удалена", modal:"supplyModal", page:"supplies"},
  recipe: { label: "Технологическая карта", deleted: "Техкарта удалена", modal: "recipeModal", page: "recipes" },
  preparation: { label: "Полуфабрикат", deleted: "Полуфабрикат удалён", modal: "preparationModal", page: "preparations" },
  ingredient: { label: "Ингредиент", deleted: "Ингредиент удалён", modal: "ingredientModal", page: "ingredients" },
  product: { label: "Товар", deleted: "Товар удалён", modal: "productModal", page: "products" },
  "menu-category": { label: "Категория меню", deleted: "Категория удалена", modal: "categoryModal", page: "menu-categories" },
  "recipe-category": { label: "Категория тех. карт", deleted: "Категория тех. карт удалена", modal: "categoryModal", page: "menu-categories" },
  "product-category": { label: "Категория товаров", deleted: "Категория товаров удалена", modal: "categoryModal", page: "menu-categories" },
  "ingredient-category": { label: "Категория ингредиентов", deleted: "Категория удалена", modal: "categoryModal", page: "ingredient-categories" },
  station: { label: "Цех", deleted: "Цех удалён", modal: "stationModal", page: "stations" }
};

function logisticsUsesCatalogItem(itemId) {
  const collections = [logisticsState.requests, logisticsState.directOrders, logisticsState.supplies || [], logisticsState.pointTransfers, logisticsState.inventories];
  const usedInDocument = collections.some((collection) => (collection || []).some((document) => (document.items || []).some((row) => String(row.itemId ?? row.ingredientId ?? row.productId ?? row.id) === String(itemId))));
  const usedInLedger = (logisticsState.stockLedger || []).some((row) => String(row.itemId) === String(itemId));
  const usedInLegacyDocument = stockDocuments.some((document) => (document.items || []).some((row) => String(row.itemId ?? row.ingredientId ?? row.productId ?? row.id) === String(itemId)));
  return usedInDocument || usedInLedger || usedInLegacyDocument;
}

function catalogDeleteConstraint(kind, id) {
  const key = String(id);
  if (kind === "supply") {
    if (currentRole !== "owner") return "Удалять поставки может только владелец компании.";
    const supply = logisticsState.supplies.find(row => String(row.id) === key);
    if (!supply) return "Поставка не найдена. Обновите страницу.";
    if (inventoryLockForBranch(supply.branchId)) return "На точке идёт инвентаризация — удаление поставки временно заблокировано.";
    const activePayments = (supply.payments || []).filter(payment => !payment.reversedAt);
    if (activePayments.length || Number(supply.paidTotal || 0) > 0.000001) return "Перед удалением отмените все оплаты поставки.";

    const quantities = new Map(), values = new Map();
    (supply.items || []).forEach(item => {
      const itemId = String(item.itemId);
      quantities.set(itemId, (quantities.get(itemId) || 0) + Number(item.quantity || 0));
      values.set(itemId, (values.get(itemId) || 0) + Number(item.quantity || 0) * Number(item.price || 0));
    });
    const ownLedger = (logisticsState.stockLedger || []).filter(entry => entry.branchId === supply.branchId && entry.documentNumber === supply.number && entry.movementType === "supplier_receipt");
    const cutoff = ownLedger.map(entry => String(entry.createdAt || "")).sort()[0] || String(supply.createdAt || "");
    const laterMovement = (logisticsState.stockLedger || []).find(entry => entry.branchId === supply.branchId && quantities.has(String(entry.itemId)) && !ownLedger.includes(entry) && String(entry.createdAt || "") >= cutoff);
    if (laterMovement) return "После этой поставки уже были движения по её товарам. Сначала разберите движения, чтобы сохранить остатки и себестоимость.";
    for (const [itemId, quantity] of quantities) {
      const priorQuantity = branchStock(supply.branchId, itemId) - quantity;
      const priorValue = branchStock(supply.branchId, itemId) * branchUnitCost(supply.branchId, itemId) - values.get(itemId);
      if (priorQuantity < -0.000001 || priorValue < -0.000001) return "Остаток или себестоимость уже изменились. Проверьте склад перед удалением.";
    }
  }
  if(kind==='supplier'){
    const documents=[...(logisticsState.supplies||[]),...(logisticsState.directOrders||[])].filter(row=>String(row.supplierId)===key);
    const debt=documents.reduce((sum,row)=>sum+Number(row.debt||0),0);
    if(debt>.000001)return `Сначала погасите задолженность поставщику: ${money(debt)}.`;
    if((logisticsState.directOrders||[]).some(row=>String(row.supplierId)===key&&['submitted','approved','shipped'].includes(row.status)))return 'Сначала завершите или отмените открытые заказы поставщику.';
  }
  if (kind === "product" || kind === "recipe") {
    const collection = kind === "product" ? products : recipes;
    for (const child of collection.filter(item => String(item.parentId) === key)) {
      const reason = catalogDeleteConstraint(kind, child.id);
      if (reason) return `${child.name}: ${reason}`;
    }
  }
  if (kind === 'preparation') {
    const linked = [...recipes,...preparations].filter(row=>(row.components||[]).some(component=>String(component.preparationId)===String(id)));
    if(linked.length)return 'Полуфабрикат используется в составе: '+linked.map(row=>row.name).slice(0,5).join(', ')+'. Сначала измените связанные составы.';
  }
  if (kind === "recipe") {
    const hasProduction = logisticsState.batches.some((batch) => String(batch.recipeId) === key) || stockDocuments.some((document) => document.type === "production" && String(document.recipeId) === key);
    if (hasProduction) return "По этой техкарте уже есть производство. Историю производства удалять нельзя.";
    if (getSales().some((sale) => (sale.items || []).some((item) => String(item.id) === key))) return "По этой техкарте уже есть продажи. История чеков должна сохраниться.";
  }
  if (kind === 'ingredient') {
    const linked=preparations.filter(row=>(row.components||[]).some(component=>String(component.ingredientId)===String(id)) && [...recipes,...preparations].some(parent=>(parent.components||[]).some(component=>String(component.preparationId)===String(row.id))));
    if(linked.length)return 'Ингредиент входит в используемый полуфабрикат. Сначала измените его состав.';
  }
  if (["ingredient", "product"].includes(kind)) {
    if (!serverMode && window.CatalogModifiers?.usesSource(kind, id)) return "Позицию нельзя удалить: она используется как источник списания в модификаторе.";
    const stockBranches = branches.filter((branch) => branchStock(branch.id, id) > .000001);
    if (stockBranches.length) return `Сначала обнулите остаток: ${stockBranches.slice(0, 3).map((branch) => branch.name).join(", ")}.`;
    if (logisticsUsesCatalogItem(id)) return "Позиция есть в складских документах. Удаление нарушит историю движения.";
    if (getSales().some((sale) => (sale.items || []).some((item) => String(item.id) === key))) return "По позиции уже есть продажи. История чеков должна сохраниться.";
  }
  if (["menu-category", "recipe-category", "product-category"].includes(kind)) {
    const count = [...recipes, ...products].filter(item => String(item.category).toLowerCase() === String(id).toLowerCase()).length;
    if (count) return `Сначала перенесите ${count} ${pluralRu(count, "позицию", "позиции", "позиций")} в другую категорию.`;
  }
  if (kind === "ingredient-category") {
    const count = ingredients.filter((item) => item.category === id).length;
    if (count) return `Сначала перенесите ${count} ${pluralRu(count, "ингредиент", "ингредиента", "ингредиентов")} в другую категорию.`;
  }
  if (kind === "station") {
    const linkedRecipes = recipes.filter((recipe) => recipeStation(recipe) === id).length;
    const linkedPreparations = preparations.filter((preparation) => preparation.station === id).length;
    if (products.some(product => product.station === id)) return "Сначала назначьте другой цех связанным товарам.";
    if (linkedRecipes || linkedPreparations) return `Сначала назначьте другой цех: ${linkedRecipes} ${pluralRu(linkedRecipes, "техкарта", "техкарты", "техкарт")} и ${linkedPreparations} ${pluralRu(linkedPreparations, "полуфабрикат", "полуфабриката", "полуфабрикатов")}.`;
  }
  return "";
}

function requestCatalogDelete(kind, id, name) {
  const config = catalogDeleteConfig[kind];
  if (!config || id == null) return;
  const reason = catalogDeleteConstraint(kind, id);
  const supply = kind === "supply" ? logisticsState.supplies.find(row => String(row.id) === String(id)) : null;
  pendingCatalogDelete = { kind, id, name, ...config, ...(supply ? { branchId: supply.branchId, requestId: crypto.randomUUID() } : {}) };
  $("#catalogDeleteTitle").textContent = kind === "ingredient" ? "Удаление ингредиента" : reason ? "Удаление недоступно" : `Удалить «${name}»?`;
  $("#catalogDeleteKind").textContent = config.label;
  $("#catalogDeleteName").textContent = name;
  $("#catalogDeleteDescription").textContent = reason
    ? "Система защищает связанные данные и проведённые документы от повреждения."
    : "Позиция исчезнет из справочника и больше не будет доступна для новых операций. Отменить удаление после подтверждения нельзя.";
  $("#catalogDeleteStatus").classList.toggle("blocked", Boolean(reason));
  $("#catalogDeleteStatus p").textContent = reason || "Связей, остатков и проведённых документов не найдено. Позицию можно удалить.";
  $("#confirmCatalogDeleteButton").disabled = Boolean(reason);
  $("#confirmCatalogDeleteButton").textContent = reason ? "Сначала устраните связи" : "Удалить";
  const links = $("#catalogDeleteLinks");
  links.replaceChildren();
  if (kind === "ingredient") {
    const linked = [...recipes.map(item => ({ item, kind: "recipe" })), ...preparations.map(item => ({ item, kind: "preparation" }))].filter(({item}) => (item.components || []).some(component => String(component.ingredientId) === String(id)));
    $("#catalogDeleteDescription").textContent = linked.length
      ? `Если удалить ингредиент «${name}», изменится состав полуфабрикатов и тех. карт, в которые он входит:`
      : `Ингредиент «${name}» будет удалён из справочника.`;
    linked.forEach(({item, kind: linkedKind}) => {
      const li = document.createElement("li"), link = document.createElement("a");
      link.textContent = item.name;
      link.href = linkedKind === "recipe" ? "#menu/recipes" : "#menu/preparations";
      link.addEventListener("click", event => {
        event.preventDefault();
        $("#catalogDeleteModal").classList.add("hidden");
        if (linkedKind === "recipe") openRecipeForm(item.id); else openPreparationForm(item.id);
      });
      li.append(link); links.append(li);
    });
    $("#catalogDeleteStatus p").textContent = reason || "Уверены, что хотите удалить этот ингредиент?";
  }
  if(kind==='supplier'&&!reason){
    $('#catalogDeleteDescription').textContent='Поставщик исчезнет из справочника и выбора для новых поставок. История поставок и оплат сохранится.';
    $('#catalogDeleteStatus p').textContent='Задолженности и открытых заказов нет. Поставщика можно удалить.';
  }
  if(kind==='supply'&&!reason){
    $('#catalogDeleteDescription').textContent=`Поставка ${name} исчезнет из журнала. Остатки и себестоимость пересчитаются, связанные записи оплаты будут удалены.`;
    $('#catalogDeleteStatus p').textContent='Складских движений после этой поставки нет, а все оплаты отменены. Поставку можно удалить.';
  }
  $("#catalogDeleteModal").classList.remove("hidden");
}

async function requestCatalogStop(kind, id, name, isActive) {
  const targetActive = !isActive;
  const response = await runServerAction("catalog.stop", { kind, id, is_active: targetActive });
  if (response) showToast(targetActive ? `«${name}» снова в продаже` : `«${name}» остановлен`);
}

function deleteCatalogLocally({ kind, id }) {
  const removeById = (collection) => {
    const index = collection.findIndex((entry) => String(entry.id) === String(id));
    if (index >= 0) collection.splice(index, 1);
  };
  if (kind === "recipe") { recipes.filter(item => String(item.parentId) === String(id)).forEach(item => deleteCatalogLocally({kind:"recipe", id:item.id})); removeById(recipes); saveRecipes(); }
  else if (kind === "supplier") { removeById(suppliers); saveSuppliers(); }
  else if (kind === "supply") {
    const supply = logisticsState.supplies.find(entry => String(entry.id) === String(id));
    if (supply) {
      logisticsState.branchStocks[supply.branchId] ||= {};
      logisticsState.branchCosts[supply.branchId] ||= {};
      const quantities = new Map(), values = new Map();
      (supply.items || []).forEach(item => {
        const itemId = String(item.itemId), quantity = Number(item.quantity || 0);
        quantities.set(itemId, (quantities.get(itemId) || 0) + quantity);
        values.set(itemId, (values.get(itemId) || 0) + quantity * Number(item.price || 0));
      });
      for (const [itemId, quantity] of quantities) {
        const currentQuantity = branchStock(supply.branchId, itemId);
        const currentValue = currentQuantity * branchUnitCost(supply.branchId, itemId);
        const priorQuantity = Math.max(0, currentQuantity - quantity);
        const priorValue = Math.max(0, currentValue - values.get(itemId));
        logisticsState.branchStocks[supply.branchId][itemId] = priorQuantity;
        logisticsState.branchCosts[supply.branchId][itemId] = priorQuantity > 0 ? priorValue / priorQuantity : 0;
      }
      logisticsState.supplies = logisticsState.supplies.filter(entry => String(entry.id) !== String(id));
      logisticsState.directOrders = (logisticsState.directOrders || []).filter(entry => String(entry.id) !== String(id));
      logisticsState.stockLedger = (logisticsState.stockLedger || []).filter(entry => !(entry.branchId === supply.branchId && entry.documentNumber === supply.number && entry.movementType === "supplier_receipt"));
      financeState.transactions = financeState.transactions.filter(transaction => String(transaction.documentId) !== String(id));
      saveLogisticsState();
      saveFinanceState();
    }
  }
  else if (kind === "preparation") { removeById(preparations); savePreparations(); }
  else if (kind === "ingredient") {
    [...recipes, ...preparations].forEach(item => { item.components = (item.components || []).filter(component => String(component.ingredientId) !== String(id)); });
    saveRecipes(); savePreparations(); removeById(ingredients); saveIngredients();
  }
  else if (kind === "product") { products.filter(item => item.parentId === String(id)).forEach(item => deleteCatalogLocally({kind:"product", id:item.id})); removeById(products); saveProducts(); }
  else if (["menu-category", "recipe-category", "product-category"].includes(kind)) {
    menuCategories = menuCategories.filter(category => category.name.toLowerCase() !== String(id).toLowerCase());
    recipeCategories = productCategories = menuCategories;
    saveCategoryRegistries();
  }
  else if (kind === "ingredient-category") { ingredientCategories = ingredientCategories.filter((category) => category !== id); saveCategoryRegistries(); }
  else if (kind === "station") { stations = stations.filter((station) => station.name !== id); saveStations(); }
  if (["ingredient", "product"].includes(kind)) {
    Object.values(logisticsState.branchStocks).forEach((stock) => delete stock[id]);
    Object.values(logisticsState.branchCosts).forEach((costs) => delete costs[id]);
    suppliers.forEach((supplier) => Object.values(supplier.prices || {}).forEach((prices) => { if (prices) delete prices[id]; }));
    saveLogisticsState();
    saveSuppliers();
  }
  renderAll();
}

async function confirmCatalogDelete() {
  if (!pendingCatalogDelete || $("#confirmCatalogDeleteButton").disabled) return;
  const reason = catalogDeleteConstraint(pendingCatalogDelete.kind, pendingCatalogDelete.id);
  if (reason) {
    $("#catalogDeleteStatus").classList.add("blocked");
    $("#catalogDeleteStatus p").textContent = reason;
    $("#confirmCatalogDeleteButton").disabled = true;
    return;
  }
  const deletion = { ...pendingCatalogDelete };
  if (serverMode) {
    const button=$('#confirmCatalogDeleteButton');
    button.disabled=true;
    let response;
    const action = deletion.kind === "supply" ? "supply.delete" : "catalog.delete";
    const payload = deletion.kind === "supply"
      ? { id: deletion.id, branchId: deletion.branchId, requestId: deletion.requestId }
      : { kind: deletion.kind, id: deletion.id };
    try {response=await runServerAction(action, payload);}
    finally {button.disabled=false;}
    if (!response) return;
  } else deleteCatalogLocally(deletion);
  $("#catalogDeleteModal").classList.add("hidden");
  $(`#${deletion.modal}`).classList.add("hidden");
  pendingCatalogDelete = null;
  if(deletion.kind==="supply") { supplyDetails.close(); switchView("inventory"); switchStockTab("supplies"); }
  else if(deletion.kind==="supplier")switchStockTab("suppliers");
  else switchMenuPage(deletion.page);
  showToast(`${deletion.deleted}: «${deletion.name}»`);
}

function populateSupplySuppliers(selectedId = $("#supplySupplier").value) {
  const activeSuppliers = suppliers.filter((supplier) => supplier.status === "active");
  $("#supplySupplier").innerHTML = activeSuppliers.length
    ? activeSuppliers.map((supplier) => `<option value="${supplier.id}">${escapeHtml(supplier.name)}</option>`).join("")
    : '<option value="">Сначала добавьте поставщика</option>';
  if (activeSuppliers.some((supplier) => String(supplier.id) === String(selectedId))) $("#supplySupplier").value = selectedId;
}

function openSupplierForm(supplierId = null, returnToSupply = false) {
  if(catalogSavesInProgress.has("supplier"))return;
  setCatalogSaveStatus("supplier", "");
  if (!hasRole("owner", "branch")) return;
  const supplier = supplierById(supplierId);
  editingSupplierId = supplier?.id || null;
  delete catalogNewIds.supplier;
  catalogEditRevisions.supplier=supplier?.editRevision || (supplier?null:'new');
  supplierReturnToSupply = returnToSupply;
  $("#supplierModalTitle").textContent = supplier ? "Редактировать поставщика" : "Новый поставщик";
  $("#supplierNameInput").value = supplier?.name || "";
  $("#supplierInnInput").value = supplier?.inn || "";
  $("#supplierContactInput").value = supplier?.contact || "";
  $("#supplierPhoneInput").value = supplier?.phone || "";
  $("#supplierEmailInput").value = supplier?.email || "";
  $("#supplierAddressInput").value = supplier?.address || "";
  $("#supplierStatusInput").value = supplier?.status || "active";
  $("#supplierCommentInput").value = supplier?.comment || "";
  $("#supplierLocationOptions").innerHTML = "";
  $("#supplierLocationHint").textContent = "Поставщик доступен во всём аккаунте";
  $("#saveSupplierButton").textContent = supplier ? "Сохранить изменения" : "Добавить поставщика";
  $("#deleteSupplierButton").classList.toggle("hidden", !supplier || currentRole!=="owner");
  $("#supplierModal").classList.remove("hidden");
  setTimeout(() => $("#supplierNameInput").focus(), 20);
}

async function saveSupplier() {
  return withCatalogSave("supplier",saveSupplierFormContent);
}

async function saveSupplierFormContent() {
  if (!hasRole("owner", "branch")) return;
  const name = $("#supplierNameInput").value.trim();
  if (!name) { showToast("Укажите название поставщика"); return; }
  if (suppliers.some((supplier) => supplier.id !== editingSupplierId && supplier.name.toLowerCase() === name.toLowerCase())) { showToast("Поставщик с таким названием уже существует"); return; }
  const locations = currentRole === "branch" ? [currentSession.branchId] : branches.filter((branch) => branch.status === "active").map((branch) => branch.id);
  const existing = supplierById(editingSupplierId);
  const returnToSupply = supplierReturnToSupply;
  const supplier = {
    id: existing?.id || `supplier-${Date.now()}`,
    name,
    inn: $("#supplierInnInput").value.trim(),
    contact: $("#supplierContactInput").value.trim(),
    phone: $("#supplierPhoneInput").value.trim(),
    email: $("#supplierEmailInput").value.trim(),
    address: $("#supplierAddressInput").value.trim(),
    status: $("#supplierStatusInput").value,
    comment: $("#supplierCommentInput").value.trim(),
    locations,
    prices: existing?.prices || {}
  };
  if (serverMode) {
    const response = await runServerAction("supplier.upsert", supplier);
    if (!response) return;
    $("#supplierModal").classList.add("hidden");
    if (returnToSupply) {
      populateSupplySuppliers(response.entity?.id);
      supplierReturnToSupply = false;
      $("#supplyModal").classList.remove("hidden");
      showToast(existing ? "Карточка поставщика обновлена" : "Поставщик добавлен в поставку");
      return;
    }
    switchView("inventory");
    switchStockTab("suppliers");
    showToast(existing ? "Карточка поставщика обновлена" : "Поставщик добавлен");
    return;
  }
  if (existing) Object.assign(existing, supplier);
  else suppliers.unshift(supplier);
  saveSuppliers();
  $("#supplierModal").classList.add("hidden");
  if (returnToSupply) {
    populateSupplySuppliers(supplier.id);
    supplierReturnToSupply = false;
    $("#supplyModal").classList.remove("hidden");
    showToast(existing ? "Карточка поставщика обновлена" : "Поставщик добавлен в поставку");
    return;
  }
  renderSuppliers();
  switchView("inventory");
  switchStockTab("suppliers");
  showToast(existing ? "Карточка поставщика обновлена" : "Поставщик добавлен");
}

function populateSupplyIngredients() {
  populateBranchSelect($("#supplyWarehouse"));
  const branchId = currentRole === "branch" ? currentSession.branchId : $("#supplyWarehouse").value || branches[0]?.id;
  if (branchId) $("#supplyWarehouse").value = branchId;
  $("#supplyWarehouse").disabled = currentRole === "branch" || branches.length < 2;
  populateSupplySuppliers();
  supplyDraftItems = [{ itemId: "", packingId: "base", quantity: 0, price: 0 }];
  supplyDraftPayments = [];
  const now = new Date();
  const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  $("#supplyReceivedAt").value = localNow;
  $("#supplyInvoiceNumber").value = "";
  $("#supplyComment").value = "";
  renderSupplyItemsEditor();
  renderSupplyPayments();
  updateSupplyCalculation();
}

function supplyEntityOptions(selectedId) {
  return `<option value="" ${selectedId ? "" : "selected"} disabled>Выберите продукт</option><optgroup label="Ингредиенты">${ingredients.map((ingredient) => `<option value="${ingredient.id}" ${String(ingredient.id) === String(selectedId) ? "selected" : ""}>${escapeHtml(ingredient.name)}</option>`).join("")}</optgroup><optgroup label="Готовые товары">${products.map((product) => `<option value="${product.id}" ${String(product.id) === String(selectedId) ? "selected" : ""}>${escapeHtml(product.name)}</option>`).join("")}</optgroup>`;
}

function syncSupplyDraft() {
  supplyDraftItems = [...document.querySelectorAll(".supply-item-row")].map((row) => ({
    itemId: row.querySelector(".supply-item-product").value,
    packingId: row.querySelector(".supply-item-package").value || "base",
    quantity: Math.max(0, Number(row.querySelector(".supply-item-quantity").value || 0)),
    price: catalogStoredPrice(Math.max(0, Number(row.querySelector(".supply-item-price").value || 0)), stockEntityById(row.querySelector(".supply-item-product").value)?.unit || "шт")
  }));
}

function renderSupplyItemsEditor() {
  const branchId = $("#supplyWarehouse").value || currentSession.branchId || branches[0]?.id;
  $("#supplyItemsEditor").innerHTML = supplyDraftItems.map((item, index) => {
    const entity = stockEntityById(item.itemId);
    const quantity = Math.max(0, Number(item.quantity || 0));
    const currentCost = entity ? branchUnitCost(branchId, entity.id) : 0;
    const price = Math.max(0, Number(item.price || 0));
    const selectedPackage = entity ? supplyPackageFor(entity, item.packingId) : { base: true, quantity: 1 };
    const baseQuantity = quantity * selectedPackage.quantity;
    const basePrice = price;
    const oldQuantity = entity ? branchStock(branchId, entity.id) : 0;
    const nextAverage = oldQuantity + baseQuantity ? (oldQuantity * currentCost + baseQuantity * basePrice) / (oldQuantity + baseQuantity) : basePrice;
    const baseUnit = catalogDisplayUnit(entity?.unit || "—");
    const displayCost = entity ? catalogDisplayPrice(currentCost, entity.unit) : 0;
    const displayNextAverage = entity ? catalogDisplayPrice(nextAverage, entity.unit) : 0;
    const packageOptions = [`<option value="base" ${selectedPackage.base ? "selected" : ""}>${escapeHtml(baseUnit)}</option>`, ...(entity ? (logisticsState.packings || []).filter((pack) => pack.unit === entity.unit).map((pack) => `<option value="${escapeHtml(pack.id)}" ${!selectedPackage.base && String(item.packingId) === String(pack.id) ? "selected" : ""}>${escapeHtml(pack.name)} · ${decimal(catalogDisplayQuantity(pack.quantity,pack.unit), 3)} ${escapeHtml(catalogDisplayUnit(pack.unit))}</option>`) : [])].join("");
    return `<div class="supply-item-row" data-supply-item-index="${index}"><div class="supply-item-product-cell"><select class="supply-item-product">${supplyEntityOptions(entity?.id || "")}</select>${entity ? `<small class="supply-item-cost-preview">Учётная цена: ${money(displayCost)} → ${money(displayNextAverage)} / ${escapeHtml(baseUnit)}</small>` : `<small class="supply-item-cost-preview">Сначала выберите продукт</small>`}</div><span class="supply-item-unit"><select class="supply-item-package" aria-label="Фасовка">${packageOptions}</select></span><input class="supply-item-quantity" type="number" min="0.001" step="0.001" value="${quantity || ""}" aria-label="Количество" /><input class="supply-item-price" type="number" min="0.01" step="0.01" value="${entity ? catalogDisplayPrice(price,entity.unit) : price || ""}" aria-label="Цена за 1 ${escapeHtml(baseUnit)}" /><strong class="supply-item-total">${money(baseQuantity * price)}</strong><button class="supply-remove-item icon-button danger-button" data-remove-supply-item="${index}" type="button" title="Удалить позицию">${uiIcon("close")}</button></div>`;
  }).join("");
}

function supplyMoney(value) {
  const [coefficient, exponent = '0'] = String(Math.abs(Number(value))).split('e');
  return Math.sign(Number(value)) * Math.round(Number(`${coefficient}e${Number(exponent) + 2}`)) / 100;
}

function supplyDocumentAmount() {
  return supplyMoney([...document.querySelectorAll(".supply-item-row")].reduce((total, row) => {
    const entity = stockEntityById(row.querySelector(".supply-item-product").value);
    if (!entity) return total;
    const pack = supplyPackageFor(entity, row.querySelector(".supply-item-package").value);
    const quantity = Math.max(0, Number(row.querySelector(".supply-item-quantity").value || 0));
    const price = catalogStoredPrice(Math.max(0, Number(row.querySelector(".supply-item-price").value || 0)), entity.unit);
    return total + quantity * pack.quantity * price;
  }, 0));
}

function supplyPaymentAccounts() {
  const branchId = $("#supplyWarehouse").value || currentSession.branchId;
  return (financeState.accounts || []).filter((account) => account.status === "active" && account.type !== 'cash' && (!account.branchId || String(account.branchId) === String(branchId)));
}

function syncSupplyPayments() {
  supplyDraftPayments = [...document.querySelectorAll(".supply-payment-row")].map((row) => ({
    accountId: row.querySelector(".supply-payment-account").value,
    occurredAt: row.querySelector(".supply-payment-date").value,
    amount: Math.max(0, supplyMoney(row.querySelector(".supply-payment-amount").value || 0))
  }));
}

function renderSupplyPayments() {
  const accounts = supplyPaymentAccounts();
  $("#supplyPaymentEditor").innerHTML = supplyDraftPayments.length ? supplyDraftPayments.map((payment, index) => `<div class="supply-payment-row" data-supply-payment-index="${index}"><select class="supply-payment-account" aria-label="Финансовый счёт">${accounts.map((account) => `<option value="${escapeHtml(account.id)}" ${String(account.id) === String(payment.accountId) ? "selected" : ""}>${escapeHtml(account.name)}</option>`).join("")}</select><input class="supply-payment-date" type="datetime-local" value="${escapeHtml(payment.occurredAt || $("#supplyReceivedAt").value)}" aria-label="Дата оплаты" /><input class="supply-payment-amount" type="number" min="0.01" step="0.01" value="${Number(payment.amount || 0)}" aria-label="Сумма оплаты" /><button class="supply-remove-item icon-button danger-button" data-remove-supply-payment="${index}" type="button" title="Удалить платёж">${uiIcon("close")}</button></div>`).join("") : "";
  $(".supply-payment-section").classList.toggle("has-payments", supplyDraftPayments.length > 0);
  updateSupplyPaymentCalculation();
}

function updateSupplyPaymentCalculation() {
  const editingSupply = editingSupplyId ? logisticsState.supplies.find((supply) => String(supply.id) === String(editingSupplyId)) : null;
  const paid = editingSupply ? supplyMoney(editingSupply.paidTotal || 0) : supplyMoney([...document.querySelectorAll(".supply-payment-amount")].reduce((sum, input) => sum + Math.max(0, supplyMoney(input.value || 0)), 0));
  const total = supplyDocumentAmount();
  $("#supplyPaidTotal").textContent = money(paid);
  const debt = Math.max(0, supplyMoney(total - paid));
  $("#supplyDebtTotal").textContent = money(debt);
  $("#supplyDebtFooter").textContent = money(debt);
}

function updateSupplyCalculation() {
  const branchId = $("#supplyWarehouse").value || currentSession.branchId || branches[0]?.id;
  let total = 0;
  document.querySelectorAll(".supply-item-row").forEach((row) => {
    const entity = stockEntityById(row.querySelector(".supply-item-product").value);
    if (!entity) return;
    const quantity = Math.max(0, Number(row.querySelector(".supply-item-quantity").value || 0));
    const price = catalogStoredPrice(Math.max(0, Number(row.querySelector(".supply-item-price").value || 0)), entity.unit);
    const selectedPackage = supplyPackageFor(entity, row.querySelector(".supply-item-package").value);
    const baseQuantity = quantity * selectedPackage.quantity;
    const basePrice = price;
    const lineTotal = baseQuantity * basePrice;
    const oldQuantity = branchStock(branchId, entity.id);
    const currentCost = branchUnitCost(branchId, entity.id);
    const nextAverage = oldQuantity + baseQuantity ? (oldQuantity * currentCost + baseQuantity * basePrice) / (oldQuantity + baseQuantity) : basePrice;
    row.querySelector(".supply-item-total").textContent = money(lineTotal);
    row.querySelector(".supply-item-cost-preview").textContent = `Учётная цена: ${money(catalogDisplayPrice(currentCost,entity.unit))} → ${money(catalogDisplayPrice(nextAverage,entity.unit))} / ${catalogDisplayUnit(entity.unit)}`;
    total += lineTotal;
  });
  $("#supplyPositionsCount").textContent = document.querySelectorAll(".supply-item-row").length;
  $("#supplyDocumentTotal").textContent = money(supplyMoney(total));
  updateSupplyPaymentCalculation();
}

function parseSupplyCsvLine(line, delimiter) {
  const cells = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && quoted && line[index + 1] === '"') { value += '"'; index += 1; }
    else if (character === '"') quoted = !quoted;
    else if (character === delimiter && !quoted) { cells.push(value.trim()); value = ""; }
    else value += character;
  }
  cells.push(value.trim());
  return cells;
}

function supplyCsvNumber(value) {
  const normalized = String(value || "").replace(/\s/g, "").replace(",", ".").replace(/[^0-9.-]/g, "");
  return Number(normalized);
}

async function importSupplyCsv(file) {
  if (!file) return;
  if (!String(file.name || "").toLowerCase().endsWith(".csv")) { showToast("Для импорта выберите файл CSV"); return; }
  const text = (await file.text()).replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) { showToast("Файл CSV пуст"); return; }
  const delimiter = [";", "\t", ","].sort((left, right) => (lines[0].split(right).length - lines[0].split(left).length))[0];
  const rows = lines.map((line) => parseSupplyCsvLine(line, delimiter));
  const header = rows[0].map((cell) => cell.toLowerCase());
  const nameIndex = header.findIndex((cell) => /наимен|товар|продукт|ингредиент|name/.test(cell));
  const quantityIndex = header.findIndex((cell) => /колич|quantity|qty/.test(cell));
  const priceIndex = header.findIndex((cell) => /цен|price|стоим/.test(cell));
  const hasHeader = nameIndex >= 0 && quantityIndex >= 0 && priceIndex >= 0;
  const indexes = hasHeader ? [nameIndex, quantityIndex, priceIndex] : [0, 1, 2];
  const catalog = [...ingredients, ...products];
  const imported = [];
  const missed = [];
  rows.slice(hasHeader ? 1 : 0).forEach((row) => {
    const rawName = String(row[indexes[0]] || "").trim();
    const normalizedName = rawName.toLocaleLowerCase("ru-RU");
    const entity = catalog.find((item) => item.name.trim().toLocaleLowerCase("ru-RU") === normalizedName);
    const quantity = supplyCsvNumber(row[indexes[1]]);
    const price = supplyCsvNumber(row[indexes[2]]);
    if (!entity || !(quantity > 0) || !(price > 0)) { if (rawName) missed.push(rawName); return; }
    const storedPrice = catalogStoredPrice(price, entity.unit);
    const existing = imported.find((item) => String(item.itemId) === String(entity.id));
    if (existing) {
      const totalQuantity = existing.quantity + quantity;
      existing.price = (existing.quantity * existing.price + quantity * storedPrice) / totalQuantity;
      existing.quantity = totalQuantity;
    } else imported.push({ itemId: entity.id, quantity, price: storedPrice });
  });
  if (!imported.length) { showToast("Не удалось сопоставить строки с товарами и ингредиентами"); return; }
  supplyDraftItems = imported;
  renderSupplyItemsEditor();
  updateSupplyCalculation();
  showToast(missed.length ? `Импортировано ${imported.length}; не распознано ${missed.length}` : `Импортировано позиций: ${imported.length}`);
}

function printSupplyDraft() {
  document.body.classList.add("print-supply");
  window.print();
  setTimeout(() => document.body.classList.remove("print-supply"), 100);
}

async function saveSupply() {
  if ($("#saveSupplyButton").disabled) return;
  if (!hasRole("owner", "branch")) return;
  syncSupplyDraft();
  syncSupplyPayments();
  if (supplyDraftItems.some((item) => !stockEntityById(item.itemId))) { showToast("Выберите продукт в каждой строке поставки"); return; }
  const draftItems = supplyDraftItems.filter((item) => item.quantity > 0 && item.price > 0);
  if (!draftItems.length || draftItems.length !== supplyDraftItems.length) { showToast("Заполните количество и цену у каждой позиции"); return; }
  const items = draftItems.map((item) => {
    const entity = stockEntityById(item.itemId);
    const pack = supplyPackageFor(entity, item.packingId);
    return { itemId: item.itemId, quantity: item.quantity * pack.quantity, price: item.price };
  });
  if (new Set(items.map((item) => item.itemId)).size !== items.length) { showToast("Одна позиция добавлена дважды — объедините количество в одной строке"); return; }
  const supplier = supplierById($("#supplySupplier").value);
  if (!supplier || (!editingSupplyId && supplier.status !== "active")) { showToast("Выберите активного поставщика"); return; }
  const branchId = $("#supplyWarehouse").value || currentSession.branchId;
  if (!branchId || !ensureBranchStockUnlocked(branchId)) return;
  const invoiceNumber = $("#supplyInvoiceNumber").value.trim();
  const receivedAt = new Date($("#supplyReceivedAt").value);
  if (Number.isNaN(receivedAt.getTime())) { showToast("Укажите дату и время приёмки"); return; }
  const total = supplyMoney(items.reduce((sum, item) => sum + item.quantity * item.price, 0));
  const payments = editingSupplyId ? [] : supplyDraftPayments.filter((payment) => payment.amount > 0);
  if (payments.some((payment) => !supplyPaymentAccounts().some((account) => String(account.id) === String(payment.accountId)) || !payment.occurredAt)) { showToast("Проверьте счёт и дату каждого платежа"); return; }
  const existingSupply = editingSupplyId ? logisticsState.supplies.find((supply) => String(supply.id) === String(editingSupplyId)) : null;
  if (editingSupplyId && !existingSupply) { showToast("Поставка не найдена. Обновите страницу"); return; }
  const paidTotal = existingSupply ? supplyMoney(existingSupply.paidTotal || 0) : supplyMoney(payments.reduce((sum, payment) => sum + payment.amount, 0));
  if (paidTotal > total) { showToast("Сумма оплаты не может быть больше суммы поставки"); return; }
  const payloadItems = serverMode ? draftItems.map((item) => ({ ...item, packingId: item.packingId || "base" })) : items;
  const payload = { branchId, supplierId: supplier.id, invoiceNumber, receivedAt: receivedAt.toISOString(), comment: $("#supplyComment").value.trim(), priceBasis: "base_unit", items: payloadItems, payments };
  if (editingSupplyId) {
    payload.id = editingSupplyId;
    const signature = JSON.stringify(payload);
    if (signature !== supplyEditRequestSignature) {
      supplyEditRequestSignature = signature;
      supplyEditRequestId = crypto.randomUUID();
    }
    payload.requestId = supplyEditRequestId;
  }
  if (serverMode) {
    $("#saveSupplyButton").disabled = true;
    let response;
    try { response = await runServerAction(editingSupplyId ? "supply.update" : "supply.create", payload); }
    finally { $("#saveSupplyButton").disabled = false; }
    if (!response) return;
  } else {
    logisticsState.branchStocks[branchId] ||= {};
    logisticsState.branchCosts[branchId] ||= {};
    if (existingSupply) {
      const oldByItem = new Map((existingSupply.items || []).map((item) => [String(item.itemId), item]));
      const newByItem = new Map(items.map((item) => [String(item.itemId), item]));
      for (const itemId of new Set([...oldByItem.keys(), ...newByItem.keys()])) {
        const oldItem = oldByItem.get(itemId);
        const nextItem = newByItem.get(itemId);
        const quantity = branchStock(branchId, itemId);
        const cost = branchUnitCost(branchId, itemId);
        const priorQuantity = quantity - Number(oldItem?.quantity || 0);
        if (priorQuantity < -0.000001) { showToast("Остаток меньше количества из этой поставки — изменить её нельзя"); return; }
        const priorValue = quantity * cost - Number(oldItem?.quantity || 0) * Number(oldItem?.price || 0);
        const nextQuantity = Math.max(0, priorQuantity) + Number(nextItem?.quantity || 0);
        const nextValue = Math.max(0, priorValue) + Number(nextItem?.quantity || 0) * Number(nextItem?.price || 0);
        logisticsState.branchStocks[branchId][itemId] = nextQuantity;
        logisticsState.branchCosts[branchId][itemId] = nextQuantity > 0 ? nextValue / nextQuantity : 0;
      }
      Object.assign(existingSupply, { invoiceNumber, receivedAt: receivedAt.toISOString(), comment: payload.comment, items, total, debt: Math.max(0, supplyMoney(total - paidTotal)), paymentStatus: total <= paidTotal ? "paid" : paidTotal > 0 ? "partial" : "unpaid" });
    }
    items.forEach((item) => {
      if (existingSupply) {
        supplier.prices ||= {};
        supplier.prices[branchId] ||= {};
        supplier.prices[branchId][item.itemId] = item.price;
        return;
      }
      const oldQuantity = branchStock(branchId, item.itemId);
      const oldCost = branchUnitCost(branchId, item.itemId);
      logisticsState.branchStocks[branchId][item.itemId] = oldQuantity + item.quantity;
      logisticsState.branchCosts[branchId][item.itemId] = (oldQuantity * oldCost + item.quantity * item.price) / (oldQuantity + item.quantity);
      supplier.prices ||= {};
      supplier.prices[branchId] ||= {};
      supplier.prices[branchId][item.itemId] = item.price;
    });
    const debt = Math.max(0, supplyMoney(total - paidTotal));
    if (!existingSupply) {
      const supply = { id: `supply-${Date.now()}`, number: nextDocumentNumber("ПСТ", logisticsState.supplies), documentType: "supply", branchId, supplierId: supplier.id, supplier: supplier.name, invoiceNumber, receivedAt: receivedAt.toISOString(), createdAt: new Date().toISOString(), createdBy: currentSession.name, receivedBy: currentSession.name, comment: payload.comment, items, total, paidTotal, debt, payments, paymentStatus: debt <= .0001 ? "paid" : paidTotal > 0 ? "partial" : "unpaid", status: "received" };
      logisticsState.supplies.unshift(supply);
    }
    let category = financeState.categories.find((entry) => entry.id === "finance-expense-purchases");
    if (!category) { category = { id: "finance-expense-purchases", name: "Поставки", kind: "expense", status: "active" }; financeState.categories.push(category); }
    payments.forEach((payment) => financeState.transactions.unshift({ id: `finance-transaction-${Date.now()}-${Math.random()}`, number: nextDocumentNumber("ФО", financeState.transactions), type: "expense", amount: payment.amount, occurredAt: payment.occurredAt, accountId: payment.accountId, categoryId: category.id, branchId, counterparty: supplier.name, comment: `Поставка ${supply.number}`, documentId: supply.id, automatic: true, createdAt: new Date().toISOString(), createdBy: currentSession.name }));
    saveLogisticsState();
    saveSuppliers();
    saveFinanceState();
    renderAll();
  }
  const wasEditing = Boolean(editingSupplyId);
  supplyDraftItems = [];
  supplyDraftPayments = [];
  editingSupplyId = null;
  supplyEditRequestSignature = "";
  supplyEditRequestId = "";
  $("#supplyModalTitle").textContent = "Добавление поставки";
  $("#saveSupplyButton").textContent = "Сохранить";
  $("#supplyWarehouse").disabled = currentRole === "branch" || branches.length < 2;
  $("#supplySupplier").disabled = false;
  $("#addSupplyPaymentButton").classList.remove("hidden");
  $(".supply-payment-section").classList.remove("hidden");
  $(".supply-meta-payment").classList.remove("hidden");
  $("#supplyModal").classList.add("hidden");
  switchView("inventory");
  switchStockTab("supplies");
  showToast(wasEditing ? `Поставка обновлена: ${items.length} позиций на ${money(total)}` : `Поставка проведена: ${items.length} позиций на ${money(total)}`);
}

function populateWriteoffForm() {
  populateBranchSelect($("#writeoffBranch"));
  $("#writeoffIngredient").innerHTML = allStockSources().map(entity=>`<option value="${escapeHtml(entity.id)}">${escapeHtml(entity.name)} · ${decimal(catalogDisplayQuantity(availableEntityStock(entity),entity.unit),3)} ${escapeHtml(catalogDisplayUnit(entity.unit))}</option>`).join('');
  updateWriteoffCalculation();
}

function updateWriteoffCalculation() {
  const ingredient = stockEntityById($("#writeoffIngredient").value) || ingredients[0] || products[0];
  const quantity = Math.max(0, Number($("#writeoffQuantity").value || 0));
  if (!ingredient) return;
  $("#writeoffUnit").textContent = catalogDisplayUnit(ingredient.unit);
  const unitCost = serverMode ? branchUnitCost($("#writeoffBranch").value,ingredient.id) : ingredient.averageCost;
  $("#writeoffCost").textContent = money(quantity * catalogDisplayPrice(unitCost,ingredient.unit));
}

async function saveWriteoff() {
  if (!canAccessStockTab("writeoff") || $("#saveWriteoffButton").disabled) return;
  const ingredient = stockEntityById($("#writeoffIngredient").value);
  const displayQuantity = Math.max(0, Number($("#writeoffQuantity").value || 0));
  if (!ingredient || !displayQuantity) return;
  const quantity = catalogStoredQuantity(displayQuantity,ingredient.unit);
  if(serverMode){
    const button=$("#saveWriteoffButton");button.disabled=true;
    try {
      const response=await runServerAction('stock.writeoff',{branchId:$('#writeoffBranch').value,itemId:ingredient.id,quantity,reason:$('#writeoffReason').value});
      if(response){$('#writeoffModal').classList.add('hidden');switchStockTab('writeoff');showToast('Списание проведено и сохранено на сервере');}
    } finally {button.disabled=false;}
    return;
  }
  if (quantity > availableEntityStock(ingredient)) {
    showToast(`Недостаточно остатка: доступно ${decimal(catalogDisplayQuantity(availableEntityStock(ingredient),ingredient.unit), 3)} ${catalogDisplayUnit(ingredient.unit)}`);
    return;
  }
  const total = quantity * ingredient.averageCost;
  ingredient.stock -= quantity;
  if (isProductEntity(ingredient)) saveProducts();
  else saveIngredients();
  addDocument("writeoff", {
    warehouse: "Склад точки Манаса",
    reason: $("#writeoffReason").value,
    description: `${ingredient.name} · ${decimal(displayQuantity, 3)} ${catalogDisplayUnit(ingredient.unit)}`,
    total,
    items: [{ itemId: ingredient.id, itemType: isProductEntity(ingredient) ? "product" : "ingredient", quantity, price: ingredient.averageCost }]
  });
  $("#writeoffModal").classList.add("hidden");
  renderAll();
  switchStockTab("writeoff");
  showToast("Списание проведено и отражено в движении склада");
}

function populateProductionForm() {
  $("#productionRecipe").innerHTML = recipes.map((recipe) => `<option value="${recipe.id}">${recipe.name}</option>`).join("");
  updateProductionPreview();
}

function updateProductionPreview() {
  const recipe = recipes.find((entry) => entry.id === Number($("#productionRecipe").value)) || recipes[0];
  const quantity = Math.max(1, Number($("#productionQuantity").value || 1));
  if (!recipe) return;
  $("#productionCost").textContent = money(recipeCost(recipe) * quantity);
  $("#productionPreview").innerHTML = stockRecipeComponents(recipe).map((component) => {
    const ingredient = componentSource(component);
    const required = componentGross(component) / 1000 * quantity;
    const available = ingredient ? availableStock(ingredient) : 0;
    const storedRequired = storedComponentQuantity(component,required);
    return `<div><span>${ingredient?.name || "Не найден"}</span><b class="${storedRequired > available ? "low" : ""}">${decimal(required, 3)} ${escapeHtml(catalogDisplayUnit(ingredient?.unit || "ед."))} <small>из ${decimal(catalogDisplayQuantity(available,ingredient?.unit || 'кг'), 3)}</small></b></div>`;
  }).join("");
}

function saveProduction() {
  if (!hasRole("owner", "branch")) return;
  const recipe = recipes.find((entry) => entry.id === Number($("#productionRecipe").value));
  const quantity = Math.max(1, Math.round(Number($("#productionQuantity").value || 1)));
  if (!recipe) return;
  const shortage = stockRecipeComponents(recipe).find((component) => {
    const ingredient = componentSource(component);
    return !ingredient || storedComponentQuantity(component,componentGross(component) / 1000 * quantity) > availableStock(ingredient);
  });
  if (shortage) {
    showToast(`Недостаточно «${ingredientById(shortage.ingredientId)?.name || "ингредиента"}» для производства`);
    return;
  }
  const total = recipeCost(recipe) * quantity;
  stockRecipeComponents(recipe).forEach((component) => {
    const ingredient = componentSource(component);
    ingredient.stock -= storedComponentQuantity(component,componentGross(component) / 1000 * quantity);
  });
  saveIngredients();
  addDocument("production", {
    warehouse: $("#productionWarehouse").value,
    recipeId: recipe.id,
    recipeName: recipe.name,
    quantity,
    total,
    description: `${recipe.name} · ${quantity} порц. · готово ${finishedStock(recipe.id) + quantity} порц.`,
    items: stockRecipeComponents(recipe).map((component) => ({ ingredientId: component.ingredientId, quantity: storedComponentQuantity(component,componentGross(component) / 1000 * quantity) }))
  });
  $("#productionModal").classList.add("hidden");
  renderAll();
  switchStockTab("production");
  showToast(`Произведено ${quantity} порций «${recipe.name}»`);
}

function inventoryCategories() {
  return [...new Set(allStockSources().map((entity) => entity.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru"));
}

function inventorySnapshotItems(branchId, scope, category) {
  return allStockSources()
    .filter((entity) => scope === "full" || entity.category === category)
    .map((entity) => ({ itemId: entity.id, book: branchStock(branchId, entity.id), actual: null, unitCost: branchUnitCost(branchId, entity.id) }));
}

function showInventorySetup() {
  if (!["branch","owner"].includes(currentRole) && !testMode) { showToast("Инвентаризацию начинает управляющий точки"); return; }
  const branchId = currentSession.branchId || pendingOwnerObjectScope || branches[0]?.id;
  const activeInventory = inventoryLockForBranch(branchId);
  if (activeInventory && currentRole !== "owner") { openInventoryDocument(activeInventory.id); return; }
  currentInventoryId = null;
  $("#inventoryModalEyebrow").textContent = "Контроль остатков точки";
  $("#inventoryModalTitle").textContent = "Новая инвентаризация";
  $("#inventoryWarehouse").disabled = currentRole !== "owner";
  $("#inventoryWarehouse").innerHTML = (currentRole === "owner" ? branches : branches.filter(b=>b.id===branchId)).map(b=>`<option value="${escapeHtml(b.id)}" ${b.id===branchId ? "selected" : ""}>${escapeHtml(b.name)}</option>`).join("");
  $("#inventoryScope").value = "full";
  $("#inventoryCountedAt").value = "";
  $("#inventoryCountedAt").disabled = false;
  $("#inventorySelection").classList.add("hidden");
  prepareInventorySelection();
  $("#inventoryCategory").innerHTML = inventoryCategories().map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  $("#inventoryCategory").disabled = true;
  $("#inventoryResponsible").value = currentSession.name;
  $("#inventorySetup").classList.remove("hidden");
  $("#inventoryCountWorkspace").classList.add("hidden");
  $("#startInventoryButton").classList.remove("hidden");
  ["#cancelInventoryButton", "#saveInventoryDraftButton", "#submitInventoryButton", "#returnInventoryButton", "#postInventoryButton"].forEach((selector) => $(selector).classList.add("hidden"));
  $("#inventoryModal").classList.remove("hidden");
}

function openInventoryForm(inventoryId = null) {
  switchView("inventory");
  switchStockTab("inventories");
  if (inventoryId) { openInventoryDocument(inventoryId); return; }
  showInventorySetup();
}

async function startInventoryCount() {
  if (!["branch","owner"].includes(currentRole) && !testMode) return;
  const branchId = $("#inventoryWarehouse").value;
  const existing = inventoryLockForBranch(branchId);
  if (existing) { openInventoryDocument(existing.id); return; }
  const responsible = $("#inventoryResponsible").value.trim();
  if (!responsible) { showToast("Укажите ответственного за подсчёт"); return; }
  const scope = $("#inventoryScope").value;
  const category = scope === "category" ? $("#inventoryCategory").value : "";
  const items = inventorySnapshotItems(branchId, scope === "category" ? scope : "full", category);
  if (!items.length) { showToast("В выбранной категории нет продуктов"); return; }
  if (serverMode) {
    const response = await runServerAction("inventory.start", { branchId, scope, category, responsible, itemIds:[...document.querySelectorAll("[data-inventory-select]:checked")].map(el=>el.value), countedAt:$("#inventoryCountedAt").value ? new Date($("#inventoryCountedAt").value).toISOString() : null });
    if (!response) return;
    openInventoryDocument(response.entity?.id);
    showToast("Подсчёт начат, движения по точке приостановлены");
    return;
  }
  const number = nextDocumentNumber("ИНВ", logisticsState.inventories);
  const inventory = {
    id: `inventory-${Date.now()}`,
    number,
    branchId,
    scope,
    category,
    responsible,
    status: "counting",
    items,
    comment: "",
    createdAt: new Date().toISOString(),
    createdBy: currentSession.name
  };
  logisticsState.inventories.unshift(inventory);
  saveLogisticsState();
  renderAll();
  openInventoryDocument(inventory.id);
  showToast(`${number}: подсчёт начат, движения по точке приостановлены`);
}

function openInventoryDocument(inventoryId) {
  const inventory = inventoryById(inventoryId);
  if (!inventory) return;
  if (currentRole === "branch" && currentSession.branchId !== inventory.branchId) { showToast("Документ относится к другой точке"); return; }
  currentInventoryId = inventory.id;
  const branch = branchById(inventory.branchId);
  const editable = (["branch","owner"].includes(currentRole) || testMode) && ["counting", "returned"].includes(inventory.status);
  const review = (currentRole === "owner" || testMode) && inventory.status === "submitted";
  const isLocked = ["counting", "submitted", "returned"].includes(inventory.status);
  $("#inventoryModalEyebrow").textContent = inventory.status === "submitted" ? "Проверка инвентаризации" : "Контроль остатков точки";
  $("#inventoryModalTitle").textContent = `${inventory.number} · ${inventoryStatusLabel(inventory.status)}`;
  $("#inventorySetup").classList.add("hidden");
  $("#inventoryCountWorkspace").classList.remove("hidden");
  $("#inventoryDocumentMeta").innerHTML = `<div><span>Точка</span><strong>${escapeHtml(branch?.name || "Точка")}</strong></div><div><span>Проверка</span><strong>${escapeHtml(inventoryScopeLabel(inventory))}</strong><small>${inventory.items.length} ${pluralRu(inventory.items.length, "позиция", "позиции", "позиций")}</small></div><div><span>Ответственный</span><strong>${escapeHtml(inventory.responsible)}</strong><small>${escapeHtml(inventory.createdBy)}</small></div><div><span>Начата</span><strong>${new Date(inventory.countedAt || inventory.createdAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</strong><small>${inventory.submittedAt ? `отправлена ${new Date(inventory.submittedAt).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}` : "черновик точки"}</small></div>`;
  $("#inventoryLockNote").classList.toggle("hidden", !isLocked);
  $("#inventoryLockNote").classList.toggle("returned", inventory.status === "returned");
  $("#inventoryLockNote").innerHTML = inventory.status === "returned"
    ? `${uiIcon("checklist")}<div><strong>Главный администратор вернул документ на пересчёт</strong><small>${escapeHtml(inventory.reviewComment || "Уточните фактические количества и отправьте повторно.")}</small></div>`
    : inventory.status === "submitted"
      ? `${uiIcon("alert")}<div><strong>Документ отправлен на проверку</strong><small>Складские движения точки приостановлены до решения главного администратора.</small></div>`
      : `${uiIcon("alert")}<div><strong>Остатки точки зафиксированы</strong><small>Поставки, перемещения и производство временно заблокированы.</small></div>`;
  $("#inventoryCountSearch").value = "";
  $("#inventoryCountFilter").value = "all";
  renderInventoryCountTable(inventory, editable);
  $("#inventoryCommentLabel").textContent = editable ? "Комментарий управляющего" : "Комментарий управляющего к подсчёту";
  $("#inventoryComment").value = inventory.comment || "";
  $("#inventoryComment").readOnly = !editable;
  $("#inventoryReviewField").classList.toggle("hidden", !review && !inventory.reviewComment);
  $("#inventoryReviewComment").value = inventory.reviewComment || "";
  $("#inventoryReviewComment").readOnly = !review;
  $("#startInventoryButton").classList.add("hidden");
  $("#cancelInventoryButton").classList.toggle("hidden", !editable);
  $("#saveInventoryDraftButton").classList.toggle("hidden", !editable);
  $("#submitInventoryButton").classList.toggle("hidden", !editable);
  $("#returnInventoryButton").classList.toggle("hidden", !review);
  $("#postInventoryButton").classList.toggle("hidden", !review);
  updateInventoryDifference();
  filterInventoryCount();
  $("#inventoryModal").classList.remove("hidden");
}

function inventoryItemInfo(item) {
  const entity = logisticsItem(item.itemId);
  const storageUnit = item.unit || entity?.unit || "ед.";
  return {
    name: item.name || entity?.name || "Позиция",
    unit: catalogDisplayUnit(storageUnit),
    storageUnit,
    category: item.lotId ? "Раздача" : item.category || entity?.category || ""
  };
}

function inventoryDateLabel(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime()) ? date.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
}

function inventoryVariance(actual, book) {
  return actual == null || !Number.isFinite(actual) ? null
    : Math.round(actual * 1000) === Math.round(Number(book || 0) * 1000) ? 0 : actual - Number(book || 0);
}

function inventoryMovementCell(item, index, field, bucket, monetary = false) {
  const summary = item.movementSummary;
  const value = summary?.available ? summary[field] : null;
  if (value == null) return '<span class="inventory-muted">—</span>';
  const label = monetary ? money(value) : decimal(catalogDisplayQuantity(value,inventoryItemInfo(item).storageUnit), 3);
  if (!summary.entries?.some(entry => entry.bucket === bucket)) return label;
  const titles = { incoming: "Поступления", outgoing: "Расход", writeoff: "Списания", adjustment: "Корректировки" };
  return `<button type="button" class="inventory-movement-link" data-inventory-movement="${index}" data-movement-bucket="${bucket}" aria-label="${escapeHtml(`${titles[bucket]}: ${inventoryItemInfo(item).name}`)}">${label}${uiIcon("chevron")}</button>`;
}

function renderInventoryCountTable(inventory, editable) {
  const serving = inventory.scope === "serving";
  const headings = ["Наименование", ...(!serving ? ["Последняя проверка", "Нач. остаток", "Поступления", "Расход", "Списано", "Списано, сом", "Корректировки"] : []), "Учётный остаток", "Факт. остаток", "Сумма факта", "Разница", "Разница, сом"];
  const cells = inventory.items.map((item, index) => {
    const entity = inventoryItemInfo(item);
    const summary = item.movementSummary;
    const actual = item.actual == null ? "" : Number(catalogDisplayQuantity(item.actual,entity.storageUnit).toFixed(3));
    const book = catalogDisplayQuantity(item.book,entity.storageUnit);
    const cell = (label, html, className = "") => `<td data-label="${label}" class="${className}">${html}</td>`;
    return `<tr class="inventory-count-row" data-inventory-item="${escapeHtml(String(item.itemId))}" data-book-stock="${book}" data-unit-cost="${catalogDisplayPrice(item.unitCost || 0,entity.storageUnit)}">
      <th scope="row" class="inventory-item-name"><strong>${escapeHtml(entity.name)}</strong><small>${escapeHtml(entity.category)} · ${escapeHtml(entity.unit)}</small></th>
      ${!serving ? cell("Последняя проверка", escapeHtml(inventoryDateLabel(summary?.lastCountAt)), "inventory-last-count")
        + cell("Нач. остаток", summary?.available ? decimal(catalogDisplayQuantity(summary.opening,entity.storageUnit), 3) : "—")
        + cell("Поступления", inventoryMovementCell(item, index, "incoming", "incoming"))
        + cell("Расход", inventoryMovementCell(item, index, "outgoing", "outgoing"))
        + cell("Списано", inventoryMovementCell(item, index, "writtenOff", "writeoff"))
        + cell("Списано, сом", inventoryMovementCell(item, index, "writtenOffCost", "writeoff", true))
        + cell("Корректировки", inventoryMovementCell(item, index, "adjustments", "adjustment")) : ""}
      ${cell("Учётный остаток", `<strong>${decimal(book, 3)}</strong>`, "inventory-book-cell")}
      ${cell("Факт. остаток", `<input class="inventory-actual" type="number" inputmode="decimal" min="0" step="0.001" value="${actual}" placeholder="Введите" aria-label="${escapeHtml(`Фактический остаток: ${entity.name}, ${entity.unit}`)}" ${editable ? "" : "readonly"}>`, "inventory-actual-cell")}
      ${cell("Сумма факта", '<span class="inventory-actual-value">—</span>')}
      ${cell("Разница", '<strong class="inventory-diff">—</strong>')}
      ${cell("Разница, сом", '<strong class="inventory-diff-value">—</strong>')}
    </tr>`;
  }).join("");
  $("#inventoryCountList").innerHTML = `<table class="inventory-count-table ${serving ? "inventory-serving-table" : ""}"><thead><tr>${headings.map((heading) => `<th scope="col">${heading}</th>`).join("")}</tr></thead><tbody>${cells}</tbody></table>`;
  const missingHistory = !serving && inventory.items.some(item => !item.movementSummary?.available);
  const reconstructed = inventory.items.some(item => item.movementSummary?.available && item.movementSummary.openingBasis === "reconstructed");
  $("#inventoryHistoryNote").textContent = serving
    ? "Учёт принятой раздачи. Ингредиенты списаны при производстве и повторно не учитываются."
    : missingHistory ? "В этом документе часть расшифровок не сохранена. Полная история фиксируется для новых инвентаризаций."
    : reconstructed ? "Начальный остаток восстановлен по истории движений. Значения со стрелкой открывают расшифровку." : "Значения со стрелкой открывают расшифровку движений с предыдущей проверки.";
  $("#inventoryHistoryNote").classList.remove("hidden");
}

function filterInventoryCount(keepEditing = false) {
  const query = $("#inventoryCountSearch").value.trim().toLocaleLowerCase();
  const filter = $("#inventoryCountFilter").value;
  let visible = 0;
  let counted = 0;
  const rows = [...document.querySelectorAll("#inventoryCountList .inventory-count-row")];
  rows.forEach(row => {
    const input = row.querySelector(".inventory-actual");
    const actual = input.value === "" ? null : Number(input.value);
    const isCounted = actual != null && Number.isFinite(actual) && actual >= 0;
    if (isCounted) counted += 1;
    const difference = inventoryVariance(actual, Number(row.dataset.bookStock));
    const matches = filter === "all" || (filter === "uncounted" && !isCounted) || (filter === "counted" && isCounted) || (filter === "different" && isCounted && difference !== 0);
    const editing = keepEditing === true && row.contains(document.activeElement);
    row.hidden = !editing && (!matches || !row.querySelector(".inventory-item-name").textContent.toLocaleLowerCase().includes(query));
    if (!row.hidden) visible += 1;
  });
  $("#inventoryCountProgress").textContent = `Подсчитано: ${counted} из ${rows.length}`;
  $("#inventoryCountEmpty").classList.toggle("hidden", visible > 0);
}

function inventoryDocumentRows(inventory) {
  const inputs = currentInventoryId === inventory.id ? new Map([...document.querySelectorAll("#inventoryCountList .inventory-count-row")].map(row => [row.dataset.inventoryItem, row.querySelector(".inventory-actual").value])) : new Map();
  return inventory.items.map(item => {
    const info = inventoryItemInfo(item);
    const raw = inputs.has(String(item.itemId)) ? inputs.get(String(item.itemId)) : item.actual;
    const storedActual = raw == null || raw === "" ? null : inputs.has(String(item.itemId)) ? catalogStoredQuantity(Number(raw),info.storageUnit) : Number(raw);
    const actual = storedActual == null ? null : catalogDisplayQuantity(storedActual,info.storageUnit);
    const book = catalogDisplayQuantity(item.book,info.storageUnit);
    const unitCost = catalogDisplayPrice(item.unitCost || 0,info.storageUnit);
    const difference = inventoryVariance(actual, book);
    return { ...item, ...info, book, unitCost, actual, difference, actualValue: actual == null ? null : actual * unitCost, differenceValue: difference == null ? null : difference * unitCost };
  });
}

function openInventoryMovement(index, bucket) {
  const inventory = inventoryById(currentInventoryId);
  const item = inventory?.items[Number(index)];
  const summary = item?.movementSummary;
  if (!summary?.available) return;
  const titles = { incoming: "Поступления", outgoing: "Расход", writeoff: "Списания", adjustment: "Корректировки" };
  if (!titles[bucket]) return;
  const types = { preparation_production: "Производство п/ф", warehouse_writeoff: "Списание со склада", supplier_receipt: "Поставка", transfer_in: "Перемещение на точку", transfer_out: "Перемещение с точки", production_consumption: "Производство", sale: "Продажа товара", sale_consumption: "Продажа блюда", sale_refund: "Возврат продажи", sales_import: "Импорт продаж", external_sale: "Импорт продаж", writeoff: "Списание", inventory_adjustment: "Инвентаризация", ingredient_count: "Пересчёт смены" };
  const entries = (summary.entries || []).filter(entry => entry.bucket === bucket);
  const entity = inventoryItemInfo(item);
  $("#inventoryMovementTitle").textContent = `${titles[bucket]} · ${entity.name}`;
  $("#inventoryMovementSubtitle").textContent = `${summary.lastCountAt ? `После проверки ${inventoryDateLabel(summary.lastCountAt)}` : "По сохранённой истории"} · до ${inventoryDateLabel(summary.asOf || inventory.countedAt || inventory.createdAt)}`;
  let quantity = 0;
  let cost = 0;
  let knownCost = true;
  $("#inventoryMovementBody").innerHTML = `<div class="inventory-movement-table-wrap"><table><thead><tr><th>Дата</th><th>Операция</th><th>Количество</th><th>Стоимость</th><th>Сотрудник</th></tr></thead><tbody>${entries.map(entry => {
    quantity += catalogDisplayQuantity(entry.quantity,entity.storageUnit);
    if (entry.cost == null) knownCost = false;
    else cost += Number(entry.cost);
    const document = entry.documentNumber && entry.documentNumber !== "POS" ? entry.documentNumber : "";
    return `<tr><td>${escapeHtml(inventoryDateLabel(entry.date))}</td><td><strong>${escapeHtml(types[entry.movementType] || titles[bucket])}${document ? ` · ${escapeHtml(document)}` : ""}</strong>${entry.dishName ? `<small>${escapeHtml(entry.dishName)}</small>` : ""}</td><td>${decimal(catalogDisplayQuantity(entry.quantity,entity.storageUnit), 3)} ${escapeHtml(entity.unit)}</td><td>${entry.cost == null ? "—" : money(entry.cost)}</td><td>${escapeHtml(entry.actor || "—")}</td></tr>`;
  }).join("")}</tbody></table></div><footer><span>${entries.length} ${pluralRu(entries.length, "операция", "операции", "операций")}</span><strong>${decimal(quantity, 3)} ${escapeHtml(entity.unit)}</strong><strong>${knownCost ? money(cost) : "Стоимость не сохранена"}</strong></footer>`;
  const dialog = $("#inventoryMovementDialog");
  if (!dialog.open) dialog.showModal();
}

async function exportInventoryDocument() {
  const inventory = inventoryById(currentInventoryId);
  if (!inventory) return;
  if (!serverMode) { showToast("Экспорт доступен для сохранённых документов на сервере"); return; }
  const button = $("#exportInventoryButton");
  button.disabled = true;
  try {
    const items = inventoryDocumentRows(inventory).map(item => ({ itemId: item.itemId, actual: item.actual == null ? null : catalogStoredQuantity(item.actual,item.storageUnit) }));
    if (items.some(item => item.actual != null && (!Number.isFinite(item.actual) || item.actual < 0))) { showToast("Проверьте фактические остатки"); return; }
    const report = await AshkanaApi.exportInventory(inventory.id, ["counting", "returned"].includes(inventory.status) ? items : undefined);
    const bytes = Uint8Array.from(atob(report.xlsx), character => character.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = report.filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) { showToast(error.message || "Не удалось выгрузить инвентаризацию"); }
  finally { button.disabled = false; }
}

function inventoryPrintHtml(inventory) {
  const rows = inventoryDocumentRows(inventory);
  const serving = inventory.scope === "serving";
  let surplus = 0, shortage = 0;
  rows.forEach(item => { if (item.differenceValue > 0) surplus += item.differenceValue; else if (item.differenceValue < 0) shortage -= item.differenceValue; });
  const quantity = (value, unit) => value == null ? "—" : decimal(catalogDisplayQuantity(value,unit), 3);
  const displayedQuantity = value => value == null ? "—" : decimal(value, 3);
  const amount = value => value == null ? "—" : money(value);
  const heading = ["Наименование", "Ед.", ...(!serving ? ["Нач. остаток", "Приход", "Расход", "Списано", "Корректировки"] : []), "Учёт", "Факт", "Сумма факта", "Разница", "Разница, сом"];
  return `<!doctype html><html lang="ru"><meta charset="utf-8"><title>${escapeHtml(inventory.number)} · Oimo</title><style>@page{size:A4 landscape;margin:12mm}body{font:11px Arial,sans-serif;color:#302b32}h1{font-size:20px;margin-bottom:8px}p{line-height:1.5}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{padding:7px 5px;border-bottom:1px solid #ded8dc;text-align:right}th:first-child,td:first-child{text-align:left}thead{display:table-header-group}th{background:#f1e9f0}tr{break-inside:avoid}footer{margin-top:20px;display:flex;gap:30px;justify-content:flex-end}.note{color:#716a73;font-size:10px}</style><body><h1>${escapeHtml(inventory.number)} · Инвентаризация</h1><p>${escapeHtml(branchById(inventory.branchId)?.name || "Точка")} · ${escapeHtml(inventoryDateLabel(inventory.countedAt || inventory.createdAt))}<br>Ответственный: ${escapeHtml(inventory.responsible || "—")} · ${escapeHtml(inventoryStatusLabel(inventory.status))}</p><table><thead><tr>${heading.map(text => `<th>${text}</th>`).join("")}</tr></thead><tbody>${rows.map(item => {
    const s = item.movementSummary?.available ? item.movementSummary : {};
    const values = [item.name, item.unit, ...(!serving ? [quantity(s.opening,item.storageUnit), quantity(s.incoming,item.storageUnit), quantity(s.outgoing,item.storageUnit), quantity(s.writtenOff,item.storageUnit), quantity(s.adjustments,item.storageUnit)] : []), displayedQuantity(item.book), displayedQuantity(item.actual), amount(item.actualValue), displayedQuantity(item.difference), amount(item.differenceValue)];
    return `<tr>${values.map(value => `<td>${escapeHtml(String(value))}</td>`).join("")}</tr>`;
  }).join("")}</tbody></table><p class="note">Подсчитано: ${rows.filter(item => item.actual != null).length} из ${rows.length}. ${escapeHtml($("#inventoryHistoryNote").textContent.replace("Значения со стрелкой открывают расшифровку.", ""))}</p><footer><span>Излишки: <b>${money(surplus)}</b></span><span>Недостача: <b>${money(shortage)}</b></span><span>Итого: <b>${money(surplus - shortage)}</b></span></footer></body></html>`;
}

function printInventoryDocument() {
  const inventory = inventoryById(currentInventoryId);
  if (!inventory) return;
  const printWindow = window.open("", "_blank", "width=1100,height=800");
  if (!printWindow) { showToast("Браузер заблокировал окно печати"); return; }
  printWindow.opener = null;
  printWindow.document.write(inventoryPrintHtml(inventory));
  printWindow.document.close();
  setTimeout(() => { printWindow.focus(); printWindow.print(); }, 250);
}

function syncInventoryCount(inventory) {
  document.querySelectorAll(".inventory-count-row").forEach((row) => {
    const item = inventory.items.find((entry) => String(entry.itemId) === row.dataset.inventoryItem);
    if (!item) return;
    const raw = row.querySelector(".inventory-actual").value.trim();
    item.actual = raw === "" ? null : catalogStoredQuantity(Math.max(0, Number(raw)),inventoryItemInfo(item).storageUnit);
  });
  inventory.comment = $("#inventoryComment").value.trim();
}

function updateInventoryDifference() {
  let surplus = 0;
  let shortage = 0;
  const inventory = inventoryById(currentInventoryId);
  document.querySelectorAll(".inventory-count-row").forEach((row) => {
    const item = inventory?.items.find((entry) => String(entry.itemId) === row.dataset.inventoryItem);
    const storageUnit = item?.unit || stockEntityById(row.dataset.inventoryItem)?.unit || "";
    const unit = catalogDisplayUnit(storageUnit);
    const book = Number(row.dataset.bookStock || 0);
    const raw = row.querySelector(".inventory-actual").value.trim();
    const differenceElement = row.querySelector(".inventory-diff");
    const actualValue = row.querySelector(".inventory-actual-value");
    const differenceValue = row.querySelector(".inventory-diff-value");
    if (raw === "") {
      differenceElement.textContent = "—";
      differenceElement.className = "inventory-diff";
      if (actualValue) actualValue.textContent = "—";
      if (differenceValue) { differenceValue.textContent = "—"; differenceValue.className = "inventory-diff-value"; }
      return;
    }
    const actual = Math.max(0, Number(raw));
    const difference = Math.round(actual * 1000) === Math.round(book * 1000) ? 0 : actual - book;
    differenceElement.textContent = `${difference > 0 ? "+" : ""}${decimal(difference, 3)}${unit ? ` ${unit}` : ""}`;
    differenceElement.className = `inventory-diff ${difference > 0 ? "positive" : difference < 0 ? "negative" : ""}`;
    const amount = difference * Number(row.dataset.unitCost || 0);
    if (actualValue) actualValue.textContent = money(actual * Number(row.dataset.unitCost || 0));
    if (differenceValue) {
      differenceValue.textContent = `${amount > 0 ? "+" : amount < 0 ? "−" : ""}${money(Math.abs(amount))}`;
      differenceValue.className = `inventory-diff-value ${amount > 0 ? "positive" : amount < 0 ? "negative" : ""}`;
    }
    if (amount > 0) surplus += amount;
    else shortage += Math.abs(amount);
  });
  const net = surplus - shortage;
  $("#inventorySurplus").textContent = money(surplus);
  $("#inventoryShortage").textContent = money(shortage);
  $("#inventoryNetDifference").textContent = `${net > 0 ? "+" : net < 0 ? "−" : ""}${money(Math.abs(net))}`;
  $("#inventoryNetDifference").className = net > 0 ? "positive" : net < 0 ? "negative" : "";
}

async function saveInventoryDraft() {
  const inventory = inventoryById(currentInventoryId);
  if (!inventory || !["counting", "returned"].includes(inventory.status) || (!["branch","owner"].includes(currentRole) && !testMode)) return;
  syncInventoryCount(inventory);
  if (serverMode) {
    const response = await runServerAction("inventory.save", {
      id: inventory.id,
      comment: inventory.comment,
      items: inventory.items.map((item) => ({ itemId: item.itemId, actual: item.actual }))
    });
    if (!response) return;
    $("#inventoryModal").classList.add("hidden");
    switchStockTab("inventories");
    showToast(`${inventory.number}: черновик подсчёта сохранён`);
    return;
  }
  inventory.savedAt = new Date().toISOString();
  inventory.savedBy = currentSession.name;
  saveLogisticsState();
  $("#inventoryModal").classList.add("hidden");
  renderAll();
  switchStockTab("inventories");
  showToast(`${inventory.number}: черновик подсчёта сохранён`);
}

async function submitInventory() {
  const inventory = inventoryById(currentInventoryId);
  if (!inventory || !["counting", "returned"].includes(inventory.status) || (!["branch","owner"].includes(currentRole) && !testMode)) return;
  syncInventoryCount(inventory);
  const missing = inventory.items.find((item) => item.actual == null || !Number.isFinite(Number(item.actual)));
  if (missing) { showToast(`Введите фактическое количество: ${logisticsItem(missing.itemId)?.name || "позиция"}`); return; }
  if (serverMode) {
    const response = await runServerAction("inventory.submit", {
      id: inventory.id,
      comment: inventory.comment,
      items: inventory.items.map((item) => ({ itemId: item.itemId, actual: item.actual }))
    });
    if (!response) return;
    $("#inventoryModal").classList.add("hidden");
    switchView("inventory");
    switchStockTab("inventories");
    showToast(`${inventory.number}: инвентаризация отправлена главному администратору`);
    return;
  }
  inventory.status = "submitted";
  inventory.submittedAt = new Date().toISOString();
  inventory.submittedBy = currentSession.name;
  inventory.reviewComment = "";
  const totals = inventoryTotals(inventory);
  inventory.surplus = totals.surplus;
  inventory.shortage = totals.shortage;
  inventory.delta = totals.net;
  saveLogisticsState();
  $("#inventoryModal").classList.add("hidden");
  renderAll();
  switchView("inventory");
  switchStockTab("inventories");
  showToast(`${inventory.number}: инвентаризация отправлена главному администратору`);
}

async function cancelInventory() {
  const inventory = inventoryById(currentInventoryId);
  if (!inventory || !["counting", "returned"].includes(inventory.status) || (!["branch","owner"].includes(currentRole) && !testMode)) return;
  if (serverMode) {
    const response = await runServerAction("inventory.cancel", { id: inventory.id });
    if (!response) return;
    $("#inventoryModal").classList.add("hidden");
    switchStockTab("inventories");
    showToast(`${inventory.number}: документ отменён, складские движения доступны`);
    return;
  }
  inventory.status = "cancelled";
  inventory.cancelledAt = new Date().toISOString();
  inventory.cancelledBy = currentSession.name;
  saveLogisticsState();
  $("#inventoryModal").classList.add("hidden");
  renderAll();
  switchStockTab("inventories");
  showToast(`${inventory.number}: документ отменён, складские движения доступны`);
}

async function returnInventory() {
  const inventory = inventoryById(currentInventoryId);
  if (!inventory || inventory.status !== "submitted" || (currentRole !== "owner" && !testMode)) return;
  const comment = $("#inventoryReviewComment").value.trim();
  if (!comment) { showToast("Укажите причину возврата на пересчёт"); return; }
  if (serverMode) {
    const response = await runServerAction("inventory.return", { id: inventory.id, comment });
    if (!response) return;
    $("#inventoryModal").classList.add("hidden");
    switchStockTab("inventories");
    showToast(`${inventory.number}: возвращена точке на пересчёт`);
    return;
  }
  inventory.status = "returned";
  inventory.reviewComment = comment;
  inventory.returnedAt = new Date().toISOString();
  inventory.returnedBy = currentSession.name;
  saveLogisticsState();
  $("#inventoryModal").classList.add("hidden");
  renderAll();
  switchStockTab("inventories");
  showToast(`${inventory.number}: возвращена точке на пересчёт`);
}

async function postInventory() {
  const inventory = inventoryById(currentInventoryId);
  if (!inventory || inventory.status !== "submitted" || (currentRole !== "owner" && !testMode)) return;
  if (serverMode) {
    const response = await runServerAction("inventory.post", {
      id: inventory.id,
      comment: $("#inventoryReviewComment").value.trim()
    });
    if (!response) return;
    $("#inventoryModal").classList.add("hidden");
    switchView("inventory");
    switchStockTab("inventories");
    showToast(`${inventory.number}: проведена, остатки точки скорректированы`);
    return;
  }
  const changedItem = inventory.items.find((item) => Math.abs(branchStock(inventory.branchId, item.itemId) - Number(item.book || 0)) > .0001);
  if (changedItem) { showToast(`Остаток «${logisticsItem(changedItem.itemId)?.name || "позиции"}» изменился после начала — нужен новый подсчёт`); return; }
  logisticsState.branchStocks[inventory.branchId] ||= {};
  inventory.items.forEach((item) => { logisticsState.branchStocks[inventory.branchId][item.itemId] = Number(item.actual || 0); });
  const totals = inventoryTotals(inventory);
  inventory.status = "posted";
  inventory.postedAt = new Date().toISOString();
  inventory.postedBy = currentSession.name;
  inventory.reviewComment = $("#inventoryReviewComment").value.trim();
  inventory.surplus = totals.surplus;
  inventory.shortage = totals.shortage;
  inventory.delta = totals.net;
  inventory.total = totals.surplus + totals.shortage;
  saveLogisticsState();
  $("#inventoryModal").classList.add("hidden");
  renderAll();
  switchView("inventory");
  switchStockTab("inventories");
  showToast(`${inventory.number}: проведена, остатки точки скорректированы`);
}

function canAccessView(view) {
  if (currentRole === "owner") return true;
  if (currentSession.permissions && typeof currentSession.permissions === "object") {
    const permissionByView = { reports: "reports", recipes: "menu", inventory: "inventory", logistics: "production", finance: "finance", employees: "employees", registers: "registers", settings: "settings" };
    return Boolean(currentSession.permissions[permissionByView[view]]);
  }
  const staffRole = currentSession.staffRole || "branch_manager";
  if (staffRole === "production") return view === "logistics";
  if (staffRole === "storekeeper") return view === "inventory";
  if (["cashier", "waiter", "hall_admin"].includes(staffRole)) return false;
  if (staffRole === "marketer") return ["reports", "recipes"].includes(view);
  return ["inventory", "logistics", "employees", "registers"].includes(view);
}

function canAccessStockTab(tab) {
  if (currentRole === "owner") return ["overview", "inventories", "suppliers", "supplies", "packings", "point-transfers", "writeoff", "movement"].includes(tab);
  if (currentSession.permissions && typeof currentSession.permissions === "object") return Boolean(currentSession.permissions.inventory);
  if ((currentSession.staffRole || "branch_manager") === "production") return false;
  return ["overview", "inventories", "suppliers", "supplies", "point-transfers", "writeoff", "movement"].includes(tab);
}

function defaultRoleRoute() {
  if (currentRole === "branch" && currentSession.permissions && typeof currentSession.permissions === "object") {
    const routes = [["reports", "reports"], ["menu", "recipes"], ["inventory", "inventory/supplies"], ["production", "logistics"], ["finance", "finance"], ["employees", "employees"], ["registers", "registers"], ["settings", "settings"]];
    return routes.find(([permission]) => currentSession.permissions[permission])?.[1] || "inventory/supplies";
  }
  if (currentRole === "branch" && currentSession.staffRole === "production") return "logistics";
  if (currentRole === "branch" && currentSession.staffRole === "marketer") return "reports";
  if (currentRole === "branch") return "inventory/supplies";
  return "dashboard";
}

function renderOwnerPointContext() {
  if (currentRole !== "owner") return;
  $("#ownerScopeNavLabel").textContent = "Организация";
}

function renderOwnerObjectSelector() {
  if (currentRole !== "owner") return;
  pendingOwnerObjectScope = branches[0]?.id;
  renderOwnerPointContext();
}

function applyRoleWorkspace() {
  const sessionBranch = branchById(currentSession.branchId);
  document.querySelectorAll("[data-role-navigation]").forEach((navigation) => navigation.classList.toggle("hidden", navigation.dataset.roleNavigation !== currentRole));
  $("#sessionInitials").textContent = currentSession.initials;
  $("#sessionName").textContent = currentSession.name;
  $("#sessionRole").textContent = currentSession.roleLabel;
  $("#workspaceLabel").textContent = currentRole === "owner" ? (currentSession.tenantName || "аккаунт").toLowerCase() : sessionBranch?.name.toLowerCase() || currentSession.scope || "заведение";
  $("#branchNavLabel").textContent = sessionBranch?.name || currentSession.scope || "Заведение";
  const canOpenRegister = currentRole === "owner" || (currentRole === "branch" && (currentSession.permissions ? currentSession.permissions.posAccess : currentSession.staffRole === "branch_manager"));
  $("#cashierLink").classList.toggle("hidden", !canOpenRegister);
  $("#stockTabs").classList.toggle("hidden", currentRole !== "owner");
  if (currentRole === "branch") {
    $("#productionBranchSelect").disabled = true;
    $("#batchBranch").disabled = true;
    $("#requestBranch").disabled = true;
    document.querySelectorAll('[data-role-navigation="branch"] .nav-item').forEach((button) => {
      const [view, tab] = String(button.dataset.roleRoute || button.dataset.view || "").split("/");
      button.classList.toggle("hidden", !canAccessView(view) || (view === "inventory" && !canAccessStockTab(tab || "overview")));
    });
  }
  renderOwnerObjectSelector();
  if (currentRole !== "owner") {
    document.querySelectorAll(".admin-view").forEach((view) => {
      const viewName = view.id.replace("view-", "");
      if (!canAccessView(viewName)) view.remove();
    });
  }
}

function routeRoleWorkspace(route) {
  const [view, tab] = route.split("/");
  if (!canAccessView(view)) return routeRoleWorkspace(defaultRoleRoute());
  if (view === "inventory" && !canAccessStockTab(tab || "overview")) return routeRoleWorkspace(defaultRoleRoute());
  switchView(view);
  if (view === "inventory") switchStockTab(tab || "overview");
  document.querySelectorAll(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.roleRoute === `${view}/${tab || "overview"}` || (!button.dataset.roleRoute && button.dataset.view === view)));
}

const ownerNavSectionByView = {
  reports: "analytics",
  recipes: "menu",
  inventory: "stock",
  logistics: "stock",
  finance: "finance",
  marketing: "marketing",
  branches: "access",
  registers: "access",
  employees: "access",
  settings: "settings",
  integrations: "settings"
};

function mobileWorkspaceChoices() {
  const view = document.querySelector(".admin-view.active")?.id.replace("view-", "");
  const section = ownerNavSectionByView[view];
  const submenuId = { marketing: "marketingNavSubmenu", analytics: "analyticsNavSubmenu", menu: "menuSubnav", stock: "stockNavSubmenu", finance: "financeNavSubmenu", access: "accessNavSubmenu", settings: "settingsNavSubmenu" }[section];
  if (!submenuId) return [];
  const targets = { marketingTab: "marketing", menuPage: "recipes", ownerAnalyticsTab: "reports", ownerStockTab: "inventory", ownerFinanceTab: "finance", settingsTab: "settings" };
  return [...document.querySelectorAll(`#${submenuId} button`)].flatMap((button) => {
    const key = Object.keys(targets).find((name) => button.dataset[name]) || (button.dataset.view ? "view" : button.dataset.ownerAccessView ? "ownerAccessView" : "ownerView");
    const value = button.dataset[key];
    const targetView = targets[key] || value;
    if (!value || button.hidden || button.disabled || button.classList.contains("hidden") || !canAccessView(targetView)) return [];
    if (key === "ownerStockTab" && !canAccessStockTab(value)) return [];
    const selected = view === targetView && (["ownerView", "ownerAccessView", "view"].includes(key) || button.classList.contains("active"));
    return [{ value: `${key}:${value}`, label: button.textContent.trim(), selected, button }];
  });
}

function renderMobileWorkspaceNavigation() {
  const container = $("#mobileWorkspaceNavigation");
  const select = $("#mobileWorkspaceSelect");
  const choices = mobileWorkspaceChoices();
  container.classList.toggle("hidden", choices.length < 2);
  select.innerHTML = choices.map((choice) => `<option value="${escapeHtml(choice.value)}"${choice.selected ? " selected" : ""}>${escapeHtml(choice.label)}</option>`).join("");
  window.OimoMobileAdmin?.refresh();
}

function setOwnerNavSection(section, open) {
  const submenuId = { marketing: "marketingNavSubmenu", analytics: "analyticsNavSubmenu", menu: "menuSubnav", stock: "stockNavSubmenu", finance: "financeNavSubmenu", access: "accessNavSubmenu", settings: "settingsNavSubmenu" }[section];
  const submenu = submenuId ? $(`#${submenuId}`) : null;
  const trigger = document.querySelector(`[data-nav-section="${section}"]`);
  if (!submenu || !trigger) return;
  submenu.classList.toggle("visible", open);
  trigger.setAttribute("aria-expanded", String(open));
}

function openOwnerNavSection(section) {
  ["analytics", "menu", "stock", "finance", "marketing", "access", "settings"].forEach((name) => setOwnerNavSection(name, name === section));
}

function setMenuSubnav(open) {
  setOwnerNavSection("menu", open);
}

function syncOwnerNavigation(view) {
  if (currentRole !== "owner") return;
  const section = ownerNavSectionByView[view] || "";
  document.querySelectorAll("[data-nav-section]").forEach((button) => button.classList.toggle("active", button.dataset.navSection === section));
  document.querySelectorAll("[data-owner-access-view]").forEach((button) => button.classList.toggle("active", button.dataset.ownerAccessView === view));
  document.querySelectorAll("[data-owner-view]").forEach((button) => button.classList.toggle("active", button.dataset.ownerView === view));
  openOwnerNavSection(section);
}

function switchView(view) {
  if (!canAccessView(view)) view = defaultRoleRoute().split("/")[0];
  if (view === "dashboard") renderDashboard();
  document.querySelectorAll(".admin-view").forEach((section) => section.classList.toggle("active", section.id === `view-${view}`));
  document.querySelectorAll(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  syncOwnerNavigation(view);
  const activeButton = document.querySelector(`.nav-item[data-view="${view}"]`);
  const viewTitle = {
    dashboard: "Главная",
    reports: "Статистика",
    logistics: "Склад / Производство",
    inventory: "Склад / Остатки",
    finance: "Финансы / Прибыль и убытки",
    marketing: "Маркетинг",
    branches: "Доступ / Заведения",
    registers: "Доступ / Кассы",
    employees: "Доступ / Сотрудники",
    settings: "Настройки",
    integrations: "Настройки / Интеграции"
  }[view];
  $("#breadcrumbTitle").textContent = viewTitle || activeButton?.textContent.trim() || "Главная";
  if (view === "recipes") {
    const menuPage = document.querySelector("[data-menu-page].active")?.dataset.menuPage || "recipes";
    history.replaceState(null, "", `#menu/${menuPage}`);
  } else if (view === "reports") history.replaceState(null, "", `#reports/${activeAnalyticsTab}`);
  else if (view === "finance") history.replaceState(null, "", `#finance/${activeFinanceTab}`);
  else history.replaceState(null, "", `#${view}`);
  if (view === "marketing") window.OimoMarketing?.open();
  if (view === "integrations") window.TelegramIntegration?.open();
  if (view === "settings") window.CompanySettings.open(window.CompanySettings.currentTab);
  document.querySelector(".admin-content")?.scrollTo(0, 0);
}

const menuPageConfig = {
  products: { title: "Товары", description: "Готовые позиции, которые закупаются и продаются без приготовления", action: "Добавить товар" },
  recipes: { title: "Технологические карты", description: "Блюда, которые готовятся по рецепту и продаются гостям", action: "Добавить тех. карту" },
  preparations: { title: "Полуфабрикаты", description: "Заготовки из ингредиентов, которые используются в составе блюд", action: "Добавить полуфабрикат" },
  ingredients: { title: "Ингредиенты", description: "Сырьё, из которого готовятся блюда и полуфабрикаты", action: "Добавить ингредиент" },
  "menu-categories": { title: "Категории товаров и техкарт", description: "Общие группы меню для готовых товаров и блюд по техкарте", action: "Добавить категорию" },
  "ingredient-categories": { title: "Категории ингредиентов", description: "Группы сырья для складского учёта и инвентаризации", action: "Добавить категорию" },
  stations: { title: "Цеха", description: "Места приготовления, склады списания и печать заказов", action: "Добавить цех" }
};

function switchMenuPage(page) {
  if (["product-categories", "recipe-categories"].includes(page)) page = "menu-categories";
  const config = menuPageConfig[page] || menuPageConfig.recipes;
  if (!$("#view-recipes").classList.contains("active")) switchView("recipes");
  document.querySelectorAll(".menu-pane").forEach((pane) => pane.classList.toggle("active", pane.id === `menu-pane-${page}`));
  document.querySelectorAll("[data-menu-page]").forEach((button) => button.classList.toggle("active", button.dataset.menuPage === page));
  $("#menuPageTitle").textContent = config.title;
  $("#menuPageDescription").textContent = config.description;
  $("#menuPageActionButton").innerHTML = `${uiIcon("plus")}${escapeHtml(config.action)}`;
  $("#menuPageActionButton").dataset.menuAction = page;
  $("#breadcrumbTitle").textContent = `Меню / ${config.title}`;
  history.replaceState(null, "", `#menu/${page}`);
}

function showToast(message) {
  const toast = $("#adminToast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.add("hidden"), 2800);
}

function renderAll() {
  mountAdminFilters();
  renderNotifications();
  if (currentRole === "branch") {
    if (canAccessView("reports")) renderReports();
    if (canAccessView("recipes")) {
      renderMenuCategories();
      renderRecipes();
      renderProducts();
      renderPreparations();
      renderIngredientsMenu();
    }
    if (canAccessView("inventory")) {
      renderStock("branch");
      const activeStockTab = document.querySelector("[data-stock-tab].active")?.dataset.stockTab;
      if (activeStockTab && activeStockTab !== "overview") renderDocuments(activeStockTab);
    }
    if (canAccessView("logistics")) renderLogistics();
    if (canAccessView("finance")) renderFinance();
    if (canAccessView("employees")) renderEmployees();
    if (canAccessView("registers")) renderRegisters();
    return;
  }
  window.OimoMarketing?.render();
  renderDashboard();
  renderBranches();
  renderRegisters();
  renderEmployees();
  renderMenuCategories();
  renderRecipes();
  renderProducts();
  renderPreparations();
  renderIngredientsMenu();
  renderStock("branch");
  renderFinance();
  renderReports();
  renderLogistics();
  const activeStockTab = document.querySelector("[data-stock-tab].active")?.dataset.stockTab;
  if (activeStockTab === "suppliers") renderSuppliers();
  else if (activeStockTab && activeStockTab !== "overview") renderDocuments(activeStockTab);
}

$("#notificationButton").addEventListener("click", () => {
  const panel = $("#notificationPanel");
  const willOpen = panel.classList.contains("hidden");
  panel.classList.toggle("hidden", !willOpen);
  $("#notificationButton").setAttribute("aria-expanded", String(willOpen));
  if (willOpen) renderNotifications();
});
$("#markNotificationsRead").addEventListener("click", () => {
  buildNotifications().forEach((notification) => readNotificationIds.add(notification.id));
  saveReadNotificationIds();
  renderNotifications();
});
$("#notificationList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-notification-id]");
  if (!button) return;
  readNotificationIds.add(button.dataset.notificationId);
  saveReadNotificationIds();
  closeNotifications();
  const notification = buildNotifications().find(entry => entry.id === button.dataset.notificationId);
  routeRoleWorkspace(button.dataset.notificationRoute);
  if (notification?.custodyId) {
    $("#productionBranchSelect").value = notification.branchId;
    openCustodyJournal(notification.custodyId);
  }
  renderNotifications();
});
document.addEventListener("click", (event) => {
  if (!$("#notificationCenter").contains(event.target)) closeNotifications();
});
window.addEventListener("storage", (event) => {
  if (serverMode) return;
  if (event.key === branchesKey) {
    branches = loadBranches();
    logisticsState = loadLogisticsState();
    suppliers = loadSuppliers();
    renderOwnerObjectSelector();
  } else if (event.key === accessAccountsKey) {
    if (!checkCurrentBranchAccess()) return;
  } else if (event.key === logisticsKey) logisticsState = loadLogisticsState();
  else if (event.key === stateKey) ingredients = loadIngredients();
  else if (event.key === productsKey) products = loadProducts();
  else if (event.key === documentsKey) stockDocuments = loadDocuments();
  else if (event.key === suppliersKey) suppliers = loadSuppliers();
  else if (event.key === financeKey) financeState = loadFinanceState();
  else if (event.key === notificationReadKey) readNotificationIds = loadReadNotificationIds();
  else return;
  renderAll();
});

// Close the previous workspace before submenu handlers change the section.
$("#mobileWorkspaceSelect").addEventListener("change", (event) => {
  // Reuse permitted navigation targets and their existing handlers, including
  // closing an editor before changing sections. Recheck access on every change.
  const choice = mobileWorkspaceChoices().find((entry) => entry.value === event.target.value);
  if (choice) choice.button.click();
  renderMobileWorkspaceNavigation();
});
new MutationObserver(renderMobileWorkspaceNavigation).observe($("#mainNav"), {
  subtree: true, attributes: true, attributeFilter: ["class", "hidden", "disabled"]
});

$("#mainNav").addEventListener("click", (event) => {
  if (!event.target.closest("button")) return;
  if(document.querySelector('.modal-backdrop[aria-busy="true"]:not(.hidden)')){
    event.preventDefault();event.stopImmediatePropagation();showToast('Дождитесь завершения сохранения');return;
  }
  document.querySelectorAll(".modal-backdrop:not(.hidden), .side-drawer-backdrop:not(.hidden)").forEach((workspace) => workspace.classList.add("hidden"));
}, { capture: true });

$("#mainNav").addEventListener("click", (event) => {
  const roleButton = event.target.closest("[data-role-route]");
  if (roleButton) { routeRoleWorkspace(roleButton.dataset.roleRoute); return; }
  const sectionButton = event.target.closest("[data-nav-section]");
  if (sectionButton) {
    const section = sectionButton.dataset.navSection;
    const currentView = document.querySelector(".admin-view.active")?.id.replace("view-", "") || "dashboard";
    if (ownerNavSectionByView[currentView] === section) {
      const submenuId = { marketing: "marketingNavSubmenu", analytics: "analyticsNavSubmenu", menu: "menuSubnav", stock: "stockNavSubmenu", finance: "financeNavSubmenu", access: "accessNavSubmenu", settings: "settingsNavSubmenu" }[section];
      setOwnerNavSection(section, !sectionButton.closest(".role-navigation").querySelector(`#${submenuId}`).classList.contains("visible"));
      return;
    }
    if (section === "analytics") { switchView("reports"); switchAnalyticsTab(activeAnalyticsTab); }
    else if (section === "menu") switchMenuPage(document.querySelector("[data-menu-page].active")?.dataset.menuPage || "recipes");
    else if (section === "stock") { switchView("inventory"); switchStockTab(document.querySelector("[data-owner-stock-tab].active")?.dataset.ownerStockTab || "overview"); }
    else if (section === "finance") { switchView("finance"); switchFinanceTab(activeFinanceTab); }
    else if (section === "marketing") switchView("marketing");
    else if (section === "access") switchView("registers");
    else if (section === "settings") switchView("settings");
    return;
  }
  const button = event.target.closest("[data-view]");
  if (!button) return;
  switchView(button.dataset.view);
});
$("#menuSubnav").addEventListener("click", (event) => {
  const button = event.target.closest("[data-menu-page]");
  if (button) switchMenuPage(button.dataset.menuPage);
});
$("#analyticsNavSubmenu").addEventListener("click", (event) => {
  const button = event.target.closest("[data-owner-analytics-tab]");
  if (!button) return;
  switchView("reports");
  switchAnalyticsTab(button.dataset.ownerAnalyticsTab);
});
$("#stockNavSubmenu").addEventListener("click", (event) => {
  const viewButton = event.target.closest("[data-owner-view]");
  if (viewButton) { switchView(viewButton.dataset.ownerView); return; }
  const button = event.target.closest("[data-owner-stock-tab]");
  if (!button) return;
  switchView("inventory");
  switchStockTab(button.dataset.ownerStockTab);
});
$("#financeNavSubmenu").addEventListener("click", (event) => {
  const button = event.target.closest("[data-owner-finance-tab]");
  if (!button) return;
  switchView("finance");
  switchFinanceTab(button.dataset.ownerFinanceTab);
});
$("#accessNavSubmenu").addEventListener("click", (event) => {
  const button = event.target.closest("[data-owner-access-view]");
  if (button) switchView(button.dataset.ownerAccessView);
});
document.querySelectorAll("[data-view-jump]").forEach((button) => button.addEventListener("click", () => {
  switchView(button.dataset.viewJump);
  if (button.dataset.viewJump === "inventory") switchStockTab("overview");
}));
$("#view-dashboard").addEventListener("click", (event) => {
  const button = event.target.closest("[data-setup-route]");
  if (!button) return;
  const route = button.dataset.setupRoute;
  if (route === "pos") { openRegisterTerminal(); return; }
  if (route.startsWith("menu/")) { switchView("recipes"); switchMenuPage(route.split("/")[1]); return; }
  if (route.startsWith("inventory/")) { switchView("inventory"); switchStockTab(route.split("/")[1]); return; }
  switchView(route);
});
$("#analyticsTabs").addEventListener("click", (event) => {
  const button = event.target.closest("[data-analytics-tab]");
  if (button) switchAnalyticsTab(button.dataset.analyticsTab);
});
$("#financeTabs").addEventListener("click", (event) => {
  const button = event.target.closest("[data-finance-tab]");
  if (button) switchFinanceTab(button.dataset.financeTab);
});
$("#financePeriodPreset").addEventListener("change", () => { setFinancePeriod($("#financePeriodPreset").value); renderFinance(); });
[$("#financeDateFrom"), $("#financeDateTo"), $("#financeBranchFilter")].forEach((input) => input.addEventListener("change", () => {
  if (input !== $("#financeBranchFilter")) $("#financePeriodPreset").value = "custom";
  if ($("#financeDateFrom").value > $("#financeDateTo").value) $("#financeDateTo").value = $("#financeDateFrom").value;
  renderFinance();
}));
[$("#financeTransactionSearch"), $("#financeTransactionTypeFilter"), $("#financeTransactionAccountFilter")].forEach((input) => input.addEventListener(input.tagName === "INPUT" ? "input" : "change", () => renderFinanceTransactions(financeContext())));
$("#openFinanceTransactionButton").addEventListener("click", openFinanceTransactionForm);
$("#financeTransactionType").addEventListener("change", updateFinanceTransactionForm);
$("#financeTransactionAccount").addEventListener("change", syncFinanceTransactionBranch);
$("#saveFinanceTransactionButton").addEventListener("click", saveFinanceTransaction);
$("#exportFinanceButton").addEventListener("click", exportFinanceCsv);
$("#addFinanceAccountButton").addEventListener("click", () => openFinanceAccountForm());
$("#saveFinanceAccountButton").addEventListener("click", saveFinanceAccount);
$("#saveFinanceCategoryButton").addEventListener("click", saveFinanceCategory);
$("#view-finance").addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete-finance-transaction]");
  if (deleteButton) { deleteFinanceTransaction(deleteButton.dataset.deleteFinanceTransaction); return; }
  const accountButton = event.target.closest("[data-edit-finance-account]");
  if (accountButton) { openFinanceAccountForm(accountButton.dataset.editFinanceAccount); return; }
  const categoryButton = event.target.closest("[data-edit-finance-category]");
  if (categoryButton) { openFinanceCategoryForm("expense", categoryButton.dataset.editFinanceCategory); return; }
  const addCategoryButton = event.target.closest("[data-add-finance-category]");
  if (addCategoryButton) openFinanceCategoryForm(addCategoryButton.dataset.addFinanceCategory);
});
$("#reportPeriodPreset").addEventListener("change", () => {
  setReportPeriod($("#reportPeriodPreset").value);
  renderReports();
});
[$("#reportDateFrom"), $("#reportDateTo")].forEach((input) => input.addEventListener("change", () => {
  $("#reportPeriodPreset").value = "custom";
  if ($("#reportDateFrom").value > $("#reportDateTo").value) $("#reportDateTo").value = $("#reportDateFrom").value;
  renderReports();
}));
$("#reportBranchFilter").addEventListener("change", renderReports);
$("#reportGroupBy").addEventListener("change", renderAnalyticsSales);
$("#abcSearch").addEventListener("input", renderABC);
$("#abcTypeFilter").addEventListener("change", renderABC);
$("#abcCategoryFilter").addEventListener("change", renderABC);
$("#receiptSearch").addEventListener("input", renderReceipts);
$("#receiptPaymentFilter").addEventListener("change", renderReceipts);
$("#receiptCashierFilter").addEventListener("change", renderReceipts);
$("#receiptStatusFilter").addEventListener("change", renderReceipts);
$("#receiptsTable").addEventListener("click", (event) => {
  const target = event.target.closest("[data-receipt-open]");
  if (target) {
    expandedReceiptId = expandedReceiptId === target.dataset.receiptOpen ? null : target.dataset.receiptOpen;
    expandedReceiptTab = "bill";
    renderReceipts();
  }
  const tab = event.target.closest("[data-receipt-tab]");
  if (tab) { expandedReceiptTab = tab.dataset.receiptTab; renderReceipts(); }
});
$("#exportAnalyticsButton").addEventListener("click", exportAnalyticsCsv);
$("#printAnalyticsButton").addEventListener("click", () => {
  document.body.classList.add("print-analytics");
  window.print();
  setTimeout(() => document.body.classList.remove("print-analytics"), 100);
});
$("#recipeSearch").addEventListener("input", renderRecipes);
$("#recipeCategory").addEventListener("change", renderRecipes);
$("#recipeStationFilter").addEventListener("change", renderRecipes);
$("#productSearch").addEventListener("input", renderProducts);
$("#productCategoryFilter").addEventListener("change", renderProducts);
$("#productsTable").addEventListener("click", (event) => {
  if (event.target.closest("[data-inline-price-editor]")) {
    event.stopPropagation();
    return;
  }
  const priceButton = event.target.closest("[data-inline-catalog-price]");
  if (priceButton) {
    event.stopPropagation();
    beginInlineCatalogPriceEdit(priceButton);
    return;
  }
  const button = event.target.closest("[data-product-edit]");
  if (button) openProductForm(button.dataset.productEdit);
});
$("#preparationSearch").addEventListener("input", renderPreparations);
$("#preparationCategoryFilter").addEventListener("change", renderPreparations);
$("#preparationRecipeLinkFilter").addEventListener("change", renderPreparations);
$("#preparationsTable").addEventListener("click", (event) => {
  const produce = event.target.closest('[data-preparation-produce]');
  if(produce){openPreparationProduction(produce.dataset.preparationProduce);return;}
  const button = event.target.closest("[data-preparation-edit]");
  if (button) { openPreparationForm(button.dataset.preparationEdit); return; }
  const compose = event.target.closest('[data-preparation-compose]');
  if (compose) { openPreparationComposition(compose.dataset.preparationCompose); return; }
  const row = event.target.closest('[data-preparation-id]');
  if (row && !window.getSelection()?.toString()) openPreparationComposition(row.dataset.preparationId);
});
$('#closePreparationComposition').addEventListener('click', closePreparationComposition);
$('#preparationCompositionDone').addEventListener('click', closePreparationComposition);
$('#editPreparationComposition').addEventListener('click', () => openPreparationForm(currentPreparationId));
$('#preparationCompositionDrawer').addEventListener('click', event => { if (event.target === $('#preparationCompositionDrawer')) closePreparationComposition(); });
$("#ingredientSearch").addEventListener("input", renderIngredientsMenu);
$("#ingredientsTable").addEventListener("click", (event) => {
  const button = event.target.closest("[data-ingredient-edit]");
  if (button) openIngredientForm(button.dataset.ingredientEdit);
});
$("#menuCategoriesTable").addEventListener("click", (event) => {
  const button = event.target.closest("[data-menu-category-edit]");
  if (button) openCategoryForm("menu", button.dataset.menuCategoryEdit);
});
$("#ingredientCategoriesTable").addEventListener("click", (event) => {
  const nameButton = event.target.closest('[data-ingredient-category-name]');
  if(nameButton){
    const index=ingredientCategories.indexOf(nameButton.dataset.ingredientCategoryName);
    if(index>=0)openCategoryForm('ingredient',index);
    return;
  }
  const button = event.target.closest("[data-ingredient-category-edit]");
  if (button) openCategoryForm("ingredient", button.dataset.ingredientCategoryEdit);
});
$("#stationsTable").addEventListener("click", (event) => {
  const button = event.target.closest("[data-station-edit]");
  if (button) openStationForm(button.dataset.stationEdit);
});
$("#stockSearch").addEventListener("input", renderStock);
$("#stockCategoryFilter").addEventListener("change", renderStock);
$("#documentSearch").addEventListener("input", () => renderDocuments(activeDocumentFilterTab || "supplies"));
[$("#documentDateFrom"), $("#documentDateTo"), $("#documentPartyFilter"), $("#documentStatusFilter")].forEach((control) => control.addEventListener("change", () => renderDocuments(activeDocumentFilterTab || "supplies")));
$("#resetDocumentFilters").addEventListener("click", () => {
  if (window.AdminFilters) { window.AdminFilters.reset("documents"); return; }
  $("#documentSearch").value = "";
  $("#documentDateFrom").value = "";
  $("#documentDateTo").value = "";
  $("#documentPartyFilter").value = "all";
  $("#documentStatusFilter").value = "all";
  renderDocuments(activeDocumentFilterTab || "supplies");
});
$("#supplierSearch").addEventListener("input", renderSuppliers);
$("#supplierStatusFilter").addEventListener("change", renderSuppliers);
$("#addPackingButton").addEventListener("click", () => openPackingForm());
$("#savePackingButton").addEventListener("click", savePacking);
document.addEventListener("click", (event) => { const button = event.target.closest("[data-edit-packing]"); if (button) openPackingForm(button.dataset.editPacking); const deleteButton = event.target.closest("[data-delete-packing]"); if (deleteButton) deletePacking(deleteButton.dataset.deletePacking); });
$("#addSupplierButton").addEventListener("click", () => openSupplierForm());
$("#suppliersTable").addEventListener("click", (event) => {
  const button = event.target.closest("[data-supplier-edit]");
  if (button) openSupplierForm(button.dataset.supplierEdit);
});
$("#createBranchButton").addEventListener("click", openBranchForm);
$("#branchLoginInput").addEventListener("input", () => { branchLoginEdited = true; });
$("#generateBranchPasswordButton").addEventListener("click", () => { $("#branchPasswordInput").value = generateTemporaryPassword(); });
$("#saveBranchButton").addEventListener("click", saveBranch);
$("#branchCards").addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit-branch]");
  if (editButton) { openBranchForm(editButton.dataset.editBranch); return; }
  const managerButton = event.target.closest("[data-manage-branch]");
  if (managerButton) {
    switchView("employees");
    openEmployeeForm(null, managerButton.dataset.manageBranch);
  }
});
$("#copyBranchAccessButton").addEventListener("click", async () => {
  const details = lastBranchAccessText || `${$("#branchAccessTitle").textContent}\nЛогин: ${$("#createdBranchLogin").textContent}`;
  try {
    await navigator.clipboard.writeText(details);
    showToast("Данные доступа скопированы");
  } catch {
    showToast("Не удалось скопировать — выделите логин и пароль вручную");
  }
});
$("#addRegisterButton").addEventListener("click", () => openRegisterForm());
$("#registersTable").addEventListener("click", (event) => {
  const openButton = event.target.closest("[data-open-register]");
  if (openButton) { openRegisterTerminal(openButton.dataset.openRegister); return; }
  const editButton = event.target.closest("[data-edit-register]");
  if (editButton) { openRegisterForm(editButton.dataset.editRegister); return; }
  const logoutButton = event.target.closest("[data-logout-register]");
  if (logoutButton) forceRegisterLogout(logoutButton.dataset.logoutRegister);
});
$("#cashierLink").addEventListener("click", (event) => { event.preventDefault(); openRegisterTerminal(); });
$("#openCreatedRegisterButton").addEventListener("click", (event) => openRegisterTerminal(event.currentTarget.dataset.registerId, event.currentTarget.dataset.accountLogin));
$("#registerBranchInput").addEventListener("change", () => {
  const branch = branchById($("#registerBranchInput").value);
  $("#registerWarehouseInput").value = branch ? `Склад · ${branch.name}` : "—";
});
$("#generateRegisterPasswordButton").addEventListener("click", () => { $("#registerPasswordInput").value = generateTemporaryPassword(); });
$("#saveRegisterButton").addEventListener("click", saveRegister);
$("#copyRegisterAccessButton").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(lastRegisterAccessText); showToast("Данные кассы скопированы"); }
  catch { showToast("Не удалось скопировать — выделите данные вручную"); }
});
$("#addEmployeeButton").addEventListener("click", () => openEmployeeForm());
[$("#employeeSearch"), $("#employeeRoleFilter"), $("#employeeStatusFilter")].forEach((control) => control.addEventListener(control.tagName === "INPUT" ? "input" : "change", renderEmployees));
$("#employeesTable").addEventListener("click", async event => {
  const button = event.target.closest("[data-employee-pin]"); if (!button) return;
  const id = Number(button.dataset.employeePin), employee = employees.find(row => Number(row.id) === id);
  if (!employee) return;
  if (!employee.can_reveal_pin) { openEmployeeForm(id); $("#employeePinInput").focus(); $("#employeePinHint").textContent = "Старый PIN восстановить нельзя. Введите новый и сохраните изменения."; return; }
  const value = button.parentNode.querySelector("[data-employee-pin-value]");
  if (value.textContent) { value.textContent = ""; button.textContent = "Показать PIN"; return; }
  button.disabled = true;
  try {
    const result = await window.AshkanaApi.revealEmployeePin(id);
    if (!result.pin) { showToast("Назначьте новый PIN в настройках сотрудника"); return; }
    value.textContent = result.pin; button.textContent = "Скрыть PIN";
    setTimeout(() => { value.textContent = ""; button.textContent = "Показать PIN"; }, 30000);
  } catch (error) { showToast(error.message || "Не удалось показать PIN"); }
  finally { button.disabled = false; }
});
$("#employeesTable").addEventListener("click", (event) => {
  const remove = event.target.closest('[data-delete-employee]');
  if (remove) { openEmployeeDelete(remove.dataset.deleteEmployee, remove); return; }
  const button = event.target.closest("[data-edit-employee]");
  if (button) openEmployeeForm(button.dataset.editEmployee);
});
$('#deleteEmployeeButton').addEventListener('click', event => openEmployeeDelete(editingEmployeeId, event.currentTarget));
$('#confirmEmployeeDelete').addEventListener('click', confirmEmployeeDelete);
$('#cancelEmployeeDelete').addEventListener('click', closeEmployeeDelete);
$('#closeEmployeeDelete').addEventListener('click', closeEmployeeDelete);
$('#employeeDeleteDialog').addEventListener('cancel', event => { if (deletingEmployee) event.preventDefault(); });
$('#employeeDeleteDialog').addEventListener('close', () => {
  pendingEmployeeDeleteId = null;
  const target = employeeDeleteTrigger?.isConnected && employeeDeleteTrigger.getClientRects().length ? employeeDeleteTrigger : $('#addEmployeeButton');
  target.focus({preventScroll:true});
  employeeDeleteTrigger = null;
});
$("#employeeNameInput").addEventListener("input", () => {
  if (!employeeLoginEdited) $("#employeeLoginInput").value = slugifyBranchLogin($("#employeeNameInput").value).replace(/-/g, ".");
});
$("#employeeLoginInput").addEventListener("input", () => { employeeLoginEdited = true; });
$("#employeeRoleInput").addEventListener("change", () => {
  setEmployeePermissions(employeePermissionDefaults[$("#employeeRoleInput").value]);
  updateEmployeePermissionNote();
});
$("#resetEmployeePermissions").addEventListener("click", () => {
  setEmployeePermissions(employeePermissionDefaults[$("#employeeRoleInput").value]);
  updateEmployeePermissionNote();
});
document.querySelectorAll("[data-employee-permission]").forEach((input) => input.addEventListener("change", updateEmployeePermissionNote));
$("#generateEmployeePasswordButton").addEventListener("click", () => { $("#employeePasswordInput").value = generateTemporaryPassword(); });
$("#generateEmployeePinButton").addEventListener("click", () => { $("#employeePinInput").value = generateEmployeePin(); });
$("#employeePinInput").addEventListener("input", (event) => { event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4); });
$("#saveEmployeeButton").addEventListener("click", saveEmployee);
$("#copyEmployeeAccessButton").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(lastEmployeeAccessText);
    showToast("Данные доступа скопированы");
  } catch {
    showToast("Не удалось скопировать — выделите данные вручную");
  }
});
$("#stockTabs").addEventListener("click", (event) => {
  const button = event.target.closest("[data-stock-tab]");
  if (button) switchStockTab(button.dataset.stockTab);
});
$("#productionTabs").addEventListener("click", (event) => {
  const button = event.target.closest("[data-production-tab]");
  if (button) switchProductionTab(button.dataset.productionTab);
});
$('#openPreparationProductionButton').addEventListener('click',()=>openPreparationProduction());
$("#openBatchButton").addEventListener("click", () => openBatchForm());
$("#productionBranchSelect").addEventListener("change", () => { renderProductionRecord(); renderProductionJournal(); });
$("#productionSearch").addEventListener("input", renderProductionRecord);
$("#productionStationFilter").addEventListener("change", renderProductionRecord);
$("#productionRecordTable").addEventListener("click", (event) => {
  const produceButton = event.target.closest("[data-plan-batch]");
  if (produceButton) { openBatchForm(Number(produceButton.dataset.planBatch), $("#productionBranchSelect").value); return; }
  const transferButton = event.target.closest("[data-serving-transfer]");
  if (transferButton) { openServingTransfer(transferButton.dataset.servingTransfer); return; }
  const closeButton = event.target.closest("[data-serving-close]");
  if (closeButton) openServingClose(closeButton.dataset.servingClose);
});
$("#documentsTableBody").addEventListener("click", (event) => {
  const inventoryButton = event.target.closest("[data-open-inventory-document]");
  if (inventoryButton) { openInventoryDocument(inventoryButton.dataset.openInventoryDocument); return; }
  const approveButton = event.target.closest("[data-approve-request]");
  if (approveButton) { approveRequest(approveButton.dataset.approveRequest); return; }
  const dispatchButton = event.target.closest("[data-dispatch-request]");
  if (dispatchButton) { dispatchRequest(dispatchButton.dataset.dispatchRequest); return; }
  const receiveButton = event.target.closest("[data-receive-request]");
  if (receiveButton) { openReceiving(receiveButton.dataset.receiveRequest); return; }
  const approvePointTransferButton = event.target.closest("[data-approve-point-transfer]");
  if (approvePointTransferButton) { approvePointTransfer(approvePointTransferButton.dataset.approvePointTransfer); return; }
  const dispatchPointTransferButton = event.target.closest("[data-dispatch-point-transfer]");
  if (dispatchPointTransferButton) { dispatchPointTransfer(dispatchPointTransferButton.dataset.dispatchPointTransfer); return; }
  const receivePointTransferButton = event.target.closest("[data-receive-point-transfer]");
  if (receivePointTransferButton) { openPointTransferReceiving(receivePointTransferButton.dataset.receivePointTransfer); return; }
  const approveDirectButton = event.target.closest("[data-approve-direct-order]");
  if (approveDirectButton) { approveDirectOrder(approveDirectButton.dataset.approveDirectOrder); return; }
  const openDirectSendButton = event.target.closest("[data-open-direct-send]");
  if (openDirectSendButton) { openDirectOrderSend(openDirectSendButton.dataset.openDirectSend); return; }
  const printDirectButton = event.target.closest("[data-print-direct-order]");
  if (printDirectButton) { openDirectOrderPrint(printDirectButton.dataset.printDirectOrder); return; }
  const receiveDirectButton = event.target.closest("[data-receive-direct-order]");
  if (receiveDirectButton) openDirectReceiving(receiveDirectButton.dataset.receiveDirectOrder);
});
$("#addRequestItemButton").addEventListener("click", () => {
  syncRequestDraft();
  requestDraftItems.push({ itemId: ingredients[0]?.id, quantity: 1 });
  renderRequestItemsEditor();
});
$("#requestItemsEditor").addEventListener("change", (event) => {
  if (!event.target.matches(".request-item-product")) return;
  syncRequestDraft();
  renderRequestItemsEditor();
});
$("#requestItemsEditor").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-request-item]");
  if (!button) return;
  syncRequestDraft();
  requestDraftItems.splice(Number(button.dataset.removeRequestItem), 1);
  renderRequestItemsEditor();
});
$("#saveRequestButton").addEventListener("click", saveRequest);
$("#addDirectOrderItemButton").addEventListener("click", () => {
  syncDirectOrderDraft();
  const usedIds = new Set(directOrderDraftItems.map((item) => item.itemId));
  const stockEntities = allStockSources();
  const entity = stockEntities.find((entry) => !usedIds.has(entry.id)) || stockEntities[0];
  if (!entity) return;
  const branchId = $("#directOrderBranch").value;
  const supplier = supplierById($("#directOrderSupplier").value);
  directOrderDraftItems.push({ itemId: entity.id, quantity: catalogStoredQuantity(1,entity.unit), price: directSupplierPrice(supplier, branchId, entity.id) });
  renderDirectOrderItemsEditor();
  updateDirectOrderCalculation();
});
$("#directOrderSupplier").addEventListener("change", () => {
  syncDirectOrderDraft();
  const branchId = $("#directOrderBranch").value;
  const supplier = supplierById($("#directOrderSupplier").value);
  directOrderDraftItems = directOrderDraftItems.map((item) => ({ ...item, price: directSupplierPrice(supplier, branchId, item.itemId) }));
  renderDirectOrderItemsEditor();
  updateDirectOrderCalculation();
});
$("#directOrderItemsEditor").addEventListener("input", updateDirectOrderCalculation);
$("#directOrderItemsEditor").addEventListener("change", (event) => {
  if (!event.target.matches(".direct-order-item-product")) return;
  const row = event.target.closest(".direct-order-item-row");
  const branchId = $("#directOrderBranch").value;
  const supplier = supplierById($("#directOrderSupplier").value);
  row.querySelector(".direct-order-item-price").value = catalogDisplayPrice(directSupplierPrice(supplier, branchId, event.target.value),logisticsItem(event.target.value)?.unit);
  updateDirectOrderCalculation();
});
$("#directOrderItemsEditor").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-direct-order-item]");
  if (!button) return;
  syncDirectOrderDraft();
  directOrderDraftItems.splice(Number(button.dataset.removeDirectOrderItem), 1);
  renderDirectOrderItemsEditor();
  updateDirectOrderCalculation();
});
$("#saveDirectOrderButton").addEventListener("click", saveDirectOrder);
$("#directReceivingItemsEditor").addEventListener("input", updateDirectReceivingCalculation);
$("#saveDirectReceivingButton").addEventListener("click", saveDirectReceiving);
$("#pointTransferSource").addEventListener("change", () => {
  syncPointTransferDraft();
  renderPointTransferItemsEditor();
  updatePointTransferCalculation();
});
$("#addPointTransferItemButton").addEventListener("click", () => {
  syncPointTransferDraft();
  const usedIds = new Set(pointTransferDraftItems.map((item) => item.itemId));
  const sourceBranchId = $("#pointTransferSource").value;
  const entities = allStockSources();
  const entity = entities.find((entry) => !usedIds.has(entry.id) && branchStock(sourceBranchId, entry.id) > 0) || entities.find((entry) => !usedIds.has(entry.id)) || entities[0];
  if (!entity) return;
  pointTransferDraftItems.push({ itemId: entity.id, quantity: catalogStoredQuantity(1,entity.unit||'шт') });
  renderPointTransferItemsEditor();
  updatePointTransferCalculation();
});
$("#pointTransferItemsEditor").addEventListener("input", updatePointTransferCalculation);
$("#pointTransferItemsEditor").addEventListener("change", (event) => {
  if (!event.target.matches(".point-transfer-item-product")) return;
  updatePointTransferCalculation();
});
$("#pointTransferItemsEditor").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-point-transfer-item]");
  if (!button) return;
  syncPointTransferDraft();
  pointTransferDraftItems.splice(Number(button.dataset.removePointTransferItem), 1);
  renderPointTransferItemsEditor();
  updatePointTransferCalculation();
});
$("#savePointTransferButton").addEventListener("click", savePointTransfer);
$("#pointTransferReceivingItems").addEventListener("input", updatePointTransferReceivingCalculation);
$("#savePointTransferReceivingButton").addEventListener("click", savePointTransferReceiving);
$("#receivingItemsEditor").addEventListener("input", updateReceivingVariance);
$("#saveReceivingButton").addEventListener("click", saveReceiving);
$("#batchBranch").addEventListener("change", updateBatchCalculation);
$("#batchRecipe").addEventListener("change", updateBatchCalculation);
$("#batchWeight").addEventListener("input", updateBatchCalculation);
$("#saveBatchButton").addEventListener("click", saveBatch);
$("#servingTransferWeight").addEventListener("input", updateServingTransferCalculation);
$("#saveServingTransferButton").addEventListener("click", saveServingTransfer);
$("#servingSoldPortions").addEventListener("input", updateServingCloseBalance);
$("#servingRemainingWeight").addEventListener("input", updateServingCloseBalance);
$("#saveServingCloseButton").addEventListener("click", saveServingClose);
$("#recipesTable").addEventListener("click", (event) => {
  if (event.target.closest("[data-inline-price-editor]")) {
    event.stopPropagation();
    return;
  }
  const priceButton = event.target.closest("[data-inline-catalog-price]");
  if (priceButton) {
    event.stopPropagation();
    beginInlineCatalogPriceEdit(priceButton);
    return;
  }
  const editButton = event.target.closest("[data-recipe-edit]");
  if (editButton) {
    event.stopPropagation();
    openRecipeForm(Number(editButton.dataset.recipeEdit));
    return;
  }
  const compositionButton = event.target.closest("[data-recipe-compose]");
  if (compositionButton) {
    event.stopPropagation();
    openRecipe(Number(compositionButton.dataset.recipeCompose));
    return;
  }
  const row = event.target.closest("[data-recipe-id]");
  if (row) openRecipe(Number(row.dataset.recipeId));
});
$("#recipeDrawer").addEventListener("click", (event) => { if (event.target === $("#recipeDrawer")) $("#recipeDrawer").classList.add("hidden"); });
$(".drawer-close").addEventListener("click", () => $("#recipeDrawer").classList.add("hidden"));
$(".drawer-save").addEventListener("click", () => { $("#recipeDrawer").classList.add("hidden"); showToast("Техкарта сохранена"); });
$("#editRecipeButton").addEventListener("click", () => openRecipeForm(currentRecipeId));
$("#menuPageActionButton").addEventListener("click", () => {
  const action = $("#menuPageActionButton").dataset.menuAction || "recipes";
  if (action === "recipes") openRecipeForm();
  else if (action === "preparations") openPreparationForm();
  else if (action === "ingredients") openIngredientForm();
  else if (action === "products") openProductForm();
  else if (["menu-categories", "product-categories", "recipe-categories"].includes(action)) openCategoryForm("menu");
  else if (action === "ingredient-categories") openCategoryForm("ingredient");
  else if (action === "stations") openStationForm();
  else {
    const label = menuPageConfig[action]?.title || "позиции";
    showToast(`Форма «Добавить: ${label}» откроется в следующем шаге`);
  }
});
$("#addComponentButton").addEventListener("click", () => {
  syncRecipeDraftFromEditor();
  recipeDraftComponents.push({ ingredientId: "", gross: 0, net: 0 });
  renderRecipeComponentsEditor();
});
$("#recipeComponentsEditor").addEventListener("input", updateRecipeLiveCalculation);
$("#recipeComponentsEditor").addEventListener("change", (event) => {
  updateCompositionInput(event);
  syncRecipeDraftFromEditor();
  if (event.target.matches(".component-ingredient")) renderRecipeComponentsEditor();
  else updateRecipeLiveCalculation(event);
});
$("#recipeComponentsEditor").addEventListener("click", (event) => {
  const button = event.target.closest(".remove-component");
  if (!button) return;
  const row = button.closest("[data-component-index]");
  syncRecipeDraftFromEditor();
  recipeDraftComponents.splice(Number(row.dataset.componentIndex), 1);
  renderRecipeComponentsEditor();
});
$("#recipePriceInput").addEventListener("input", updateRecipeLiveCalculation);
$("#recipeYieldInput").addEventListener("input", updateRecipeLiveCalculation);
$("#recipeYieldUnit").addEventListener("change", updateRecipeLiveCalculation);
$("#recipeYieldManual").addEventListener("change", () => {
  updateRecipeYieldControls();
  if (!$("#recipeYieldManual").checked) updateRecipeLiveCalculation();
});
$("#saveRecipeButton").addEventListener("click", saveRecipeForm);
$("#deleteRecipeButton").addEventListener("click", () => {
  const recipe = recipes.find((entry) => String(entry.id) === String(editingRecipeId));
  if (recipe) requestCatalogDelete("recipe", recipe.id, recipe.name);
});
$("#addPreparationComponentButton").addEventListener("click", () => {
  syncPreparationDraftFromEditor();
  preparationDraftComponents.push({ ingredientId: "", gross: 100, net: 100 });
  renderPreparationComponentsEditor();
});
$("#preparationComponentsEditor").addEventListener("input", updatePreparationCalculation);
$("#preparationComponentsEditor").addEventListener("change", (event) => {
  updateCompositionInput(event,true);
  syncPreparationDraftFromEditor();
  if (event.target.matches(".preparation-component-ingredient")) renderPreparationComponentsEditor();
  else updatePreparationCalculation(event);
});
$("#preparationComponentsEditor").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-preparation-component]");
  if (!button) return;
  syncPreparationDraftFromEditor();
  preparationDraftComponents.splice(Number(button.dataset.removePreparationComponent), 1);
  renderPreparationComponentsEditor();
});
$("#preparationYieldInput").addEventListener("input", updatePreparationCalculation);
$("#preparationYieldUnit").addEventListener("change", updatePreparationCalculation);
$("#preparationYieldManual").addEventListener("change", () => {
  updatePreparationYieldControls();
  if (!$("#preparationYieldManual").checked) updatePreparationCalculation();
});
$("#savePreparationButton").addEventListener("click", savePreparationForm);
$("#deletePreparationButton").addEventListener("click", () => {
  const preparation = preparationById(editingPreparationId);
  if (preparation) requestCatalogDelete("preparation", preparation.id, preparation.name);
});
$("#categoryColorInput").addEventListener("input", () => { $("#categoryColorText").value = $("#categoryColorInput").value.toUpperCase(); });
$("#categoryColorText").addEventListener("input", () => {
  const color = $("#categoryColorText").value.trim();
  if (/^#[0-9a-f]{6}$/i.test(color)) $("#categoryColorInput").value = color;
});
$("#saveCategoryButton").addEventListener("click", saveCategoryForm);
$("#deleteCategoryButton").addEventListener("click", () => {
  if (!editingCategoryName) return;
  const kind = { menu: "menu-category", ingredient: "ingredient-category" }[editingCategoryKind];
  requestCatalogDelete(kind, editingCategoryName, editingCategoryName);
});
$("#stationDestinationMode").addEventListener("change", updateStationDestinationField);
$("#saveStationButton").addEventListener("click", saveStationForm);
$("#deleteStationButton").addEventListener("click", () => {
  if (editingStationName) requestCatalogDelete("station", editingStationName, editingStationName);
});
$("#ingredientUnitInput").addEventListener("change", () => {
  updateIngredientOpeningTotal();
});
$("#ingredientStockInput").addEventListener("input", updateIngredientOpeningTotal);
$("#ingredientCostInput").addEventListener("input", updateIngredientOpeningTotal);
$("#saveIngredientButton").addEventListener("click", saveIngredientForm);
$("#deleteIngredientButton").addEventListener("click", () => {
  const ingredient = ingredientById(editingIngredientId);
  if (ingredient) requestCatalogDelete("ingredient", ingredient.id, ingredient.name);
});
function renderProductCover() {
  const preview = $("#productCoverPreview");
  preview.style.backgroundColor = $("#productColorInput").value;
  $("#removeProductPhoto").classList.toggle("hidden", !productPhotoDraft);
  window.ProductVariants?.refresh();
  preview.replaceChildren();
  if (productPhotoDraft) { const img = document.createElement("img"); img.src = productPhotoDraft; img.alt = "Фото товара"; preview.append(img); }
  else preview.textContent = $("#productNameInput").value.trim().slice(0, 1) || "А";
}
$("#productColorInput").addEventListener("input", renderProductCover);
$("#productNameInput").addEventListener("input", renderProductCover);
$("#removeProductPhoto").addEventListener("click", () => { productPhotoToken++; setProductPhotoLoading(false); productPhotoDraft = ""; $("#productPhotoInput").value = ""; renderProductCover(); });
$("#productPhotoInput").addEventListener("change", async event => {
  const file = event.target.files[0]; if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) { showToast("Выберите JPG, PNG или WebP размером до 2 МБ"); event.target.value = ""; return; }
  const token = ++productPhotoToken;
  setProductPhotoLoading(true);
  try {
    const image = await CatalogCover.load(file);
    if (token !== productPhotoToken) return;
    productPhotoDraft = image; renderProductCover();
  } catch (error) {
    if (token === productPhotoToken) showToast(error.message || "Не удалось открыть изображение");
  } finally {
    if (token === productPhotoToken) { setProductPhotoLoading(false); event.target.value = ""; }
  }
});
$("#productMarkupInput").addEventListener("input", () => {
  const cost = Number($("#productCostInput").value || 0), markup = Number($("#productMarkupInput").value);
  if (!Number.isFinite(markup) || markup < -100) return;
  if (cost > 0) $("#productPriceInput").value = Math.round(cost * (1 + markup / 100) * 100) / 100;
});
$("#productCostInput").addEventListener("input", updateProductCalculation);
$("#productPriceInput").addEventListener("input", updateProductCalculation);
$("#productStockInput").addEventListener("input", updateProductCalculation);
$("#saveProductButton").addEventListener("click", () => saveProductForm());
$("#saveProductAndNewButton").addEventListener("click", () => saveProductForm(true));
$("#createProductCategory").addEventListener("click", async () => {
  const button = $("#createProductCategory"); button.disabled = true;
  try { await ensureProductCategory(); } finally { button.disabled = false; }
});
$("#productCategoryInput").addEventListener("change", () => { $("#productCategorySearch").value = $("#productCategoryInput").value; });
$("#deleteProductButton").addEventListener("click", () => {
  const product = productById(editingProductId);
  if (product) requestCatalogDelete("product", product.id, product.name);
});
$("#confirmCatalogDeleteButton").addEventListener("click", confirmCatalogDelete);
function prepareWorkspacePages() {
  const pageBackdrops = document.querySelectorAll(".modal-backdrop:not(.supply-page-backdrop):not(.catalog-delete-backdrop), .side-drawer-backdrop");
  pageBackdrops.forEach((backdrop) => {
    const backButton = backdrop.querySelector(".modal-close, .drawer-close");
    if (backButton) {
      backButton.classList.add("workspace-back");
      backButton.setAttribute("aria-label", "Вернуться назад");
      backButton.innerHTML = uiIcon("arrow");
    }
    new MutationObserver(() => {
      if (backdrop.classList.contains("hidden")) return;
      const workspace = backdrop.querySelector(".admin-modal, .detail-drawer");
      if (workspace) workspace.scrollTop = 0;
    }).observe(backdrop, { attributes: true, attributeFilter: ["class"] });
  });
}
prepareWorkspacePages();
function openSupplyForm() {
  if (!hasRole("owner", "branch")) return;
  if (!branches.length) { showToast("Сначала добавьте заведение"); return; }
  editingSupplyId = null;
  supplyEditRequestSignature = "";
  supplyEditRequestId = "";
  $("#supplyModalTitle").textContent = "Добавление поставки";
  $("#saveSupplyButton").textContent = "Сохранить";
  $("#supplySupplier").disabled = false;
  $(".supply-payment-section").classList.remove("hidden");
  $(".supply-meta-payment").classList.remove("hidden");
  $("#addSupplyPaymentButton").classList.remove("hidden");
  populateSupplyIngredients();
  const branchId = $("#supplyWarehouse").value;
  if (!ensureBranchStockUnlocked(branchId)) return;
  $("#supplyModal").classList.remove("hidden");
  $("#mainNav").scrollTop = 0;
}
function openSupplyEdit(id) {
  if (currentRole !== "owner") { showToast("Редактировать поставки может владелец"); return; }
  const supply = logisticsState.supplies.find((entry) => String(entry.id) === String(id));
  if (!supply) { showToast("Поставка не найдена"); return; }
  if (!ensureBranchStockUnlocked(supply.branchId)) return;
  supplyDetails.close();
  supplyEditRequestSignature = "";
  supplyEditRequestId = "";
  populateSupplyIngredients();
  editingSupplyId = supply.id;
  $("#supplyWarehouse").value = supply.branchId;
  $("#supplyWarehouse").disabled = true;
  populateSupplySuppliers(supply.supplierId);
  const supplierOption = [...$("#supplySupplier").options].find((option) => String(option.value) === String(supply.supplierId));
  if (!supplierOption) $("#supplySupplier").insertAdjacentHTML("beforeend", `<option value="${escapeHtml(supply.supplierId)}">${escapeHtml(supply.supplier || "Поставщик")} · архивный</option>`);
  $("#supplySupplier").value = supply.supplierId;
  $("#supplySupplier").disabled = true;
  const received = new Date(supply.receivedAt || supply.createdAt);
  $("#supplyReceivedAt").value = Number.isNaN(received.getTime()) ? "" : new Date(received.getTime() - received.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  $("#supplyInvoiceNumber").value = supply.invoiceNumber || "";
  $("#supplyComment").value = supply.comment || "";
  supplyDraftItems = (supply.items || []).map((item) => {
    const entity = stockEntityById(item.itemId);
    return { itemId: String(item.itemId), packingId: "base", quantity: catalogDisplayQuantity(Number(item.quantity || 0), entity?.unit || "шт"), price: Number(item.price || 0) };
  });
  if (!supplyDraftItems.length) supplyDraftItems = [{ itemId: "", packingId: "base", quantity: 0, price: 0 }];
  supplyDraftPayments = [];
  $("#supplyModalTitle").textContent = `Редактирование ${supply.number}`;
  $("#saveSupplyButton").textContent = "Сохранить изменения";
  $("#addSupplyPaymentButton").classList.add("hidden");
  $(".supply-payment-section").classList.add("hidden");
  $(".supply-meta-payment").classList.add("hidden");
  renderSupplyItemsEditor();
  updateSupplyCalculation();
  $("#supplyModal").classList.remove("hidden");
  $("#mainNav").scrollTop = 0;
}
document.querySelectorAll("[data-open-supply]").forEach((button) => button.addEventListener("click", openSupplyForm));
document.querySelectorAll("[data-open-inventory]").forEach((button) => button.addEventListener("click", openInventoryForm));
document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => { const modal = $(`#${button.dataset.close}`); if (modal.getAttribute("aria-busy") !== "true") modal.classList.add("hidden"); }));
document.querySelectorAll(".modal-backdrop").forEach((modal) => modal.addEventListener("click", (event) => { if (event.target === modal && modal.getAttribute("aria-busy") !== "true") modal.classList.add("hidden"); }));
$("#addSupplyItemButton").addEventListener("click", () => {
  syncSupplyDraft();
  supplyDraftItems.push({ itemId: "", packingId: "base", quantity: 0, price: 0 });
  renderSupplyItemsEditor();
  updateSupplyCalculation();
});
$("#quickAddSupplierButton").addEventListener("click", () => openSupplierForm(null, true));
$("#supplyItemsEditor").addEventListener("input", updateSupplyCalculation);
$("#supplyItemsEditor").addEventListener("change", (event) => {
  const row = event.target.closest(".supply-item-row");
  if (!row) return;
  const entity = stockEntityById(row.querySelector(".supply-item-product").value);
  if (event.target.matches(".supply-item-product")) {
    const index = Number(row.dataset.supplyItemIndex);
    syncSupplyDraft();
    if (supplyDraftItems[index]) {
      supplyDraftItems[index].packingId = "base";
      supplyDraftItems[index].price = entity ? branchUnitCost($("#supplyWarehouse").value, entity.id) : 0;
      supplyDraftItems[index].quantity = entity ? Math.max(1, supplyDraftItems[index].quantity) : 0;
    }
    renderSupplyItemsEditor();
    updateSupplyCalculation();
    return;
  }
  if (event.target.matches(".supply-item-package") && entity) {
    row.querySelector(".supply-item-price").setAttribute("aria-label", `Цена за 1 ${catalogDisplayUnit(entity.unit)}`);
  }
  updateSupplyCalculation();
});
$("#supplyItemsEditor").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-supply-item]");
  if (!button) return;
  syncSupplyDraft();
  supplyDraftItems.splice(Number(button.dataset.removeSupplyItem), 1);
  if (!supplyDraftItems.length) supplyDraftItems.push({ itemId: "", packingId: "base", quantity: 0, price: 0 });
  renderSupplyItemsEditor();
  updateSupplyCalculation();
});
$("#supplyWarehouse").addEventListener("change", () => {
  syncSupplyDraft();
  syncSupplyPayments();
  renderSupplyItemsEditor();
  renderSupplyPayments();
  updateSupplyCalculation();
});
$("#addSupplyPaymentButton").addEventListener("click", () => {
  syncSupplyPayments();
  const accounts = supplyPaymentAccounts();
  if (!accounts.length) { showToast("Нет доступного финансового счёта для оплаты"); return; }
  const paid = supplyMoney(supplyDraftPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0));
  supplyDraftPayments.push({ accountId: accounts[0].id, occurredAt: $("#supplyReceivedAt").value, amount: Math.max(0, supplyMoney(supplyDocumentAmount() - paid)) });
  renderSupplyPayments();
});
$("#supplyPaymentEditor").addEventListener("input", updateSupplyPaymentCalculation);
$("#supplyPaymentEditor").addEventListener("change", updateSupplyPaymentCalculation);
$("#supplyPaymentEditor").addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-supply-payment]");
  if (!button) return;
  syncSupplyPayments();
  supplyDraftPayments.splice(Number(button.dataset.removeSupplyPayment), 1);
  renderSupplyPayments();
});
$("#saveSupplyButton").addEventListener("click", saveSupply);
$("#printSupplyButton").addEventListener("click", printSupplyDraft);
$("#supplyImportInput").addEventListener("change", (event) => {
  importSupplyCsv(event.target.files?.[0]);
  event.target.value = "";
});
$("#supplyImportZone").addEventListener("dragover", (event) => {
  event.preventDefault();
  event.currentTarget.classList.add("dragover");
});
$("#supplyImportZone").addEventListener("dragleave", (event) => event.currentTarget.classList.remove("dragover"));
$("#supplyImportZone").addEventListener("drop", (event) => {
  event.preventDefault();
  event.currentTarget.classList.remove("dragover");
  importSupplyCsv(event.dataTransfer?.files?.[0]);
});
$("#saveSupplierButton").addEventListener("click", saveSupplier);
$('#deleteSupplierButton').addEventListener('click',()=>{
  const supplier=supplierById(editingSupplierId);
  if(supplier&&currentRole==='owner')requestCatalogDelete('supplier',supplier.id,supplier.name);
});
$("#printDirectOrderButton").addEventListener("click", () => openDirectOrderPrint());
$("#confirmDirectOrderSendButton").addEventListener("click", confirmDirectOrderSend);
$("#writeoffIngredient").addEventListener("change", updateWriteoffCalculation);
$("#writeoffQuantity").addEventListener("input", updateWriteoffCalculation);
$("#saveWriteoffButton").addEventListener("click", saveWriteoff);
$("#writeoffBranch").addEventListener("change", updateWriteoffCalculation);
$("#productionRecipe").addEventListener("change", updateProductionPreview);
$("#productionQuantity").addEventListener("input", updateProductionPreview);
$("#saveProductionButton").addEventListener("click", saveProduction);
$("#inventoryScope").addEventListener("change", () => { $("#inventoryCategory").disabled = $("#inventoryScope").value !== "category"; });
$("#inventoryCountList").addEventListener("input", () => { updateInventoryDifference(); filterInventoryCount(true); });
$("#inventoryCountList").addEventListener("change", () => filterInventoryCount());
$("#inventoryCountSearch").addEventListener("input", filterInventoryCount);
$("#inventoryCountFilter").addEventListener("change", filterInventoryCount);
$("#inventoryCountList").addEventListener("click", event => {
  const button = event.target.closest("[data-inventory-movement]");
  if (button) openInventoryMovement(button.dataset.inventoryMovement, button.dataset.movementBucket);
});
$("#closeInventoryMovement").addEventListener("click", () => $("#inventoryMovementDialog").close());
$("#printInventoryButton").addEventListener("click", printInventoryDocument);
$("#exportInventoryButton").addEventListener("click", exportInventoryDocument);
$("#startInventoryButton").addEventListener("click", startInventoryCount);
$("#saveInventoryDraftButton").addEventListener("click", saveInventoryDraft);
$("#submitInventoryButton").addEventListener("click", submitInventory);
$("#cancelInventoryButton").addEventListener("click", cancelInventory);
$("#returnInventoryButton").addEventListener("click", returnInventory);
$("#postInventoryButton").addEventListener("click", postInventory);
$("#exportTechnicalCardsButton").addEventListener("click", exportTechnicalCards);
$("#importTechnicalCardsButton").addEventListener("click", openTechnicalCardsImport);
$("#exportPreparationsButton").addEventListener("click", exportTechnicalCards);
$("#importPreparationsButton").addEventListener("click", () => { $("#preparationsImportFile").click(); });
$("#preparationsImportFile").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const encoded = await readFileAsDataUrl(file);
    const preview = await AshkanaApi.importTechnicalCardsPreview({ encoded, fileName: file.name });
    renderTechnicalCardsImportPreview(preview.rows);
    $("#technicalCardsImportDialog").classList.remove("hidden");
  } catch (error) { showToast(error.message || "Не удалось прочитать файл"); }
  finally { event.target.value = ""; }
});
$("#technicalCardsImportFile").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const encoded = await readFileAsDataUrl(file);
    const preview = await AshkanaApi.importTechnicalCardsPreview({ encoded, fileName: file.name });
    renderTechnicalCardsImportPreview(preview.rows);
    $("#technicalCardsImportDialog").classList.remove("hidden");
  } catch (error) { showToast(error.message || "Не удалось прочитать файл"); }
  finally { event.target.value = ""; }
});
$("#applyTechnicalCardsImport").addEventListener("click", applyTechnicalCardsImport);
["closeTechnicalCardsImport", "closeTechnicalCardsImportCancel"].forEach((id) => {
  $("#"+id).addEventListener("click", () => { $("#technicalCardsImportDialog").classList.add("hidden"); });
});
$("#exportIngredientsButton").addEventListener("click", exportIngredientsCsv);
$("#importIngredientsButton").addEventListener("click", () => { $("#ingredientImportFile").click(); });
$("#ingredientImportFile").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try { await importIngredientsCsv(file); } catch (error) { showToast(error.message || "Не удалось импортировать ингредиенты"); }
  finally { event.target.value = ""; }
});
$("#documentActionButton").addEventListener("click", () => {
  const action = $("#documentActionButton").dataset.action;
  if (action === "requests") openRequestForm();
  else if (action === "direct-orders") openDirectOrderForm();
  else if (action === "point-transfers") openPointTransferForm();
  else if (action === "inventories") openInventoryForm();
  else if (action === "supplies" || action === "supply") openSupplyForm();
  else if (action === "writeoff") { populateWriteoffForm(); $("#writeoffModal").classList.remove("hidden"); }
  else if (action === "production") { populateProductionForm(); $("#productionModal").classList.remove("hidden"); }
  else if (action === "inventory") openInventoryForm();
  else if (action === "transfer") showToast("Реестр перемещений подготовлен к экспорту");
  else if (action === "movement") showToast("Отчёт по движению подготовлен к экспорту");
});
$("#createFirstRequestButton").addEventListener("click", openRequestForm);
$("#dashboardOrdersButton").addEventListener("click", () => { switchView("reports"); switchAnalyticsTab("receipts"); });
$("#signOutButton").addEventListener("click", async () => {
  if (serverMode) {
    try { await window.AshkanaApi.logout(); } catch {}
  }
  sessionStorage.removeItem(authSessionKey);
  location.href = "/login";
});
document.addEventListener("keydown", (event) => {
  if ($('#employeeDeleteDialog').open) return;
  if (event.key === "Escape") {
    closeNotifications();
    $("#recipeDrawer").classList.add("hidden");
    if (!$('#preparationCompositionDrawer').classList.contains('hidden')) closePreparationComposition();
    document.querySelectorAll(".modal-backdrop").forEach((modal) => { if (modal.getAttribute("aria-busy") !== "true") modal.classList.add("hidden"); });
  }
});

function routeInitialWorkspace(initialView = location.hash.slice(1)) {
  if (initialView.startsWith("marketing") && currentRole === "owner") {
    switchView("marketing");
    window.OimoMarketing?.open(initialView.split("/")[1]);
  } else if (initialView.startsWith("settings") && canAccessView("settings")) {
    switchView("settings");
    window.CompanySettings.open(initialView.split("/")[1] || "general");
  } else if (initialView === "new-direct-order" && currentRole === "branch") {
    switchView("inventory");
    switchStockTab("supplies");
    openSupplyForm();
  } else if (currentRole !== "owner") {
    const [section, tab] = initialView.split("/");
    const view = section === "menu" ? "recipes" : section;
    if (!document.getElementById(`view-${view}`) || !canAccessView(view)) {
      routeRoleWorkspace(defaultRoleRoute());
    } else if (view === "inventory") routeRoleWorkspace(`inventory/${tab || "overview"}`);
    else {
      switchView(view);
      if (view === "recipes") switchMenuPage(menuPageConfig[tab] ? tab : "recipes");
      if (view === "reports") switchAnalyticsTab(tab || "sales");
      if (view === "finance") switchFinanceTab(tab || "pnl");
    }
  } else if (initialView === "supply") {
    switchView("inventory");
    switchStockTab("supplies");
    openSupplyForm();
  } else if (initialView === "new-ingredient") {
    switchView("recipes");
    switchMenuPage("ingredients");
    openIngredientForm();
  } else if (initialView === "new-product") {
    switchView("recipes");
    switchMenuPage("products");
    openProductForm();
  } else if (initialView === "new-recipe") {
    switchView("recipes");
    switchMenuPage("recipes");
    openRecipeForm();
  } else if (initialView === "new-preparation") {
    switchView("recipes");
    switchMenuPage("preparations");
    openPreparationForm();
  } else if (initialView === "new-menu-category") {
    switchView("recipes");
    switchMenuPage("product-categories");
    openCategoryForm("product");
  } else if (initialView === "new-station") {
    switchView("recipes");
    switchMenuPage("stations");
    openStationForm();
  } else if (initialView.startsWith("menu/")) {
    switchView("recipes");
    switchMenuPage(menuPageConfig[initialView.split("/")[1]] ? initialView.split("/")[1] : "recipes");
  } else if (initialView.startsWith("inventory/")) {
    switchView("inventory");
    switchStockTab(initialView.split("/")[1]);
  } else if (initialView === "inventory") {
    switchView("inventory");
    switchStockTab("overview");
  } else if (initialView.startsWith("reports")) {
    switchView("reports");
    switchAnalyticsTab(initialView.split("/")[1] || "sales");
  } else if (initialView.startsWith("finance")) {
    switchView("finance");
    switchFinanceTab(initialView.split("/")[1] || "pnl");
  } else if (document.getElementById(`view-${initialView}`)) switchView(initialView);
  else switchView("dashboard");
}

// Keep scroll position for this user and route across a page reload.
const workspaceScrollKey = `oimo-workspace-scroll:${currentSession.tenantSlug || ''}:${currentSession.login || ''}:${currentRole}`;
window.addEventListener('pagehide', () => {
  const content = document.querySelector('.admin-content');
  try {
    sessionStorage.setItem(workspaceScrollKey, JSON.stringify({route:location.hash, top:content?.scrollTop || 0, page:window.scrollY}));
  } catch {}
});
function restoreWorkspaceScroll() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(workspaceScrollKey) || 'null');
    if (!saved || saved.route !== location.hash) return;
    requestAnimationFrame(() => {
      document.querySelector('.admin-content')?.scrollTo(0, Number(saved.top) || 0);
      window.scrollTo(0, Number(saved.page) || 0);
    });
  } catch {}
}

function renderAccountNotice() {
  const notice = document.querySelector('#trialNotice');
  if (notice) { notice.replaceChildren(); notice.hidden = true; }
  const trialNotice = document.querySelector('#trialNotice');
  if (trialNotice && currentRole === 'owner' && currentSession.subscriptionStatus === 'trialing' && currentSession.trialEndsAt) {
    const end = new Date(currentSession.trialEndsAt);
    if (Number.isFinite(end.getTime())) {
      trialNotice.hidden = false;
      trialNotice.textContent = `Пробный доступ до ${end.toLocaleDateString('ru-RU')}. Осталось дней: ${Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000))}. `;
      const link = document.createElement('a');
      link.href = '/billing'; link.textContent = 'Подписка и оплата';
      trialNotice.append(link);
    }
  }
  if (trialNotice && currentRole === 'owner' && currentSession.billingRequired) {
    trialNotice.hidden = false;
    trialNotice.textContent = 'Подписка завершена. Данные доступны для просмотра. Для продолжения работы продлите подписку. ';
    const link = document.createElement('a');
    link.href = '/billing'; link.textContent = 'Подписка и оплата';
    trialNotice.append(link);
  }
  if (trialNotice && currentRole === 'owner' && currentSession.emailVerified === false) {
    trialNotice.hidden=false;
    const link=document.createElement('a');link.href='/account?verify=1';link.textContent='Подтвердить email аккаунта';
    trialNotice.append(document.createTextNode(' · '),link);
  }
}

let accountStatusRefreshing = false;
async function refreshAccountStatus() {
  if (!serverMode || document.hidden || accountStatusRefreshing) return;
  accountStatusRefreshing = true;
  try {
    const response = await window.AshkanaApi.me();
    if (response.session.login !== currentSession.login || String(response.session.tenantId) !== String(currentSession.tenantId) || response.session.role !== currentRole) return;
    Object.assign(currentSession, response.session);
    sessionStorage.setItem(authSessionKey, JSON.stringify(currentSession));
    renderAccountNotice();
  } catch (error) { /* Keep the current notice until the server is reachable. */ }
  finally { accountStatusRefreshing = false; }
}
window.addEventListener('focus', refreshAccountStatus);
document.addEventListener('visibilitychange', refreshAccountStatus);

// Show the requested section before waiting for authentication and workspace data.
// Otherwise the HTML's default dashboard flashes on every network-backed reload.
function previewStartupWorkspace() {
  const [section, tab] = startupWorkspaceRoute.split('/');
  const view = section === 'menu' ? 'recipes' : section;
  if (!canAccessView(view) || !document.getElementById(`view-${view}`)) return;
  document.querySelectorAll('.admin-view').forEach(node => node.classList.toggle('active', node.id === `view-${view}`));
  if (section === 'menu' && menuPageConfig[tab]) {
    document.querySelectorAll('.menu-pane').forEach(node => node.classList.toggle('active', node.id === `menu-pane-${tab}`));
    document.querySelectorAll('[data-menu-page]').forEach(node => node.classList.toggle('active', node.dataset.menuPage === tab));
    $('#menuPageTitle').textContent = menuPageConfig[tab].title;
    $('#menuPageDescription').textContent = menuPageConfig[tab].description;
    $('#breadcrumbTitle').textContent = `Меню / ${menuPageConfig[tab].title}`;
  }
}

async function initializeApplication() {
  previewStartupWorkspace();
  if (!testMode) {
    try {
      const authResponse = await window.AshkanaApi.me();
      if (authResponse.session.role !== currentRole) {
        sessionStorage.setItem(authSessionKey, JSON.stringify(authResponse.session));
        location.replace(authResponse.session.route);
        return;
      }
      Object.assign(currentSession, authResponse.session);
      sessionStorage.setItem(authSessionKey, JSON.stringify(authResponse.session));
      if (currentRole === "branch" && ["cashier", "waiter", "hall_admin", "pos_terminal", "production"].includes(currentSession.staffRole)) {
        location.replace(currentSession.route || "/pos");
        return;
      }
      const workspace = await window.AshkanaApi.workspace();
      serverMode = true;
      hydrateServerWorkspace(workspace);
      if (currentRole === "owner") {
        [employees, posRegisters, posShifts] = await Promise.all([
          window.AshkanaApi.employees(),
          window.AshkanaApi.posRegisters(),
          window.AshkanaApi.posShifts(),
        ]);
      } else if (currentSession.staffRole === "branch_manager") {
        [employees, posRegisters] = await Promise.all([
          window.AshkanaApi.employees(),
          window.AshkanaApi.posRegisters(),
        ]);
      }
      workspaceRefreshTimer = window.setInterval(() => refreshServerWorkspace(), 15000);
    } catch (error) {
      sessionStorage.removeItem(authSessionKey);
      location.replace([401, 403].includes(error.status) ? "/login?access=changed" : "/login?server=unavailable");
      return;
    }
  }
  applyRoleWorkspace();
  renderAccountNotice();
  renderAll();
  routeInitialWorkspace(startupWorkspaceRoute);
  restoreWorkspaceScroll();
}

window.CatalogModifiers.mount();
window.ProductVariants.mount();
window.RecipeVariants.mount();
window.IngredientsList.mount();
window.CompanySettings.mount({
  session: currentSession,
  branchName: () => branches[0]?.name,
  notify: showToast,
  saveWorkspaceAddress: value => window.AshkanaApi.updateWorkspaceAddress(value),
  save: async (section, values) => {
    if (serverMode) return runServerAction("settings.update", { section, values });
    const saved = JSON.parse(localStorage.getItem("ashkana-company-settings-test") || "{}");
    saved[section] = values;
    localStorage.setItem("ashkana-company-settings-test", JSON.stringify(saved));
    return { state: { companySettings: saved } };
  }
});
if (testMode) {
  try { window.CompanySettings.receive(JSON.parse(localStorage.getItem("ashkana-company-settings-test") || "{}"), currentSession); } catch { window.CompanySettings.receive({}, currentSession); }
}
document.querySelectorAll("[data-settings-tab]").forEach(button => button.addEventListener("click", () => {
  switchView("settings");
  window.CompanySettings.open(button.dataset.settingsTab);
}));
initializeApplication();

let adminCustodyPanel = null;
function openCustodyJournal(documentId = null) {
  if (typeof documentId !== "string") documentId = null;
  if (!serverMode) { showToast("Журнал доступен при подключении к серверу"); return; }
  if (adminCustodyPanel) { if(documentId) adminCustodyPanel.reviewDocument(documentId); else adminCustodyPanel.reload(); $("#adminCustodyPanel").scrollIntoView({block:"start",behavior:"smooth"}); return; }
  adminCustodyPanel = window.Custody.mount($("#adminCustodyPanel"),{
    load:()=>window.AshkanaApi.productionContext($("#productionBranchSelect").value || currentSession.branchId),
    action:(action,payload)=>window.AshkanaApi.action(action,{...payload,branchId:$("#productionBranchSelect").value || currentSession.branchId}),
    after:response=>{hydrateServerWorkspace(response);renderProductionRecord();renderProductionJournal();renderNotifications();}
  });
  if(documentId) adminCustodyPanel.reviewDocument(documentId);
  $("#adminCustodyPanel").scrollIntoView({block:"start",behavior:"smooth"});
}
$("#openCustodyJournal").addEventListener("click",openCustodyJournal);
$("#productionBranchSelect").addEventListener("change",()=>{if(adminCustodyPanel)adminCustodyPanel.reload();});

function salePaymentParts(sale) { return Array.isArray(sale.payments) ? sale.payments : [{method:sale.paymentMethod,amount:Number(sale.total || 0)}]; }
function salePaymentAmount(sale, method) { return salePaymentParts(sale).filter(part=>part.method===method).reduce((sum,part)=>sum+Number(part.amount || 0),0); }
function salePaymentSummary(sale) { return salePaymentParts(sale).map(part=>`${paymentMethodLabel(part.method)}: ${money(part.amount)}`).join(" · "); }


const supplyDetails = document.createElement('dialog');
supplyDetails.id = 'supplyDetailsDialog';
document.body.append(supplyDetails);
function openSupplyDetails(id) {
  const supply = logisticsState.supplies.find(s => s.id === id);
  if (!supply) return;
  const accounts = financeState.accounts.filter(a => a.status === 'active' && a.type !== 'cash' && (!a.branchId || a.branchId === supply.branchId));
  const debt = Math.max(0, supplyMoney(supply.debt || 0));
  const canPay = currentRole === 'owner' && debt > 0;
  const paymentForm = canPay && accounts.length ? `<form><label>Счёт<select name="account" required>${accounts.map(a=>`<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)}</option>`).join('')}</select></label><label>Сумма<input name="amount" type="number" min="0.01" step="0.01" max="${debt}" value="${debt}" required></label><p role="alert" data-error></p><button class="primary-button" type="submit">Оплатить поставку</button></form>` : canPay ? '<p>Для оплаты добавьте активный счёт в разделе «Финансы → Счета».</p>' : '';
  const received = new Date(supply.receivedAt || supply.createdAt);
  const receivedLabel = Number.isNaN(received.getTime()) ? '—' : received.toLocaleString('ru-RU');
  const branch = branchById(supply.branchId);
  supplyDetails.innerHTML = `<header><div><p class="supply-details-eyebrow">Поставка · ${escapeHtml(branch?.name || 'Заведение')}</p><h2>${escapeHtml(supply.number)} · ${escapeHtml(supply.supplier)}</h2></div><button type="button" data-close-supply class="icon-button" aria-label="Закрыть">×</button></header><div class="supply-details-meta"><div><span>Дата приёмки</span><strong>${escapeHtml(receivedLabel)}</strong></div><div><span>Накладная</span><strong>${escapeHtml(supply.invoiceNumber || 'Без номера')}</strong></div><div><span>Принял</span><strong>${escapeHtml(supply.receivedBy || supply.createdBy || '—')}</strong></div></div>${currentRole === 'owner' ? `<button type="button" class="secondary-action supply-details-edit" data-edit-supply="${escapeHtml(supply.id)}">Редактировать поставку</button>` : ''}<section class="supply-details-items"><header><h3>Состав</h3><span>${(supply.items || []).length} ${pluralRu((supply.items || []).length, 'позиция', 'позиции', 'позиций')}</span></header><div class="supply-detail-items">${(supply.items || []).map(i=>{const unit=logisticsItem(i.itemId)?.unit||'шт';return `<div><span><strong>${escapeHtml(logisticsItem(i.itemId)?.name || i.itemId)}</strong><small>${catalogDisplayQuantity(i.quantity,unit).toLocaleString('ru-RU')} ${escapeHtml(catalogDisplayUnit(unit))} × ${money(catalogDisplayPrice(i.price,unit))} / ${escapeHtml(catalogDisplayUnit(unit))}</small></span><strong>${money(Number(i.quantity || 0) * Number(i.price || 0))}</strong></div>`}).join('') || '<p>Позиции не указаны</p>'}</div><footer><span>Итого</span><strong>${money(supply.total || 0)}</strong></footer></section><section class="supply-details-payments"><header><h3>Оплата</h3><strong>${supplyPaymentStatusLabel(supply.paymentStatus)}</strong></header><div class="supply-details-totals"><div><span>Оплачено</span><strong>${money(supply.paidTotal || 0)}</strong></div><div><span>Долг</span><strong>${money(debt)}</strong></div></div>${(supply.payments || []).map(p=>`<article class="supply-payment-history"><div><strong>${money(p.amount)}</strong><span>${escapeHtml(financeState.accounts.find(a=>a.id===p.accountId)?.name || '')}</span><small>${escapeHtml(new Date(p.occurredAt).toLocaleString('ru-RU'))}</small>${p.reversedAt ? `<small class="supply-payment-reversed">Отменён ${escapeHtml(new Date(p.reversedAt).toLocaleString('ru-RU'))} · ${escapeHtml(p.reversedBy)}<br>${escapeHtml(p.reversalReason)}</small>` : ''}</div>${currentRole === 'owner' && p.id && !p.reversedAt ? `<button type="button" class="icon-button" data-reverse-payment="${escapeHtml(p.id)}" title="Отменить оплату" aria-label="Отменить оплату ${money(p.amount)}">${uiIcon('arrow')}</button>` : ''}</article>`).join('') || '<p class="supply-details-empty">Оплат пока нет</p>'}<section data-payment-reversal hidden></section>${paymentForm}</section>`;
  supplyDetails.querySelector('[data-close-supply]').onclick = ()=>supplyDetails.close();
  supplyDetails.querySelectorAll('[data-reverse-payment]').forEach(button => {
    button.onclick = () => openSupplyPaymentReversal(supply, button.dataset.reversePayment, accounts);
  });
  const form = supplyDetails.querySelector('form');
  if(form) {
    form.onsubmit = async event=>{
      event.preventDefault();
      const button = form.querySelector('button');
      if (button.disabled) return;
      button.disabled = true;
      form.querySelector('[data-error]').textContent = '';
      form.elements.account.disabled = true;
      form.elements.amount.disabled = true;
      try {
        const response = await runServerAction('supply.pay', {id, accountId:form.elements.account.value, amount:Number(form.elements.amount.value)});
        if(response) { openSupplyDetails(id); renderDocuments(); }
        else form.querySelector('[data-error]').textContent = $('#adminToast')?.textContent || 'Не удалось сохранить платёж. Проверьте соединение и повторите попытку.';
      } catch(error) { form.querySelector('[data-error]').textContent = error.message; }
      finally { button.disabled = false; form.elements.account.disabled = false; form.elements.amount.disabled = false; }
    };
  }
  if(!supplyDetails.open) supplyDetails.showModal();
}
function openSupplyPaymentReversal(supply, paymentId, accounts) {
  const payment = (supply.payments || []).find(p => p.id === paymentId);
  if (!payment || payment.reversedAt || currentRole !== 'owner') return;
  const section = supplyDetails.querySelector('[data-payment-reversal]');
  const payForm = supplyDetails.querySelector(':scope > form');
  if (payForm) payForm.hidden = true;
  section.hidden = false;
  section.innerHTML = `<form class="supply-reversal-form"><h3>Отменить оплату ${money(payment.amount)}</h3><p>Долг восстановится. Укажите, куда вернулись деньги.</p><label>Счёт возврата<select name="account" required>${accounts.map(a=>`<option value="${escapeHtml(a.id)}" ${a.id === payment.accountId ? 'selected' : ''}>${escapeHtml(a.name)}</option>`).join('')}</select></label><label>Причина<textarea name="reason" minlength="3" maxlength="1000" rows="2" required></textarea></label><p role="alert" data-error></p><div class="supply-reversal-actions"><button type="button" class="secondary-action" data-cancel-reversal>Назад</button><button type="submit" class="primary-button" ${accounts.length ? '' : 'disabled'}>Подтвердить отмену</button></div></form>`;
  section.querySelector('[data-cancel-reversal]').onclick = () => openSupplyDetails(supply.id);
  const form = section.querySelector('form');
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.dataset.pending) return;
    if (!form.reportValidity()) return;
    form.dataset.pending = 'true';
    const payload = {id:supply.id, paymentId, accountId:form.elements.account.value, reason:form.elements.reason.value.trim()};
    const controls = [...form.querySelectorAll('button,input,select,textarea')];
    controls.forEach(control => { control.disabled = true; });
    form.querySelector('[data-error]').textContent = '';
    try {
      const response = await runServerAction('supply.payment.reverse', payload);
      if (response) { openSupplyDetails(supply.id); renderDocuments(); showToast('Оплата отменена, долг восстановлен'); }
      else form.querySelector('[data-error]').textContent = $('#adminToast')?.textContent || 'Не удалось отменить оплату';
    } catch (error) { form.querySelector('[data-error]').textContent = error.message; }
    finally { delete form.dataset.pending; controls.forEach(control => { control.disabled = false; }); }
  };
  section.scrollIntoView({block:'nearest'});
  form.elements.reason.focus({preventScroll:true});
}
document.addEventListener('click', event=>{ const button=event.target.closest('[data-view-supply]'); if(button)openSupplyDetails(button.dataset.viewSupply); });
document.addEventListener('click', event=>{ const button=event.target.closest('[data-edit-supply]'); if(button)openSupplyEdit(button.dataset.editSupply); });

function prepareInventorySelection() {
  $('#inventorySelectionSearch').value = '';
  $('#inventorySelectionList').innerHTML = inventorySnapshotItems($('#inventoryWarehouse').value, 'full', '').map(item =>
    `<label class="inventory-selection-row"><input type="checkbox" data-inventory-select value="${escapeHtml(item.itemId)}"><span class="inventory-selection-name">${escapeHtml(logisticsItem(item.itemId)?.name || item.itemId)}</span></label>`
  ).join('');
  renderInventorySelection();
}

function renderInventorySelection() {
  const query = $('#inventorySelectionSearch').value.trim().toLocaleLowerCase();
  const rows = [...document.querySelectorAll('#inventorySelectionList .inventory-selection-row')];
  rows.forEach(row => { row.hidden = !row.textContent.toLocaleLowerCase().includes(query); });
  const selected = rows.filter(row => row.querySelector('input').checked).length;
  $('#inventorySelectionCount').textContent = `Выбрано: ${selected} из ${rows.length}`;
  $('#inventorySelectionEmpty').classList.toggle('hidden', rows.some(row => !row.hidden));
}
$('#inventoryScope').addEventListener('change',()=>{
 const scope=$('#inventoryScope').value;
 $('#inventorySelection').classList.toggle('hidden',scope!=='selected');
 $('#inventoryCountedAt').disabled=scope==='serving';
 if(scope==='serving')$('#inventoryCountedAt').value='';
});
$('#inventorySelectionSearch').oninput=renderInventorySelection;
$('#inventorySelectionList').addEventListener('change', renderInventorySelection);

// Disclosures keep occasional tools out of the main workflow.
{
  const disclosures = [...document.querySelectorAll('.ux-tools, .ux-advanced-filters')];
  document.addEventListener('click', event => {
    disclosures.forEach(details => {
      if (details.open && !details.contains(event.target)) details.open = false;
    });
    const command = event.target.closest('.ux-tools-panel button');
    if (command) command.closest('.ux-tools').open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    disclosures.filter(details => details.open).forEach(details => {
      details.open = false;
      details.querySelector('summary').focus();
    });
  });
  const extraFilters = document.querySelector('.ux-advanced-filters');
  const updateExtraFilterCount = () => {
    if (!extraFilters) return;
    const count = [...extraFilters.querySelectorAll('select')].filter(select => select.id !== 'ingredientSort' && select.value !== '').length;
    const badge = document.querySelector('#ingredientExtraFilterCount');
    badge.hidden = !count;
    badge.textContent = count ? String(count) : '';
    extraFilters.classList.toggle('has-active-filters', count > 0);
  };
  extraFilters?.addEventListener('change', updateExtraFilterCount);
  document.querySelector('#resetIngredientFilters')?.addEventListener('click', updateExtraFilterCount);
  updateExtraFilterCount();
}

// Reuse the role-filtered navigation in a native modal on small screens.
(() => {
  const phone = matchMedia('(max-width:700px)');
  const sidebar = document.querySelector('#appSidebar');
  const anchor = document.createComment('Desktop navigation');
  sidebar.before(anchor);
  const dialog = document.createElement('dialog');
  dialog.id = 'mobileAdminDialog';
  dialog.className = 'mobile-admin-dialog';
  dialog.setAttribute('aria-label', 'Разделы Oimo');
  document.body.append(dialog);
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'mobile-admin-close icon-button';
  close.setAttribute('aria-label', 'Закрыть разделы');
  close.innerHTML = uiIcon('close');
  sidebar.querySelector('.admin-brand').append(close);
  const logout = document.createElement('button');
  logout.type = 'button'; logout.className = 'mobile-admin-signout';
  logout.innerHTML = uiIcon('logout') + 'Выйти из аккаунта';
  logout.onclick = () => document.querySelector('#signOutButton').click();
  sidebar.querySelector('.sidebar-bottom').append(logout);
  const navigation = document.createElement('nav');
  navigation.className = 'mobile-admin-navigation';
  navigation.setAttribute('aria-label', 'Основные разделы');
  const destinations = [
    ['dashboard', 'Главная', 'home'], ['reports', 'Продажи', 'chart'],
    ['inventory', 'Склад', 'inventory'], ['finance', 'Финансы', 'wallet']
  ];
  navigation.innerHTML = destinations.map(([view, label, icon]) => `<button type="button" data-mobile-admin-view="${view}">${uiIcon(icon)}<span>${label}</span></button>`).join('') +
    `<button type="button" data-mobile-admin-more aria-controls="mobileAdminDialog" aria-expanded="false"><svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Ещё</span></button>`;
  document.querySelector('.admin-shell').append(navigation);
  const menu = document.querySelector('#mobileAdminMenu');
  const more = navigation.querySelector('[data-mobile-admin-more]');
  let opener = menu;
  const open = source => {
    if (!phone.matches || dialog.open) return;
    opener = source || menu;
    dialog.showModal();
    menu.setAttribute('aria-expanded', 'true'); more.setAttribute('aria-expanded', 'true');
    close.focus();
  };
  const dismiss = () => { if (dialog.open) dialog.close(); };
  menu.onclick = () => open(menu); more.onclick = () => open(more); close.onclick = dismiss;
  dialog.addEventListener('click', event => { if (event.target === dialog) dismiss(); });
  dialog.addEventListener('close', () => {
    menu.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-expanded', 'false');
    if (phone.matches) opener.focus({preventScroll:true});
  });
  // A group expands in the drawer. A destination closes it after its own handler.
  sidebar.addEventListener('click', event => {
    const command = event.target.closest('button,a');
    if (command && !command.hasAttribute('data-nav-section') && command !== close) dismiss();
  });
  navigation.addEventListener('click', event => {
    const button = event.target.closest('[data-mobile-admin-view]');
    if (!button || !canAccessView(button.dataset.mobileAdminView)) return;
    const view = button.dataset.mobileAdminView;
    const roleNav = sidebar.querySelector(`.role-navigation[data-role-navigation="${currentRole}"]`);
    const target = currentRole === 'owner' ? {
      dashboard:'[data-view="dashboard"]', reports:'[data-owner-analytics-tab="sales"]',
      inventory:'[data-owner-stock-tab="overview"]', finance:'[data-owner-finance-tab="pnl"]'
    }[view] : view === 'inventory' ? '[data-role-route="inventory/overview"]' : `[data-view="${view}"]`;
    roleNav?.querySelector(target)?.click();
    refresh();
  });
  function refresh() {
    const view = document.querySelector('.admin-view.active')?.id.replace('view-', '');
    let primary = false;
    navigation.querySelectorAll('[data-mobile-admin-view]').forEach(button => {
      const allowed = canAccessView(button.dataset.mobileAdminView);
      button.hidden = !allowed;
      const active = allowed && button.dataset.mobileAdminView === view;
      button.classList.toggle('active', active);
      if (active) { button.setAttribute('aria-current', 'page'); primary = true; }
      else button.removeAttribute('aria-current');
    });
    more.classList.toggle('active', !primary);
    if (!primary) more.setAttribute('aria-current', 'page'); else more.removeAttribute('aria-current');
  }
  function layout() {
    dismiss();
    if (phone.matches) dialog.append(sidebar);
    else anchor.after(sidebar);
    refresh();
  }
  phone.addEventListener('change', layout);
  new MutationObserver(refresh).observe(document.querySelector('#breadcrumbTitle'), {childList:true});
  window.OimoMobileAdmin = {open:() => open(menu), close:dismiss, refresh};
  layout();
})();

// Compact records show the useful summary first; full data stays in the same row.
(() => {
  const registries = {productsTable:[0,4,6,7],recipesTable:[0,2,4,5],preparationsTable:[0,2,3,4],employeesTable:[0,1,4,5],registersTable:[0,1,4,5]};
  for (const [id, summary] of Object.entries(registries)) {
    const body = document.getElementById(id), table = body.closest('table');
    table.classList.add('mobile-record-table');
    function label() {
      const headings = [...table.querySelectorAll('thead th')].map(cell => cell.textContent.trim());
      [...body.rows].forEach((row, index) => {
        if (row.cells.length < 2 || row.querySelector('[data-mobile-record-toggle]')) return;
        row.id ||= `mobile-record-${id}-${index}`;
        [...row.cells].forEach((cell, column) => {
          cell.dataset.mobileLabel = headings[column] || '';
          cell.classList.toggle('mobile-record-extra', !summary.includes(column));
        });
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'mobile-record-toggle';
        button.dataset.mobileRecordToggle = ''; button.textContent = 'Подробнее';
        button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-controls', row.id);
        row.lastElementChild.append(button);
      });
    }
    table.addEventListener('click', event => {
      const toggle = event.target.closest('[data-mobile-record-toggle]');
      if (!toggle) return;
      const expanded = toggle.closest('tr').classList.toggle('mobile-record-expanded');
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.textContent = expanded ? 'Свернуть' : 'Подробнее';
    });
    new MutationObserver(label).observe(body, {childList:true});
    label();
  }
})();

// Keep long access forms scrollable while their Save/Cancel actions stay visible.
for (const id of ['employeeModal', 'registerModal']) {
  const editor = document.querySelector(`#${id} > .admin-modal`);
  const footer = editor.querySelector(':scope > .modal-actions');
  const body = document.createElement('div'); body.className = 'mobile-access-editor-body';
  [...editor.children].filter(child => child.tagName !== 'HEADER' && child !== footer).forEach(child => body.append(child));
  editor.insertBefore(body, footer);
}

$("#stockWarehouseFilter").addEventListener("change",()=>renderStock());
