document.addEventListener("DOMContentLoaded", function () {
  const chatBtn = document.getElementById("chat-toggle");
  const chatBox = document.getElementById("ai-chatbox");
  const overlay = document.getElementById("ai-chatbox-overlay");
  const closeBtn = document.getElementById("close-chat");

  chatBtn.addEventListener("click", () => {
    chatBox.classList.add("show");
    overlay.style.display = "block";
    overlay.style.opacity = "1";
  });

  closeBtn.addEventListener("click", () => {
    chatBox.classList.remove("show");
    overlay.style.opacity = "0";
    setTimeout(() => {
      overlay.style.display = "none";
    }, 400); // match transition duration
  });

  overlay.addEventListener("click", () => {
    chatBox.classList.remove("show");
    overlay.style.opacity = "0";
    setTimeout(() => {
      overlay.style.display = "none";
    }, 400);
  });
});
