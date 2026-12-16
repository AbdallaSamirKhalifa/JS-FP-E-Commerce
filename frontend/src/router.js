import { getPathName, getQuery } from "./utils/navigation.helper.js";
import { showCatalog } from "./controllers/catalog.controller.js";
import { messageCardTemplate } from "./views/components/message-card.component.js";

const routes = {
  "/": showCatalog,
};

async function handleRoute() {
  const pathname = getPathName();
  const page = routes[pathname];

  if (!page) {
    document.querySelector("#app").innerHTML = messageCardTemplate({
      title: "Page not found",
      message: "The page you are looking for does not exist.",
      icon: "fa-triangle-exclamation",
      tone: "danger",
      action: { href: "#/", label: "Back to Shop" },
    });
    return;
  }

  await page({ params: {}, query: getQuery() });
}

export function startRouter() {
  window.addEventListener("hashchange", handleRoute);
  handleRoute();
}
