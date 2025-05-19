 window.addEventListener("DOMContentLoaded", () => {
    const activeLink = document.querySelector(".topbar-link.active");
    const indicator = document.getElementById("topbarIndicator");

    if (activeLink && indicator) {
      const rect = activeLink.getBoundingClientRect();
      const menuRect = activeLink.closest(".topbar-menu").getBoundingClientRect();
      
      const offsetLeft = rect.left - menuRect.left;
      indicator.style.width = `${rect.width}px`;
      indicator.style.transform = `translateX(${offsetLeft}px)`;
    }
  });
