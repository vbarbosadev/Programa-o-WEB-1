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
const driveStatus = document.querySelector("#drive-status");
const driveConnectButton = document.querySelector("#drive-connect-button");
const driveDisconnectButton = document.querySelector("#drive-disconnect-button");
const driveTools = document.querySelector("#drive-tools");
const driveSearchInput = document.querySelector("#drive-search-input");
const driveSearchButton = document.querySelector("#drive-search-button");
const driveSaveSubjectButton = document.querySelector("#drive-save-subject-button");
const driveUploadForm = document.querySelector("#drive-upload-form");
const driveFileInput = document.querySelector("#drive-file-input");
const driveFilesList = document.querySelector("#drive-files-list");
const driveMessage = document.querySelector("#drive-message");
const materialTitleInput = materialForm?.querySelector('input[name="title"]');
const materialSubjectSelect = materialForm?.querySelector('select[name="subjectId"]');
const materialTypeSelect = materialForm?.querySelector('select[name="type"]');
const materialContentTextarea = materialForm?.querySelector('textarea[name="content"]');

let subjects = [];
let materials = [];
let activeSubjectId = "";
let editingMaterialId = null;
let materialRequestId = 0;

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
                  <button
                    class="subject-drive-button"
                    type="button"
                    data-subject-id="${subject.id}"
                    data-action="save-subject-drive"
                    aria-label="Salvar pasta no Google Drive"
                    title="Salvar pasta no Google Drive"
                  >
                    Drive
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
  updateSummary(materials);
  emptyState.classList.toggle("hidden", materials.length > 0);

  materialList.innerHTML = materials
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

function setFormBusy(form, isBusy) {
  form?.querySelectorAll("button, input, select, textarea").forEach((field) => {
    field.disabled = isBusy;
  });
}

function buildMaterialQuery() {
  const params = new URLSearchParams();
  const searchValue = searchInput.value.trim();
  const typeValue = typeFilter.value;

  if (searchValue) {
    params.set("search", searchValue);
  }

  if (typeValue) {
    params.set("type", typeValue);
  }

  if (activeSubjectId) {
    params.set("subjectId", activeSubjectId);
  }

  const query = params.toString();
  return query ? `/api/materials?${query}` : "/api/materials";
}

function renderDriveFiles(files) {
  if (!driveFilesList) {
    return;
  }

  if (!files.length) {
    driveFilesList.innerHTML = '<p class="empty-state">Nenhum arquivo encontrado.</p>';
    return;
  }

  driveFilesList.innerHTML = files
    .map(
      (file) => `
        <article class="drive-file-card">
          <div>
            <strong>${formatDisplayText(file.name)}</strong>
            <span>${formatDisplayText(file.mimeType)}</span>
          </div>
          <button
            class="secondary-button"
            type="button"
            data-action="import-drive-file"
            data-file-id="${StudyHub.escapeHtml(file.id)}"
          >
            Importar
          </button>
        </article>
      `
    )
    .join("");
}

async function loadGoogleDriveStatus() {
  if (!driveStatus || !driveConnectButton || !driveTools) {
    return;
  }

  try {
    const status = await StudyHub.apiFetch("/api/google/status");
    const isReady = status.connected && status.hasRequiredScope;
    driveStatus.textContent = status.needsReconnect
      ? "Reconecte o Google Drive para permitir upload de arquivos."
      : status.connected
        ? "Google Drive conectado."
        : "Google Drive ainda nao conectado.";
    driveConnectButton.textContent = status.connected ? "Reconectar" : "Conectar";
    driveTools.classList.toggle("hidden", !isReady);
    driveFilesList.innerHTML = "";
  } catch (error) {
    driveStatus.textContent = "Nao foi possivel verificar o Google Drive.";
    StudyHub.setMessage(driveMessage, error.message, "error");
  }
}

