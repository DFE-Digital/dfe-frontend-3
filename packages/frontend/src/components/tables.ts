import { elements, nextId, visibleText } from "./shared.js";

type SortKind = "text" | "number" | "date";

interface TableSettings {
  searchable: boolean;
  sortable: boolean;
}

export interface DataTableOptions {
  searching: boolean;
  ordering: boolean;
  paging: true;
  autoWidth: false;
  language: {
    search: string;
    emptyTable: string;
    info: string;
    infoEmpty: string;
    zeroRecords: string;
  };
}

export interface DataTableInstance {
  draw?: () => DataTableInstance;
  destroy?: () => void;
}

export interface DataTableConstructor {
  new(table: HTMLTableElement, options: DataTableOptions): DataTableInstance;
}

const initialized = new WeakSet<HTMLElement>();
const dataTablesInitialized = new WeakSet<HTMLElement>();

function readSettings(wrapper: HTMLElement): TableSettings {
  const searchable = wrapper.dataset.dfeSearchable;
  const sortable = wrapper.dataset.dfeSortable;
  if ((searchable !== undefined && searchable !== "true" && searchable !== "false") ||
      (sortable !== undefined && sortable !== "true" && sortable !== "false")) {
    throw new Error("DfE table searchable and sortable settings must be 'true' or 'false'.");
  }
  return { searchable: searchable === "true", sortable: sortable === "true" };
}

function getTable(wrapper: HTMLElement): HTMLTableElement {
  const table = wrapper.querySelector<HTMLTableElement>("table");
  if (!table || !table.tHead || table.tBodies.length !== 1) {
    throw new Error("DfE tables require a table with a header and exactly one tbody.");
  }
  return table;
}

function cellValue(cell: HTMLTableCellElement, kind: SortKind): string | number {
  const value = cell.dataset.sortValue ?? visibleText(cell);
  if (kind === "text") {
    return value.toLocaleLowerCase();
  }
  if (kind === "number") {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim()) || !Number.isFinite(Number(value))) {
      throw new Error(`DfE table contains an invalid number sort value: "${value}".`);
    }
    return Number(value);
  }
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(value)) {
    throw new Error(`DfE table contains an invalid ISO date sort value: "${value}".`);
  }
  const datePart = value.slice(0, 10);
  if (new Date(`${datePart}T00:00:00Z`).toISOString().slice(0, 10) !== datePart) {
    throw new Error(`DfE table contains an invalid ISO date sort value: "${value}".`);
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    throw new Error(`DfE table contains an invalid ISO date sort value: "${value}".`);
  }
  return timestamp;
}

function addNativeSearch(wrapper: HTMLElement, table: HTMLTableElement): void {
  const search = document.createElement("input");
  search.type = "search";
  search.id = nextId("dfe-table-search");
  search.className = "dfe-table__search govuk-input";
  const label = document.createElement("label");
  label.htmlFor = search.id;
  label.className = "govuk-label";
  label.textContent = "Search this table";
  const controls = document.createElement("div");
  controls.className = "dfe-table__controls";
  const status = document.createElement("p");
  status.className = "dfe-table__status govuk-visually-hidden";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");
  controls.append(label, search);
  wrapper.prepend(controls, status);
  const rows = Array.from(table.tBodies).flatMap((body) => Array.from(body.rows));
  const initiallyHidden = new Map(rows.map((row) => [row, row.hidden]));
  const update = (): void => {
    const query = search.value.trim().toLocaleLowerCase();
    let visible = 0;
    rows.forEach((row) => {
      const matches = !query || visibleText(row).toLocaleLowerCase().includes(query);
      row.hidden = initiallyHidden.get(row) === true || !matches;
      if (!row.hidden) {
        visible += 1;
      }
    });
    status.textContent = `${visible} of ${rows.length} ${rows.length === 1 ? "row" : "rows"} shown.`;
  };
  search.addEventListener("input", update);
  update();
}

