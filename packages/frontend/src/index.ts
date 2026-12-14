export { initPageNavigation, initSubNavigation } from "./components/page-navigation.js";
export { initHeaderSearch } from "./components/header-search.js";
export { initHeaders } from "./components/header.js";
export { initBackToTop } from "./components/back-to-top.js";
export { initContextMenus } from "./components/context-menu.js";
export { initDialogs } from "./components/dialogs.js";
export { initAutocomplete } from "./components/autocomplete.js";
export { initTables, initDataTables } from "./components/tables.js";
export type { DataTableConstructor, DataTableOptions, DataTableInstance } from "./components/tables.js";
export { initOptionSelects } from "./components/option-select.js";
export { initPrintButtons } from "./components/print.js";
export { initReorderableLists } from "./components/reorder.js";
export { initInterventions } from "./components/interventions.js";

import { initBackToTop } from "./components/back-to-top.js";
import { initContextMenus } from "./components/context-menu.js";
import { initDialogs } from "./components/dialogs.js";
import { initAutocomplete } from "./components/autocomplete.js";
import { initTables } from "./components/tables.js";
import { initOptionSelects } from "./components/option-select.js";
import { initPrintButtons } from "./components/print.js";
import { initReorderableLists } from "./components/reorder.js";
import { initInterventions } from "./components/interventions.js";
import { initHeaderSearch } from "./components/header-search.js";
import { initHeaders } from "./components/header.js";
import { initPageNavigation, initSubNavigation } from "./components/page-navigation.js";

export function initComponents(root: ParentNode = document): void {
  initHeaderSearch(root);
  initHeaders(root);
  initPageNavigation(root);
  initSubNavigation(root);
  initBackToTop(root);
  initContextMenus(root);
  initDialogs(root);
  initTables(root);
  initAutocomplete(root);
  initOptionSelects(root);
  initPrintButtons(root);
  initReorderableLists(root);
  initInterventions(root);
}

export function setInterFont(enabled: boolean): void {
  document.documentElement.dataset.dfeFont = enabled ? "inter" : "system";
}