async function loadDriveFiles() {
  if (!driveFilesList) {
    return;
  }

  const params = new URLSearchParams();
  const search = driveSearchInput?.value.trim();

  if (search) {
    params.set("search", search);
  }

  const query = params.toString();
  driveFilesList.innerHTML = '<p class="empty-state">Carregando arquivos...</p>';

  try {
    const files = await StudyHub.apiFetch(`/api/google/files${query ? `?${query}` : ""}`);
    renderDriveFiles(files);
    StudyHub.setMessage(driveMessage, "");
  } catch (error) {
    driveFilesList.innerHTML = "";
    StudyHub.setMessage(driveMessage, error.message, "error");
  }
}

async function saveSubjectFolderToDrive(subjectId) {
  const subject = subjects.find((item) => String(item.id) === String(subjectId));

  if (!subject) {
    StudyHub.setMessage(driveMessage, "Selecione uma disciplina valida.", "error");
    return;
  }

  StudyHub.setMessage(
    driveMessage,
    `Salvando pasta SH - ${StudyHub.normalizeDisplayText(subject.name)}...`
  );

  const result = await StudyHub.apiFetch(`/api/google/subjects/${subject.id}/export`, {
    method: "POST"
  });

  StudyHub.setMessage(
    driveMessage,
    `Pasta "${result.folder.name}" salva no Google Drive.`,
    "success"
  );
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
  const currentRequestId = ++materialRequestId;
  materialList.innerHTML = '<p class="empty-state">Carregando materiais...</p>';
  emptyState.classList.add("hidden");

  try {
    const loadedMaterials = await StudyHub.apiFetch(buildMaterialQuery());

    if (currentRequestId !== materialRequestId) {
      return;
    }

    materials = loadedMaterials;
    renderMaterials();
  } catch (error) {
    if (currentRequestId !== materialRequestId) {
      return;
    }

    materials = [];
    renderMaterials();
    StudyHub.setMessage(materialMessage, error.message, "error");
  }
}

async function bootstrapDashboard() {
  try {
    await Promise.all([loadUser(), loadSubjects(), loadMaterials()]);
    await loadGoogleDriveStatus();
  } catch (error) {
    StudyHub.clearToken();
    window.location.href = "/login";
  }
}

searchInput?.addEventListener("input", () => {
  window.clearTimeout(searchInput.searchTimer);
  searchInput.searchTimer = window.setTimeout(loadMaterials, 250);
});
typeFilter?.addEventListener("change", loadMaterials);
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
    loadMaterials();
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

    target.disabled = true;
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
        target.disabled = false;
        StudyHub.setMessage(subjectMessage, error.message, "error");
      });
  }

  if (action === "save-subject-drive") {
    target.disabled = true;
    saveSubjectFolderToDrive(subjectId)
      .catch((error) => {
        StudyHub.setMessage(driveMessage, error.message, "error");
      })
      .finally(() => {
        target.disabled = false;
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
  setFormBusy(materialForm, true);

  try {
    const endpoint = isEditing ? `/api/materials/${editingMaterialId}` : "/api/materials";
    const method = isEditing ? "PATCH" : "POST";

    await StudyHub.apiFetch(endpoint, {
      method,
      body: JSON.stringify(payload)
    });

    resetMaterialForm();
    await loadMaterials();
    StudyHub.setMessage(
      materialMessage,
      isEditing ? "Material editado com sucesso." : "Material adicionado com sucesso.",
      "success"
    );
  } catch (error) {
    StudyHub.setMessage(materialMessage, error.message, "error");
  } finally {
    setFormBusy(materialForm, false);
    syncMaterialFormSubjectSelection();
  }
});

subjectForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(subjectForm);
  const name = String(formData.get("name") || "").trim();

  StudyHub.setMessage(subjectMessage, "Adicionando disciplina...");
  setFormBusy(subjectForm, true);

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
  } finally {
    setFormBusy(subjectForm, false);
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

    buttonTarget.disabled = true;

    if (action === "toggle") {
      const updatedMaterial = await StudyHub.apiFetch(`/api/materials/${materialId}/complete`, {
        method: "PATCH",
        body: JSON.stringify({ isCompleted: !material.isCompleted })
      });

      materials = materials.map((item) => (item.id === materialId ? updatedMaterial : item));
    }

    if (action === "delete") {
      const shouldDelete = window.confirm(
        `Remover o material "${StudyHub.normalizeDisplayText(material.title)}"?`
      );

      if (!shouldDelete) {
        buttonTarget.disabled = false;
        return;
      }

      await StudyHub.apiFetch(`/api/materials/${materialId}`, {
        method: "DELETE"
      });
      materials = materials.filter((item) => item.id !== materialId);

      if (editingMaterialId === materialId) {
        resetMaterialForm();
      }

      StudyHub.setMessage(materialMessage, "Material removido com sucesso.", "success");
    }

    await loadMaterials();
  } catch (error) {
    buttonTarget.disabled = false;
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

driveConnectButton?.addEventListener("click", async () => {
  try {
    driveConnectButton.disabled = true;
    const response = await StudyHub.apiFetch("/api/google/connect");
    window.location.href = response.url;
  } catch (error) {
    driveConnectButton.disabled = false;
    StudyHub.setMessage(driveMessage, error.message, "error");
  }
});

driveDisconnectButton?.addEventListener("click", async () => {
  const shouldDisconnect = window.confirm("Desconectar sua conta do Google Drive?");

  if (!shouldDisconnect) {
    return;
  }

  try {
    driveDisconnectButton.disabled = true;
    await StudyHub.apiFetch("/api/google/disconnect", { method: "DELETE" });
    renderDriveFiles([]);
    await loadGoogleDriveStatus();
    StudyHub.setMessage(driveMessage, "Google Drive desconectado.", "success");
  } catch (error) {
    StudyHub.setMessage(driveMessage, error.message, "error");
  } finally {
    driveDisconnectButton.disabled = false;
  }
});

driveSearchButton?.addEventListener("click", loadDriveFiles);
driveSearchInput?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    loadDriveFiles();
  }
});