function addNativeSorting(table: HTMLTableElement, status: HTMLElement): void {
  const headers = Array.from(table.tHead?.rows[0]?.cells ?? [])
    .filter((header): header is HTMLTableCellElement => header instanceof HTMLTableCellElement && header.hasAttribute("data-dfe-sort"));
  if (headers.length === 0) {
    throw new Error("A sortable DfE table requires at least one th with data-dfe-sort.");
  }
  headers.forEach((header) => {
    const kind = header.dataset.dfeSort;
    if (kind !== "text" && kind !== "number" && kind !== "date") {
      throw new Error(`Invalid DfE table sort type: ${kind ?? ""}.`);
    }
    const label = visibleText(header);
    if (!label) {
      throw new Error("Sortable DfE table headers require visible text.");
    }
    if (!header.hasAttribute("scope")) {
      header.scope = "col";
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dfe-table__sort govuk-link";
    button.setAttribute("aria-label", `Sort by ${label}`);
    while (header.firstChild) {
      button.append(header.firstChild);
    }
    header.append(button);
  });

  headers.forEach((header) => {
    const button = header.querySelector<HTMLButtonElement>("button.dfe-table__sort");
    const kind = header.dataset.dfeSort as SortKind;
    button?.addEventListener("click", () => {
      const bodyRows = Array.from(table.tBodies).flatMap((body) => Array.from(body.rows));
      const columnIndex = header.cellIndex;
      const direction = header.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
      try {
        const values = bodyRows.map((row, index) => {
          const cell = row.cells[columnIndex];
          if (!cell) {
            throw new Error(`DfE table row ${index + 1} has no cell for sortable column "${visibleText(header)}".`);
          }
          return { row, index, value: cellValue(cell, kind) };
        });
        const multiplier = direction === "ascending" ? 1 : -1;
        values.sort((left, right) => {
          if (left.value < right.value) return -1 * multiplier;
          if (left.value > right.value) return 1 * multiplier;
          return left.index - right.index;
        });
        table.tHead?.querySelectorAll("[aria-sort]").forEach((item) => item.removeAttribute("aria-sort"));
        header.setAttribute("aria-sort", direction);
        const body = table.tBodies[0];
        values.forEach(({ row }) => body.append(row));
        status.textContent = `Sorted by ${visibleText(header)} ${direction}.`;
      } catch (error) {
        const problem = error instanceof Error ? error : new Error("Invalid DfE table sort data.");
        console.error("DfE table could not be sorted.", problem);
        status.textContent = `Could not sort by ${visibleText(header)}. ${problem.message}`;
      }
    });
  });
}

export function initTables(root: ParentNode = document): void {
  elements<HTMLElement>(root, "[data-dfe-table]").forEach((wrapper) => {
    if (initialized.has(wrapper) || wrapper.hasAttribute("data-dfe-datatable")) {
      return;
    }
    const settings = readSettings(wrapper);
    const table = getTable(wrapper);
    let status = wrapper.querySelector<HTMLElement>('[role="status"]');
    if (settings.searchable) {
      addNativeSearch(wrapper, table);
      status = wrapper.querySelector<HTMLElement>('[role="status"]');
    }
    if (!status) {
      status = document.createElement("p");
      status.className = "dfe-table__status govuk-visually-hidden";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      status.setAttribute("aria-atomic", "true");
      wrapper.append(status);
    }
    if (settings.sortable) {
      addNativeSorting(table, status);
    }
    initialized.add(wrapper);
  });
}

export function initDataTables(DataTable: DataTableConstructor, root: ParentNode = document): void {
  elements<HTMLElement>(root, "[data-dfe-table][data-dfe-datatable]").forEach((wrapper) => {
    if (dataTablesInitialized.has(wrapper)) {
      return;
    }
    const settings = readSettings(wrapper);
    const table = getTable(wrapper);
    const caption = table.caption ? visibleText(table.caption) : "";
    if (!caption) {
      throw new Error("DfE DataTables require a visible table caption.");
    }
    new DataTable(table, {
      searching: settings.searchable,
      ordering: settings.sortable,
      paging: true,
      autoWidth: false,
      language: {
        search: `Search ${caption}:`,
        emptyTable: "No data available in table",
        info: "Showing _START_ to _END_ of _TOTAL_ entries",
        infoEmpty: "Showing 0 to 0 of 0 entries",
        zeroRecords: "No matching records found"
      }
    });
    dataTablesInitialized.add(wrapper);
  });
}
