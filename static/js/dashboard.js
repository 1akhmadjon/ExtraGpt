document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");

  // DOM elementlar
  const botCountEl = document.getElementById("botCount");
  const card2p = document.querySelector(".dashboard-cards div:nth-child(2) p");
  const card3p = document.querySelector(".dashboard-cards div:nth-child(3) p");
  const card4p = document.querySelector(".dashboard-cards div:nth-child(4) p");
  const welcomeBox = document.querySelector(".welcome-box");

  // Agar token yo'q bo'lsa, login sahifasiga yo'naltirish
  if (!token) {
    console.warn("No token found in localStorage. Redirecting to login...");
    window.location.href = "/login/"; // Login page URL
    return;
  }

  // API URL’ni container div’dan olish
  const dashboardContainer = document.getElementById("dashboard");
  let apiUrl = "/api/dashboard/"; // default
  if (dashboardContainer && dashboardContainer.dataset.apiUrl) {
    apiUrl = dashboardContainer.dataset.apiUrl;
  }

  fetch(apiUrl, {
    headers: {
      "Authorization": `Bearer ${token}`
    }
  })
    .then(async (res) => {
      if (!res.ok) {
        const ct = res.headers.get("content-type") || "";
        const bodyText = await res.text().catch(() => "");
        console.error(`Server responded with status ${res.status}`, { contentType: ct, body: bodyText });
        throw new Error(`Server error ${res.status}` + (ct.includes("html") ? " (HTML returned, likely not authorized)" : ""));
      }

      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        return res.json();
      } else {
        const text = await res.text().catch(() => "");
        console.error("Expected JSON but got:", text);
        throw new Error("Invalid response type (expected JSON).");
      }
    })
    .then((data) => {
      if (!data || typeof data !== "object") throw new Error("Invalid dashboard data");

      if (botCountEl) botCountEl.textContent = data.your_bots ?? "0";
      if (card2p) card2p.textContent = data.conversations ?? "0";
      if (card3p) card3p.textContent = (typeof data.total_spending !== "undefined") ? `$${data.total_spending}` : "-";
      if (card4p) card4p.textContent = (typeof data.api_usage !== "undefined") ? `${data.api_usage} reqs` : "-";

      if (welcomeBox) {
        welcomeBox.style.display = (Number(data.your_bots) > 0) ? "none" : "block";
      }
    })
    .catch((err) => {
      console.error("Dashboard fetch error:", err);

      if (botCountEl) botCountEl.textContent = "Error loading data";
      if (card2p) card2p.textContent = "Error";
      if (card3p) card3p.textContent = "Error";
      if (card4p) card4p.textContent = "Error";
      if (welcomeBox) welcomeBox.style.display = "block";

      // Agar xatolik login sahifasi bo'lsa, redirect qilamiz
      if (err.message.includes("HTML returned")) {
        window.location.href = "/login/";
      }
    });
});
