document.addEventListener("DOMContentLoaded", () => {
    console.log("✅ bot-creation.js yuklandi");

    // === INSTAGRAM CONNECT BUTTON ===
    const instaBtn = document.getElementById("connect-instagram");
    if (instaBtn) {
        instaBtn.addEventListener("click", (e) => {
            e.preventDefault();
            console.log("🔗 Instagram connect bosildi");
            // Shu oynaning o‘zida ochiladi
            window.location.href = "/login/instagram";
        });
    }

    // === FORM HANDLE ===
    const botForm = document.getElementById("bot-form");
    if (botForm) {
        botForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            console.log("🚀 Bot form yuborilmoqda...");

            const formData = new FormData(botForm);
            const data = {
                bot_name: formData.get("bot_name"),
                instructions: formData.get("instructions"),
                telegram_token: formData.get("bot_token"),
                instagram_token: formData.get("instagram_token"),
                instagram_user_id: formData.get("instagram_user_id"),
            };

            // 🔒 Validatsiya
            if (!data.bot_name || !data.instructions) {
                showError("Please fill in all required fields.");
                return;
            }

            if (!data.telegram_token && !data.instagram_token) {
                showError("At least one integration (Telegram or Instagram) is required.");
                return;
            }

            const submitBtn = document.getElementById("submit-btn");
            submitBtn.disabled = true;
            submitBtn.textContent = "Adding...";

            try {
                const response = await fetch("/api/add-bot/", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-CSRFToken": getCSRFToken(),
                    },
                    body: JSON.stringify(data),
                });

                if (response.ok) {
                    showSuccess("✅ Bot created successfully!");
                    const result = await response.json();
                    console.log("🧩 Server javobi:", result);

                    setTimeout(() => {
                        window.location.href = "/mybots/";
                    }, 1200);
                } else {
                    const err = await response.json();
                    showError(err.detail || err.message || "Failed to create bot");
                }
            } catch (err) {
                console.error("❌ Xato:", err);
                showError("Network error occurred.");
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = "Add Bot";
            }
        });
    }
});

// === CSRF TOKEN olish (Django uchun majburiy) ===
function getCSRFToken() {
    const name = "csrftoken";
    const cookies = document.cookie.split(";");
    for (let cookie of cookies) {
        const c = cookie.trim();
        if (c.startsWith(name + "=")) {
            return c.substring(name.length + 1);
        }
    }
    return "";
}

// === ERROR / SUCCESS xabarlari ===
function showError(msg) {
    const el = document.getElementById("response-message");
    el.textContent = msg;
    el.style.color = "#ff4444";
    el.style.display = "block";
    setTimeout(() => (el.style.display = "none"), 5000);
}

function showSuccess(msg) {
    const el = document.getElementById("response-message");
    el.textContent = msg;
    el.style.color = "#2ecc71";
    el.style.display = "block";
}
