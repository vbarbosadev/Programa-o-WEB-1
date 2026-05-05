const registerForm = document.querySelector("#register-form");
const registerMessage = document.querySelector("#form-message");

if (StudyHub.getToken()) {
  window.location.href = "/dashboard";
}

registerForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(registerForm);
  const payload = Object.fromEntries(formData.entries());

  if (payload.password !== payload.confirmPassword) {
    StudyHub.setMessage(registerMessage, "As senhas nao coincidem.", "error");
    return;
  }

  StudyHub.setMessage(registerMessage, "Criando sua conta...");

  try {
    await StudyHub.apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        password: payload.password
      })
    });

    StudyHub.setMessage(
      registerMessage,
      "Cadastro realizado. Voce sera redirecionado para o login.",
      "success"
    );

    registerForm.reset();
    setTimeout(() => {
      window.location.href = "/login";
    }, 1400);
  } catch (error) {
    StudyHub.setMessage(registerMessage, error.message, "error");
  }
});
