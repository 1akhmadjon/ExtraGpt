

document.addEventListener("DOMContentLoaded", function () {
  const sidebar = document.getElementById("sidebar");
  const minimizeBtn = document.getElementById("minimizeSidebar");
  const maximizeBtn = document.getElementById("maximizeSidebar");

  minimizeBtn.addEventListener("click", () => {
    sidebar.classList.add("minimized");
    minimizeBtn.style.display = "none";
    maximizeBtn.style.display = "inline-block";
  });

  maximizeBtn.addEventListener("click", () => {
    sidebar.classList.remove("minimized");
    maximizeBtn.style.display = "none";
    minimizeBtn.style.display = "inline-block";
  });
});
