// Tema ve dil tercihi sayfa çizilmeden önce uygulanır (yanıp sönmeyi önler).
(() => {
  try {
    const prefs = JSON.parse(localStorage.getItem("vardiya-prefs") || "{}");
    const page = document.documentElement;
    if (prefs.theme === "dark") page.dataset.theme = "dark";
    if (["tr", "en", "de", "fr", "es"].includes(prefs.lang)) page.lang = prefs.lang;
  } catch {
    // Bozuk kayıt varsa varsayılan görünüm kullanılır.
  }
})();
