document.addEventListener("DOMContentLoaded", () => {
  console.log("✅ bot-creation.js yuklandi");

  // Faqat /addbot sahifasida ishlaydi
  if (!window.location.pathname.includes("/addbot")) return;

  const form = document.getElementById("bot-form");
  const responseMessage = document.getElementById("response-message");
  const submitBtn = document.getElementById("submit-btn");

  // 🔹 URL paramsdan Instagram ma’lumotlarini olish
  function getQueryParams() {
    const params = new URLSearchParams(window.location.search);
    return {
      insta_token: params.get("insta_access_token") || "",
      insta_id: params.get("insta_id") || "",
      insta_username: params.get("username") || "",
      insta_account_type: params.get("account_type") || "",
    };
  }

  // 🔹 Foydalanuvchi Instagram bilan qaytganda tokenlarni formga joylash
  const instaParams = getQueryParams();
  if (instaParams.insta_token) {
    document.getElementById("instagram_token").value = instaParams.insta_token;
    document.getElementById("instagram_user_id").value = instaParams.insta_id;

    const instaStatus = document.getElementById("insta-status");
    const instaBtn = document.getElementById("connect-instagram");

    if (instaStatus && instaBtn) {
      instaStatus.textContent = `Connected as @${instaParams.insta_username}`;
      instaBtn.textContent = "✓ Connected";
    }
  }

  // 🔹 Instagram connect tugmasi
  const instaBtn = document.getElementById("connect-instagram");
  if (instaBtn) {
    instaBtn.addEventListener("click", (e) => {
      e.preventDefault();
      console.log("🔗 Instagram connect bosildi");
      // Shu oynaning o‘zida ochiladi
      window.location.href = "/login/instagram";
    });
  }

  // 🔹 Formni yuborish
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const botName = document.getElementById("bot_name").value.trim();
    const botToken = document.getElementById("bot_token").value.trim();
    const instructions = document.getElementById("instructions").value.trim();
    const instaData = getQueryParams();

    if (!botName || !instructions || (!botToken && !instaData.insta_token)) {
      showMessage("All required fields must be filled.", "red");
      return;
    }

    const jwtToken = localStorage.getItem("token");
    if (!jwtToken) {
      showMessage("User not authenticated. Token missing.", "red");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Adding...";

    try {
      const response = await fetch("/api/add-bot/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({
          bot_name: botName,
          bot_token: botToken,
          instructions: instructions,
          insta_token: instaData.insta_token,
          insta_id: instaData.insta_id,
          insta_username: instaData.insta_username,
          insta_account_type: instaData.insta_account_type,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        showMessage(data.detail || data.error || "Something went wrong.", "red");
      } else {
        showMessage("✅ Bot added successfully!", "green");
        console.log("🧩 Server javobi:", data);
        setTimeout(() => (window.location.href = "/mybots/"), 1200);
      }
    } catch (error) {
      console.error("❌ Error:", error);
      showMessage("Network error. Please try again.", "red");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Add Bot";
    }
  });

  // 🔹 Xabar ko‘rsatish
  function showMessage(message, color) {
    responseMessage.textContent = message;
    responseMessage.style.color = color;
    responseMessage.style.display = "block";
    setTimeout(() => {
      responseMessage.style.display = "none";
    }, 5000);
  }
});

// 🔹 Sahifa ichidagi tablar orasida harakat
function navigate(sectionId) {
  document.querySelectorAll(".component").forEach((component) => {
    component.classList.remove("active");
  });

  const target = document.getElementById(sectionId);
  if (target) target.classList.add("active");
}
