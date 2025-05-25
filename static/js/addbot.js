function navigate(sectionId) {
  document.querySelectorAll('.component').forEach(component => {
    component.classList.remove('active');
  });

  const targetSection = document.getElementById(sectionId);
  if (targetSection) {
    targetSection.classList.add('active');
  }
}