driveSaveSubjectButton?.addEventListener("click", async () => {
  const subjectId = Number(materialSubjectSelect?.value);

  if (!subjectId) {
    StudyHub.setMessage(driveMessage, "Selecione uma disciplina antes de salvar a pasta.", "error");
    return;
  }

  try {
    driveSaveSubjectButton.disabled = true;
    await saveSubjectFolderToDrive(subjectId);
  } catch (error) {
    StudyHub.setMessage(driveMessage, error.message, "error");
  } finally {
    driveSaveSubjectButton.disabled = false;
  }
});

driveUploadForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const subjectId = Number(materialSubjectSelect?.value);
  const file = driveFileInput?.files?.[0];

  if (!subjectId || !file) {
    StudyHub.setMessage(driveMessage, "Selecione uma disciplina e um arquivo.", "error");
    return;
  }

  const formData = new FormData();
  formData.append("subjectId", String(subjectId));
  formData.append("file", file);

  try {
    setFormBusy(driveUploadForm, true);
    StudyHub.setMessage(driveMessage, "Enviando arquivo para o Google Drive...");
    const response = await StudyHub.apiFetch("/api/google/upload", {
      method: "POST",
      body: formData
    });
    driveUploadForm.reset();
    await loadMaterials();
    StudyHub.setMessage(
      driveMessage,
      `Arquivo salvo em "${response.folder.name}" e adicionado aos materiais.`,
      "success"
    );
  } catch (error) {
    StudyHub.setMessage(driveMessage, error.message, "error");
  } finally {
    setFormBusy(driveUploadForm, false);
  }
});

driveFilesList?.addEventListener("click", async (event) => {
  const target = event.target;

  if (!(target instanceof HTMLElement) || target.dataset.action !== "import-drive-file") {
    return;
  }

  const fileId = target.dataset.fileId;
  const subjectId = Number(materialSubjectSelect?.value);

  if (!fileId || !subjectId) {
    StudyHub.setMessage(driveMessage, "Selecione uma disciplina antes de importar.", "error");
    return;
  }

  try {
    target.disabled = true;
    await StudyHub.apiFetch("/api/materials/from-google-drive", {
      method: "POST",
      body: JSON.stringify({ fileId, subjectId })
    });
    await loadMaterials();
    StudyHub.setMessage(driveMessage, "Arquivo importado como material.", "success");
  } catch (error) {
    StudyHub.setMessage(driveMessage, error.message, "error");
  } finally {
    target.disabled = false;
  }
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
