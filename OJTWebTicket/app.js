const STORAGE_KEY = "ojt_ticketing_tickets";

function loadTickets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function saveTickets(tickets) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString();
}

function nextId(tickets) {
  if (!tickets.length) return 1;
  return Math.max(...tickets.map(t => t.id)) + 1;
}

function createTicketRow(ticket) {
  const tr = document.createElement("tr");
  tr.dataset.id = String(ticket.id);

  const statusBadgeClass =
    ticket.status === "Closed"
      ? "badge-closed"
      : ticket.status === "In Progress"
      ? "badge-in-progress"
      : "badge-open";

  const priorityBadgeClass =
    ticket.priority === "High"
      ? "badge-high"
      : ticket.priority === "Medium"
      ? "badge-medium"
      : "badge-low";

  tr.innerHTML = `
    <td>#${ticket.id}</td>
    <td>${ticket.title}</td>
    <td>
      <span class="badge ${statusBadgeClass}">${ticket.status}</span>
    </td>
    <td>
      <span class="badge ${priorityBadgeClass}">${ticket.priority}</span>
    </td>
    <td>${formatDate(ticket.createdAt)}</td>
    <td>
      <select class="inline-status">
        <option value="Open"${ticket.status === "Open" ? " selected" : ""}>Open</option>
        <option value="In Progress"${ticket.status === "In Progress" ? " selected" : ""}>In Progress</option>
        <option value="Closed"${ticket.status === "Closed" ? " selected" : ""}>Closed</option>
      </select>
      <button type="button" class="delete-btn">Delete</button>
    </td>
  `;

  return tr;
}

function renderTickets(tickets, filters) {
  const body = document.getElementById("tickets-body");
  const emptyState = document.getElementById("empty-state");
  body.innerHTML = "";

  const visible = tickets.filter(t => {
    const statusMatch =
      filters.status === "all" ? true : t.status === filters.status;
    const priorityMatch =
      filters.priority === "all" ? true : t.priority === filters.priority;
    return statusMatch && priorityMatch;
  });

  if (!visible.length) {
    emptyState.style.display = "block";
    return;
  }

  emptyState.style.display = "none";
  visible
    .slice()
    .sort((a, b) => b.id - a.id)
    .forEach(ticket => {
      body.appendChild(createTicketRow(ticket));
    });
}

function main() {
  let tickets = loadTickets();

  const form = document.getElementById("ticket-form");
  const filterStatus = document.getElementById("filter-status");
  const filterPriority = document.getElementById("filter-priority");
  const tableBody = document.getElementById("tickets-body");

  const filters = {
    status: "all",
    priority: "all",
  };

  renderTickets(tickets, filters);

  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);

    const title = String(data.get("title") || "").trim();
    const description = String(data.get("description") || "").trim();
    const priority = String(data.get("priority") || "Medium");
    const status = String(data.get("status") || "Open");

    if (!title || !description) {
      return;
    }

    tickets = [
      ...tickets,
      {
        id: nextId(tickets),
        title,
        description,
        priority,
        status,
        createdAt: new Date().toISOString(),
      },
    ];

    saveTickets(tickets);
    form.reset();
    form.priority.value = "Medium";
    form.status.value = "Open";
    renderTickets(tickets, filters);
  });

  filterStatus.addEventListener("change", () => {
    filters.status = filterStatus.value;
    renderTickets(tickets, filters);
  });

  filterPriority.addEventListener("change", () => {
    filters.priority = filterPriority.value;
    renderTickets(tickets, filters);
  });

  tableBody.addEventListener("change", event => {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    if (!target.classList.contains("inline-status")) return;

    const tr = target.closest("tr");
    if (!tr) return;
    const id = Number(tr.dataset.id);
    if (!id) return;

    const ticket = tickets.find(t => t.id === id);
    if (!ticket) return;

    ticket.status = target.value;
    saveTickets(tickets);
    renderTickets(tickets, filters);
  });

  tableBody.addEventListener("click", event => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    if (!target.classList.contains("delete-btn")) return;

    const tr = target.closest("tr");
    if (!tr) return;

    const id = Number(tr.dataset.id);
    if (!id) return;

    tickets = tickets.filter(t => t.id !== id);
    saveTickets(tickets);
    renderTickets(tickets, filters);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", main);
} else {
  main();
}

