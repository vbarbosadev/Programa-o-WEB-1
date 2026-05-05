const userName = document.querySelector("#user-name");
const userEmail = document.querySelector("#user-email");
const subjectCount = document.querySelector("#subject-count");
const subjectList = document.querySelector("#subject-list");
const subjectSelect = document.querySelector("#subject-select");
const subjectForm = document.querySelector("#subject-form");
const subjectMessage = document.querySelector("#subject-message");
const materialList = document.querySelector("#materials-list");
const materialTotal = document.querySelector("#material-total");
const materialDone = document.querySelector("#material-done");
const resultsCounter = document.querySelector("#results-counter");
const searchInput = document.querySelector("#search-input");
const typeFilter = document.querySelector("#type-filter");
const materialForm = document.querySelector("#material-form");
const materialFormTitle = document.querySelector("#material-form-title");
const materialSubmitButton = document.querySelector("#material-submit-button");
const materialCancelButton = document.querySelector("#material-cancel-button");
const materialMessage = document.querySelector("#material-message");
const emptyState = document.querySelector("#empty-state");
const logoutButton = document.querySelector("#logout-button");
const materialTitleInput = materialForm?.querySelector('input[name="title"]');
const materialSubjectSelect = materialForm?.querySelector('select[name="subjectId"]');
const materialTypeSelect = materialForm?.querySelector('select[name="type"]');
const materialContentTextarea = materialForm?.querySelector('textarea[name="content"]');

let subjects = [];
let materials = [];
let activeSubjectId = "";
let editingMaterialId = null;

if (!StudyHub.getToken()) {
  window.location.href = "/login";
}

function formatDisplayText(value) {
  return StudyHub.escapeHtml(StudyHub.normalizeDisplayText(value));
}

function getMaterialUrl(material) {
  const content = String(material.content || "").trim();

  try {
    const url = new URL(content);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.toString();
    }
  } catch (error) {
    return "";
  }

  return "";
}

function syncMaterialFormSubjectSelection() {
  if (!materialSubjectSelect || editingMaterialId !== null) {
    return;
  }

  if (activeSubjectId && subjects.some((subject) => String(subject.id) === activeSubjectId)) {
    materialSubjectSelect.value = activeSubjectId;
    return;
  }

  if (subjects.length > 0) {
    materialSubjectSelect.value = String(subjects[0].id);
  }
}

function renderSubjects() {
  subjectCount.textContent = String(subjects.length);
  subjectList.innerHTML =
    subjects.length > 0
      ? [
          `
            <li>
              <button
                class="subject-filter-button ${activeSubjectId === "" ? "active" : ""}"
                type="button"
                data-subject-id=""
              >
                Todas as disciplinas
              </button>
            </li>
          `,
          ...subjects.map(
            (subject) => `
              <li>
                <div class="subject-item-row">
                  <button
                    class="subject-filter-button ${String(subject.id) === activeSubjectId ? "active" : ""}"
                    type="button"
                    data-subject-id="${subject.id}"
                    data-action="filter-subject"
                  >
                    ${formatDisplayText(subject.name)}
                  </button>
                  <button
                    class="subject-delete-button"
                    type="button"
                    data-subject-id="${subject.id}"
                    data-action="delete-subject"
                    aria-label="Remover disciplina"
                    title="Remover disciplina"
                  >
                    ×
                  </button>
                </div>
              </li>
            `
          )
        ].join("")
      : "<li>Cadastre sua primeira disciplina para come&ccedil;ar.</li>";

  subjectSelect.innerHTML = subjects.length
    ? subjects
        .map(
          (subject) =>
            `<option value="${subject.id}">${formatDisplayText(subject.name)}</option>`
        )
        .join("")
    : '<option value="">Sem disciplinas cadastradas</option>';

  subjectSelect.disabled = subjects.length === 0;
  materialForm.querySelector('button[type="submit"]').disabled = subjects.length === 0;
  syncMaterialFormSubjectSelection();
}

function getTypeLabel(type) {
  const labels = {
    video: "Video",
    pdf: "PDF",
    link: "Link",
    note: "Anota\u00E7\u00E3o"
  };

  return labels[type] || type;
}

function updateSummary(filteredMaterials) {
  materialTotal.textContent = String(materials.length);
  materialDone.textContent = String(materials.filter((item) => item.isCompleted).length);
  resultsCounter.textContent = `${filteredMaterials.length} resultado(s)`;
}

