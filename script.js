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

document.querySelectorAll(".site-nav").forEach((nav) => {
  if (nav.querySelector(".site-nav-agents")) {
    return;
  }

  const agentsMenu = document.createElement("details");
  agentsMenu.className = "site-nav-menu site-nav-agents";
  agentsMenu.innerHTML = `
    <summary>Agents <span aria-hidden="true">⌄</span></summary>
    <div class="site-nav-dropdown" aria-label="Agents">
      <a href="/agent/portfolio-guide.html">Ask Elkins</a>
      <a href="/agent/learning-review-copy.html">Learning Guide</a>
      <a href="/agent/training-coach.html">AI Training Coach</a>
      <a href="/agent/site-navigator.html">Site Navigator</a>
    </div>
  `;
  nav.append(agentsMenu);
});

const siteMenus = document.querySelectorAll(".site-nav-menu");

const currentPath = window.location.pathname.replace(/\/index\.html$/, "/");

document.querySelectorAll(".site-nav a").forEach((link) => {
  const href = link.getAttribute("href");

  if (!href || href.startsWith("#") || href.startsWith("http")) {
    return;
  }

  const linkPath = new URL(href, window.location.href).pathname.replace(
    /\/index\.html$/,
    "/",
  );

  if (linkPath === currentPath) {
    link.setAttribute("aria-current", "page");
    link.closest(".site-nav-menu")?.classList.add("is-current");
  }
});

const closeSiteMenus = (except = null) => {
  siteMenus.forEach((menu) => {
    if (menu !== except) {
      menu.open = false;
    }
  });
};

siteMenus.forEach((menu) => {
  menu.addEventListener("toggle", () => {
    if (menu.open) {
      closeSiteMenus(menu);
    }
  });
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".site-nav")) {
    closeSiteMenus();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeSiteMenus();
  }
});

