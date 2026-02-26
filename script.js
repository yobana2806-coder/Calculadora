const STORAGE_KEY = "agenda_contactos_v1";

const form = document.getElementById("contact-form");
const idInput = document.getElementById("contact-id");
const nameInput = document.getElementById("name");
const phoneInput = document.getElementById("phone");
const emailInput = document.getElementById("email");
const companyInput = document.getElementById("company");
const notesInput = document.getElementById("notes");

const saveBtn = document.getElementById("save-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const sectionTitle = document.querySelector(".panel h2");

const searchInput = document.getElementById("search");
const filterSelect = document.getElementById("filter");
const sortSelect = document.getElementById("sort");

const list = document.getElementById("contact-list");
const totalCount = document.getElementById("total-count");
const favoriteCount = document.getElementById("favorite-count");

if (
  !form
  || !idInput
  || !nameInput
  || !phoneInput
  || !emailInput
  || !companyInput
  || !notesInput
  || !saveBtn
  || !cancelEditBtn
  || !searchInput
  || !filterSelect
  || !sortSelect
  || !list
  || !totalCount
  || !favoriteCount
) {
  console.error("No se encontraron los elementos principales de la agenda.");
} else {
  let contacts = loadContacts();

  const normalizeText = (value) => value.trim().replace(/\s+/g, " ");

  function loadContacts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }

      return parsed
        .map((contact) => ({
          id: String(contact.id || ""),
          name: String(contact.name || ""),
          phone: String(contact.phone || ""),
          email: String(contact.email || ""),
          company: String(contact.company || ""),
          notes: String(contact.notes || ""),
          favorite: Boolean(contact.favorite),
          createdAt: Number(contact.createdAt || Date.now()),
          updatedAt: Number(contact.updatedAt || Date.now())
        }))
        .filter((contact) => contact.id && contact.name && contact.phone);
    } catch (error) {
      return [];
    }
  }

  function saveContacts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
    } catch (error) {
      window.alert("No se pudo guardar en el navegador.");
    }
  }

  function generateId() {
    return `${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
  }

  function formatDate(timestamp) {
    try {
      return new Intl.DateTimeFormat("es-MX", {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(timestamp);
    } catch (error) {
      return new Date(timestamp).toLocaleString();
    }
  }

  function getVisibleContacts() {
    const term = normalizeText(searchInput.value).toLowerCase();
    const filterValue = filterSelect.value;
    const sortValue = sortSelect.value;

    const filtered = contacts.filter((contact) => {
      if (filterValue === "favorites" && !contact.favorite) {
        return false;
      }

      if (!term) {
        return true;
      }

      const searchable = [
        contact.name,
        contact.phone,
        contact.email,
        contact.company,
        contact.notes
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(term);
    });

    filtered.sort((a, b) => {
      if (sortValue === "name-asc") {
        return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
      }

      if (sortValue === "name-desc") {
        return b.name.localeCompare(a.name, "es", { sensitivity: "base" });
      }

      return b.updatedAt - a.updatedAt;
    });

    return filtered;
  }

  function updateCounters() {
    totalCount.textContent = String(contacts.length);
    favoriteCount.textContent = String(contacts.filter((contact) => contact.favorite).length);
  }

  function createMetaLine(label, value, href) {
    const line = document.createElement("p");
    line.textContent = `${label}: `;

    if (href) {
      const link = document.createElement("a");
      link.href = href;
      link.textContent = value;
      line.append(link);
      return line;
    }

    const span = document.createElement("span");
    span.textContent = value;
    line.append(span);
    return line;
  }

  function createActionButton(action, text, extraClass = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = action;
    button.className = `action-btn ${extraClass}`.trim();
    button.textContent = text;
    return button;
  }

  function renderContacts() {
    const visibleContacts = getVisibleContacts();
    list.innerHTML = "";

    if (visibleContacts.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty-state";
      empty.textContent = "No hay contactos para mostrar con los filtros actuales.";
      list.append(empty);
      updateCounters();
      return;
    }

    visibleContacts.forEach((contact, index) => {
      const item = document.createElement("li");
      item.className = "contact-card";
      item.style.setProperty("--item-index", String(index));
      item.dataset.id = contact.id;

      const row = document.createElement("div");
      row.className = "contact-row";

      const name = document.createElement("p");
      name.className = "contact-name";
      name.textContent = contact.name;
      row.append(name);

      if (contact.favorite) {
        const chip = document.createElement("span");
        chip.className = "favorite-chip";
        chip.textContent = "Favorito";
        row.append(chip);
      }

      const meta = document.createElement("div");
      meta.className = "contact-meta";
      meta.append(createMetaLine("Telefono", contact.phone, `tel:${contact.phone}`));

      if (contact.email) {
        meta.append(createMetaLine("Correo", contact.email, `mailto:${contact.email}`));
      }

      if (contact.company) {
        meta.append(createMetaLine("Empresa", contact.company));
      }

      if (contact.notes) {
        meta.append(createMetaLine("Notas", contact.notes));
      }

      meta.append(createMetaLine("Actualizado", formatDate(contact.updatedAt)));

      const actions = document.createElement("div");
      actions.className = "contact-actions";
      actions.append(createActionButton("toggle-favorite", contact.favorite ? "Quitar favorito" : "Marcar favorito", "favorite"));
      actions.append(createActionButton("edit", "Editar"));
      actions.append(createActionButton("delete", "Eliminar", "warn"));

      item.append(row, meta, actions);
      list.append(item);
    });

    updateCounters();
  }

  function resetForm() {
    form.reset();
    idInput.value = "";
    saveBtn.textContent = "Guardar contacto";
    cancelEditBtn.hidden = true;
    if (sectionTitle) {
      sectionTitle.textContent = "Nuevo contacto";
    }
  }

  function fillForm(contact) {
    idInput.value = contact.id;
    nameInput.value = contact.name;
    phoneInput.value = contact.phone;
    emailInput.value = contact.email;
    companyInput.value = contact.company;
    notesInput.value = contact.notes;

    saveBtn.textContent = "Actualizar contacto";
    cancelEditBtn.hidden = false;
    if (sectionTitle) {
      sectionTitle.textContent = "Editar contacto";
    }

    nameInput.focus();
  }

  function findContactById(id) {
    return contacts.find((contact) => contact.id === id) || null;
  }

  function handleSave(event) {
    event.preventDefault();

    const name = normalizeText(nameInput.value);
    const phone = normalizeText(phoneInput.value);
    const email = normalizeText(emailInput.value).toLowerCase();
    const company = normalizeText(companyInput.value);
    const notes = normalizeText(notesInput.value);

    if (!name || !phone) {
      window.alert("Nombre y telefono son obligatorios.");
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      window.alert("Ingresa un correo valido.");
      return;
    }

    const now = Date.now();
    const existingId = idInput.value;

    if (existingId) {
      contacts = contacts.map((contact) => {
        if (contact.id !== existingId) {
          return contact;
        }

        return {
          ...contact,
          name,
          phone,
          email,
          company,
          notes,
          updatedAt: now
        };
      });
    } else {
      contacts.push({
        id: generateId(),
        name,
        phone,
        email,
        company,
        notes,
        favorite: false,
        createdAt: now,
        updatedAt: now
      });
    }

    saveContacts();
    renderContacts();
    resetForm();
  }

  function handleListAction(event) {
    const button = event.target.closest("button[data-action]");
    const card = event.target.closest(".contact-card");

    if (!button || !card) {
      return;
    }

    const id = card.dataset.id;
    if (!id) {
      return;
    }

    const action = button.dataset.action;
    const contact = findContactById(id);

    if (!contact) {
      return;
    }

    if (action === "toggle-favorite") {
      contacts = contacts.map((item) => (
        item.id === id
          ? { ...item, favorite: !item.favorite, updatedAt: Date.now() }
          : item
      ));
      saveContacts();
      renderContacts();
      return;
    }

    if (action === "edit") {
      fillForm(contact);
      return;
    }

    if (action === "delete") {
      const confirmed = window.confirm(`Eliminar a ${contact.name}?`);
      if (!confirmed) {
        return;
      }

      contacts = contacts.filter((item) => item.id !== id);
      if (idInput.value === id) {
        resetForm();
      }
      saveContacts();
      renderContacts();
    }
  }

  form.addEventListener("submit", handleSave);
  list.addEventListener("click", handleListAction);
  cancelEditBtn.addEventListener("click", resetForm);

  searchInput.addEventListener("input", renderContacts);
  filterSelect.addEventListener("change", renderContacts);
  sortSelect.addEventListener("change", renderContacts);

  renderContacts();
}
