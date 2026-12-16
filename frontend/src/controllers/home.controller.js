export async function showHome() {
  const outlet = document.querySelector("#app");

  outlet.innerHTML = `
    <section class="py-8">
      <h1 class="text-3xl font-bold text-gray-900">Shop</h1>
      <p class="mt-2 text-sm text-gray-600">
        The product list arrives in phase 2.
      </p>
    </section>`;
}
