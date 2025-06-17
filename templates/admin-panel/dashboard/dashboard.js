// Token and auth headers (keep existing)
const token = localStorage.getItem("token") || '';
const authHeaders = {
  "Authorization": `Bearer ${token}`,
  "Content-Type": "application/json",
};

// Keep existing showSection function
function showSection(section) {
  // Hide all
  document.getElementById('dashboardSection').style.display = 'none';
  document.getElementById('usersSection').style.display = 'none';
  document.getElementById('botsSection').style.display = 'none';
  document.getElementById('jobsSection').style.display = 'none';

  // Remove active from buttons
  document.getElementById('dashboardBtn').classList.remove('active');
  document.getElementById('usersBtn').classList.remove('active');
  document.getElementById('botsBtn').classList.remove('active');
  document.getElementById('jobsBtn').classList.remove('active');

  // Show selected section and set active button
  if (section === 'dashboard') {
    document.getElementById('dashboardSection').style.display = 'block';
    document.getElementById('dashboardBtn').classList.add('active');
  } else if (section === 'users') {
    document.getElementById('usersSection').style.display = 'block';
    document.getElementById('usersBtn').classList.add('active');
    fetchUsers();
  } else if (section === 'bots') {
    document.getElementById('botsSection').style.display = 'block';
    document.getElementById('botsBtn').classList.add('active');
    fetchBots();
  } else if (section === 'jobs') {
    document.getElementById('jobsSection').style.display = 'block';
    document.getElementById('jobsBtn').classList.add('active');
    fetchJobs();
  }

  if(window.innerWidth <= 768) {
    toggleSidebar(false);
  }
}

// Keep existing fetchUsers and fetchBots functions
async function fetchUsers() {
  try {
    const res = await fetch('https://extragpt.pythonanywhere.com/admin/users/', { headers: authHeaders });
    if (!res.ok) throw new Error('Failed to fetch users');
    const users = await res.json();
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';
    users.forEach(u => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${u.id}</td><td>${u.name}</td><td>${u.email}</td><td>${new Date(u.created_at).toLocaleString()}</td>`;
      tbody.appendChild(tr);
    });
  } catch(e) {
    alert(e.message);
  }
}

async function fetchBots() {
  try {
    const res = await fetch('https://extragpt.pythonanywhere.com/admin/bots/', { headers: authHeaders });
    if (!res.ok) throw new Error('Failed to fetch bots');
    const bots = await res.json();
    const tbody = document.getElementById('botsTableBody');
    tbody.innerHTML = '';
    bots.forEach(bot => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${bot.id}</td><td>${bot.name}</td><td>${bot.user_id}</td><td>${new Date(bot.created_at).toLocaleString()}</td>`;
      tbody.appendChild(tr);
    });
  } catch(e) {
    alert(e.message);
  }
}

// Enhanced Jobs Management
async function fetchJobs() {
  try {
    const res = await fetch('https://extragpt.pythonanywhere.com/admin/jobs/', { headers: authHeaders });
    if (!res.ok) throw new Error('Failed to fetch jobs');
    const jobs = await res.json();
    const tbody = document.getElementById('jobsTableBody');
    tbody.innerHTML = '';
    jobs.forEach(job => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${job.id}</td>
        <td>${escapeHtml(job.title)}</td>
        <td>${escapeHtml(job.description)}</td>
        <td>
          <button onclick="editJob(${job.id}, '${escapeHtml(job.title)}', '${escapeHtml(job.description)}')" class="edit-btn">Edit</button>
          <button onclick="deleteJob(${job.id})" class="delete-btn">Delete</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  } catch(e) {
    alert('Error fetching jobs: ' + e.message);
  }
}

// Create new job
async function createJob() {
  const title = document.getElementById('jobTitle').value.trim();
  const description = document.getElementById('jobDescription').value.trim();

  if (!title || !description) {
    alert('Title and description cannot be empty');
    return;
  }

  try {
    const res = await fetch('https://extragpt.pythonanywhere.com/admin/jobs/create/', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ 
        title: title, 
        description: description 
      }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Failed to create job');
    }

    alert('Job created successfully!');
    clearJobForm();
    fetchJobs(); // Refresh the jobs list
  } catch (error) {
    alert('Error creating job: ' + error.message);
  }
}

