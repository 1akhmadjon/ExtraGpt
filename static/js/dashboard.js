document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  fetch("http://127.0.0.1:8000/api/dashboard/", {
    headers: {
      "Authorization": "Bearer " + token
    }
  })
    .then(res => {
      if (!res.ok) throw new Error("Failed to fetch dashboard data");
      return res.json();
    })
    .then(data => {
      document.getElementById("botCount").textContent = data.your_bots;
      document.querySelector(".dashboard-cards div:nth-child(2) p").textContent = data.conversations;
      document.querySelector(".dashboard-cards div:nth-child(3) p").textContent = `$${data.total_spending}`;
      document.querySelector(".dashboard-cards div:nth-child(4) p").textContent = data.api_usage + " reqs";

      // Fix: define welcomeBox before usage
      const welcomeBox = document.querySelector(".welcome-box");

      if (data.your_bots > 0) {
        welcomeBox.style.display = "none";
      } else {
        welcomeBox.style.display = "block";
      }
    })
    .catch(err => {
      console.error(err);
      document.getElementById("botCount").textContent = "Error loading data";
    });
});
