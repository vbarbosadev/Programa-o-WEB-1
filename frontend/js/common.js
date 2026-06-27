const StudyHub = (() => {
  const TOKEN_KEY = "studyhub_token";

  async function apiFetch(path, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY);
    const isFormData = options.body instanceof FormData;
    const headers = {
      ...(options.headers || {})
    };

    if (!isFormData) {
      headers["Content-Type"] = "application/json";
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(path, {
      ...options,
      headers
    });

    if (response.status === 204) {
      return null;
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Erro inesperado.");
    }

    return data;
  }

  function saveToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
  }

  function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setMessage(element, message, type = "") {
    if (!element) {
      return;
    }

    element.textContent = message;
    element.className = "form-message";

    if (type) {
      element.classList.add(type);
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeDisplayText(value) {
    const text = String(value ?? "");

    if (!/[ÃÂ]/.test(text)) {
      return text;
    }

    try {
      const bytes = Uint8Array.from(text, (char) => char.charCodeAt(0) & 0xff);
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (error) {
      return text;
    }
  }

  return {
    apiFetch,
    saveToken,
    clearToken,
    getToken,
    setMessage,
    escapeHtml,
    normalizeDisplayText
  };
})();