// Edit existing job
function editJob(id, title, description) {
  // Unescape HTML entities for editing
  title = unescapeHtml(title);
  description = unescapeHtml(description);
  
  document.getElementById('jobId').value = id;
  document.getElementById('jobTitle').value = title;
  document.getElementById('jobDescription').value = description;
  
  // Change form mode to edit
  document.getElementById('jobFormTitle').textContent = 'Edit Job';
  document.getElementById('jobFormSubmitBtn').textContent = 'Update Job';
  
  // Scroll to form
  document.getElementById('jobForm').scrollIntoView({ behavior: 'smooth' });
}

// Update job
async function updateJob() {
  const id = document.getElementById('jobId').value;
  const title = document.getElementById('jobTitle').value.trim();
  const description = document.getElementById('jobDescription').value.trim();

  if (!title || !description) {
    alert('Title and description cannot be empty');
    return;
  }

  try {
    const res = await fetch(`https://extragpt.pythonanywhere.com/admin/jobs/`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ 
        id: parseInt(id),
        title: title, 
        description: description 
      }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Failed to update job');
    }

    alert('Job updated successfully!');
    clearJobForm();
    fetchJobs(); // Refresh the jobs list
  } catch (error) {
    alert('Error updating job: ' + error.message);
  }
}

// Delete job
async function deleteJob(id) {
  if (!confirm('Are you sure you want to delete this job? This action cannot be undone.')) {
    return;
  }

  try {
    const res = await fetch(`https://extragpt.pythonanywhere.com/admin/jobs/`, {
      method: 'DELETE',
      headers: authHeaders,
      body: JSON.stringify({ id: parseInt(id) }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Failed to delete job');
    }

    alert('Job deleted successfully!');
    fetchJobs(); // Refresh the jobs list
  } catch (error) {
    alert('Error deleting job: ' + error.message);
  }
}

// Clear job form and reset to create mode
function clearJobForm() {
  document.getElementById('jobId').value = '';
  document.getElementById('jobTitle').value = '';
  document.getElementById('jobDescription').value = '';
  
  // Reset form mode to create
  document.getElementById('jobFormTitle').textContent = 'Create New Job';
  document.getElementById('jobFormSubmitBtn').textContent = 'Create Job';
}

// Cancel edit mode
function cancelEdit() {
  clearJobForm();
}

// Form submission handler
function handleJobFormSubmit(e) {
  e.preventDefault();
  const jobId = document.getElementById('jobId').value;
  
  if (jobId) {
    // Edit mode
    updateJob();
  } else {
    // Create mode
    createJob();
  }
}

// Utility functions
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#39;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;");
}

function unescapeHtml(text) {
  return text.replace(/&amp;/g, "&")
             .replace(/&quot;/g, '"')
             .replace(/&#39;/g, "'")
             .replace(/&lt;/g, "<")
             .replace(/&gt;/g, ">");
}

// Sidebar toggle for mobile (keep existing)
const sidebar = document.getElementById('sidebar');
const hamburgerBtn = document.getElementById('hamburgerBtn');

hamburgerBtn.addEventListener('click', () => {
  toggleSidebar(!sidebar.classList.contains('open'));
});

function toggleSidebar(show) {
  if(show) sidebar.classList.add('open');
  else sidebar.classList.remove('open');
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  // Set up job form submission
  const jobForm = document.getElementById('jobForm');
  if (jobForm) {
    jobForm.addEventListener('submit', handleJobFormSubmit);
  }
  
  // Initial load
  showSection('dashboard');
});

// Export functions for global access
window.showSection = showSection;
window.fetchUsers = fetchUsers;
window.fetchBots = fetchBots;
window.fetchJobs = fetchJobs;
window.createJob = createJob;
window.editJob = editJob;
window.updateJob = updateJob;
window.deleteJob = deleteJob;
window.clearJobForm = clearJobForm;
window.cancelEdit = cancelEdit;