function renderMaterials() {
  const searchValue = searchInput.value.trim().toLowerCase();
  const typeValue = typeFilter.value;

  const filteredMaterials = materials.filter((item) => {
    const searchMatches = !searchValue || item.title.toLowerCase().includes(searchValue);
    const typeMatches = !typeValue || item.type === typeValue;
    const subjectMatches = !activeSubjectId || String(item.subjectId) === activeSubjectId;
    return searchMatches && typeMatches && subjectMatches;
  });

  updateSummary(filteredMaterials);
  emptyState.classList.toggle("hidden", filteredMaterials.length > 0);

  materialList.innerHTML = filteredMaterials
    .map(
      (material) => `
        <article
          class="material-card ${material.isCompleted ? "completed" : ""} ${getMaterialUrl(material) ? "has-link" : ""}"
          ${getMaterialUrl(material) ? `data-url="${StudyHub.escapeHtml(getMaterialUrl(material))}" role="link" tabindex="0"` : ""}
        >
          <div class="material-meta">
            <span class="material-type type-${material.type}">${getTypeLabel(material.type)}</span>
            <span class="subject-pill">${formatDisplayText(material.subjectName)}</span>
          </div>
          <h3>${formatDisplayText(material.title)}</h3>
          <p class="material-description">${formatDisplayText(material.content)}</p>
          ${getMaterialUrl(material) ? '<p class="material-link-hint">Clique para abrir em uma nova p&aacute;gina</p>' : ""}
          <div class="material-actions">
            <button class="action-button complete" type="button" data-action="toggle" data-id="${material.id}">
              ${material.isCompleted ? "Marcar como pendente" : "Marcar como conclu\u00EDdo"}
            </button>
            <button class="action-button delete" type="button" data-action="delete" data-id="${material.id}">
              Remover
            </button>
          </div>
          <button
            class="edit-material-button"
            type="button"
            data-action="edit"
            data-id="${material.id}"
            aria-label="Editar material"
            title="Editar material"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 20h4l9.8-9.8a1.8 1.8 0 0 0 0-2.5l-1.5-1.5a1.8 1.8 0 0 0-2.5 0L4 16v4Z"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="m13 7 4 4"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </article>
      `
    )
    .join("");
}

function resetMaterialForm() {
  editingMaterialId = null;
  materialForm.reset();
  materialFormTitle.textContent = "Novo material";
  materialSubmitButton.textContent = "Adicionar material";
  materialCancelButton.classList.add("hidden");
  syncMaterialFormSubjectSelection();
  StudyHub.setMessage(materialMessage, "");
}

function startEditingMaterial(material) {
  if (!materialTitleInput || !materialSubjectSelect || !materialTypeSelect || !materialContentTextarea) {
    StudyHub.setMessage(materialMessage, "Nao foi possivel abrir a edicao deste material.", "error");
    return;
  }

  editingMaterialId = material.id;
  materialTitleInput.value = material.title;
  materialSubjectSelect.value = String(material.subjectId);
  materialTypeSelect.value = material.type;
  materialContentTextarea.value = material.content;
  materialFormTitle.textContent = "Editar material";
  materialSubmitButton.textContent = "Salvar altera\u00E7\u00F5es";
  materialCancelButton.classList.remove("hidden");
  StudyHub.setMessage(materialMessage, "Edite os campos e salve as altera\u00E7\u00F5es.");
  materialForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function loadUser() {
  const user = await StudyHub.apiFetch("/api/me");
  userName.textContent = user.name;
  userEmail.textContent = user.email;
}

async function loadSubjects() {
  subjects = await StudyHub.apiFetch("/api/subjects");
  renderSubjects();
}

async function loadMaterials() {
  materials = await StudyHub.apiFetch("/api/materials");
  renderMaterials();
}

async function bootstrapDashboard() {
  try {
    await Promise.all([loadUser(), loadSubjects(), loadMaterials()]);
  } catch (error) {
    StudyHub.clearToken();
    window.location.href = "/login";
  }
}

searchInput?.addEventListener("input", renderMaterials);
typeFilter?.addEventListener("change", renderMaterials);
subjectList?.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const action = target.dataset.action || "filter-subject";
  const subjectId = String(target.dataset.subjectId || "");

  if (action === "filter-subject") {
    activeSubjectId = subjectId;
    renderSubjects();
    renderMaterials();
    return;
  }

  if (action === "delete-subject") {
    const subject = subjects.find((item) => String(item.id) === subjectId);
    if (!subject) {
      return;
    }

    const shouldDelete = window.confirm(
      `Remover a disciplina "${StudyHub.normalizeDisplayText(subject.name)}" e todos os materiais vinculados a ela?`
    );

    if (!shouldDelete) {
      return;
    }

    StudyHub.apiFetch(`/api/subjects/${subjectId}`, { method: "DELETE" })
      .then(() => {
        subjects = subjects.filter((item) => String(item.id) !== subjectId);
        materials = materials.filter((item) => String(item.subjectId) !== subjectId);

        if (activeSubjectId === subjectId) {
          activeSubjectId = "";
        }

        if (editingMaterialId !== null) {
          const editingMaterialStillExists = materials.some((item) => item.id === editingMaterialId);
          if (!editingMaterialStillExists) {
            resetMaterialForm();
          }
        }

        renderSubjects();
        renderMaterials();
        StudyHub.setMessage(subjectMessage, "Disciplina removida com sucesso.", "success");
      })
      .catch((error) => {
        StudyHub.setMessage(subjectMessage, error.message, "error");
      });
  }
});

materialForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const isEditing = editingMaterialId !== null;
  const formData = new FormData(materialForm);
  const payload = {
    title: formData.get("title"),
    subjectId: Number(formData.get("subjectId")),
    type: formData.get("type"),
    content: formData.get("content")
  };

  StudyHub.setMessage(
    materialMessage,
    isEditing ? "Salvando altera\u00E7\u00F5es..." : "Adicionando material..."
  );

  try {
    const endpoint = isEditing ? `/api/materials/${editingMaterialId}` : "/api/materials";
    const method = isEditing ? "PATCH" : "POST";

    const savedMaterial = await StudyHub.apiFetch(endpoint, {
      method,
      body: JSON.stringify(payload)
    });

    if (!isEditing) {
      materials.unshift(savedMaterial);
    } else {
      materials = materials.map((item) => (item.id === editingMaterialId ? savedMaterial : item));
    }

    resetMaterialForm();
    renderMaterials();
    StudyHub.setMessage(
      materialMessage,
      isEditing ? "Material editado com sucesso." : "Material adicionado com sucesso.",
      "success"
    );
  } catch (error) {
    StudyHub.setMessage(materialMessage, error.message, "error");
  }
});

subjectForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(subjectForm);
  const name = String(formData.get("name") || "").trim();

  StudyHub.setMessage(subjectMessage, "Adicionando disciplina...");

  try {
    const subject = await StudyHub.apiFetch("/api/subjects", {
      method: "POST",
      body: JSON.stringify({ name })
    });

    subjects.push(subject);
    subjects.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    renderSubjects();
    subjectForm.reset();
    StudyHub.setMessage(subjectMessage, "Disciplina cadastrada com sucesso.", "success");
  } catch (error) {
    StudyHub.setMessage(subjectMessage, error.message, "error");
  }
});

materialList?.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }

  const buttonTarget = target.closest("button");
  if (!buttonTarget) {
    const card = target.closest(".material-card[data-url]");
    if (card instanceof HTMLElement && card.dataset.url) {
      window.open(card.dataset.url, "_blank", "noopener,noreferrer");
    }
    return;
  }

  const action = buttonTarget.dataset.action;
  const materialId = Number(buttonTarget.dataset.id);

  const material = materials.find((item) => item.id === materialId);
  if (!material && action !== "delete") {
    return;
  }

  try {
    if (action === "edit") {
      startEditingMaterial(material);
      return;
    }

    if (action === "toggle") {
      const updatedMaterial = await StudyHub.apiFetch(`/api/materials/${materialId}/complete`, {
        method: "PATCH",
        body: JSON.stringify({ isCompleted: !material.isCompleted })
      });

      materials = materials.map((item) => (item.id === materialId ? updatedMaterial : item));
    }

    if (action === "delete") {
      await StudyHub.apiFetch(`/api/materials/${materialId}`, {
        method: "DELETE"
      });
      materials = materials.filter((item) => item.id !== materialId);

      if (editingMaterialId === materialId) {
        resetMaterialForm();
      }

      StudyHub.setMessage(materialMessage, "Material removido com sucesso.", "success");
    }

    renderMaterials();
  } catch (error) {
    StudyHub.setMessage(materialMessage, error.message, "error");
  }
});

materialList?.addEventListener("keydown", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }

  const card = target.closest(".material-card[data-url]");
  if (!(card instanceof HTMLElement) || !card.dataset.url) {
    return;
  }

  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    window.open(card.dataset.url, "_blank", "noopener,noreferrer");
  }
});

materialCancelButton?.addEventListener("click", () => {
  resetMaterialForm();
});

logoutButton?.addEventListener("click", async () => {
  try {
    await StudyHub.apiFetch("/api/auth/logout", { method: "POST" });
  } catch (error) {
    console.error(error);
  }

  StudyHub.clearToken();
  window.location.href = "/login";
});

bootstrapDashboard();
