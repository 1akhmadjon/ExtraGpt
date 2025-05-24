document.addEventListener("DOMContentLoaded", function () {
  const sidebar = document.getElementById("sidebar");
  const toggleBtn = document.getElementById("toggleSidebar");
  const icon = toggleBtn.querySelector("i");

  // Toggle sidebar manually
  toggleBtn.addEventListener("click", () => {
    sidebar.classList.toggle("minimized");

    // Toggle icon
    if (sidebar.classList.contains("minimized")) {
      icon.classList.remove("fa-angle-double-left");
      icon.classList.add("fa-angle-double-right");
    } else {
      icon.classList.remove("fa-angle-double-right");
      icon.classList.add("fa-angle-double-left");
    }
  });

  // Auto-minimize on specific page
  if (window.location.pathname === "/playground/conversations/") {
    sidebar.classList.add("minimized");
    icon.classList.remove("fa-angle-double-left");
    icon.classList.add("fa-angle-double-right");
  }
});
