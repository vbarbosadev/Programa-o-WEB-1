const loginForm = document.querySelector("#login-form");
const messageElement = document.querySelector("#form-message");

if (StudyHub.getToken()) {
  window.location.href = "/dashboard";
}

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  StudyHub.setMessage(messageElement, "Validando acesso...");

  const formData = new FormData(loginForm);
  const payload = Object.fromEntries(formData.entries());

  try {
    const response = await StudyHub.apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload)
    });

    StudyHub.saveToken(response.token);
    StudyHub.setMessage(messageElement, "Login realizado com sucesso.", "success");
    window.location.href = "/dashboard";
  } catch (error) {
    StudyHub.setMessage(messageElement, error.message, "error");
  }
});
