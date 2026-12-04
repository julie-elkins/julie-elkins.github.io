const year = document.querySelector("#year");

if (year) {
  year.textContent = new Date().getFullYear();
}

const filterButtons = document.querySelectorAll("[data-resource-filter]");
const resourceCards = document.querySelectorAll("[data-resource-category]");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedCategory = button.dataset.resourceFilter;

    filterButtons.forEach((item) => {
      const isActive = item === button;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });

    resourceCards.forEach((card) => {
      const isVisible =
        selectedCategory === "all" ||
        card.dataset.resourceCategory === selectedCategory;
      card.classList.toggle("is-hidden", !isVisible);
    });
  });
});

