/* The form sends in the background, so the visitor stays on the page. */
document.querySelectorAll<HTMLFormElement>("form[data-send-form]").forEach((form) => {
  const status = form.querySelector<HTMLElement>("[data-form-status]");
  const button = form.querySelector<HTMLButtonElement>("[type=submit]");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button?.disabled) return;
    if (button) button.disabled = true;
    if (status) status.textContent = "Sending…";
    let sent = false;
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      sent = response.ok;
    } catch {}
    if (sent) form.reset();
    if (status) status.textContent = (sent ? form.dataset.success : form.dataset.error) ?? "";
    if (button) button.disabled = false;
  });
});
