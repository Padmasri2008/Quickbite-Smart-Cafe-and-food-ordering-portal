import { requireAuth, watchAuthChanges } from "./auth.js";
import { loadMenu } from "./api.js";

const detailsContainer = document.getElementById("food-details");

async function showFoodDetails() {
    const params = new URLSearchParams(window.location.search);
    const foodId = params.get("id");

    try {
        const menuItems = await loadMenu();

        const selectedItem = menuItems.find(
            item => String(item.id) === foodId
        );

        if (!selectedItem) {
            detailsContainer.innerHTML = "<h2>Item not found</h2>";
            return;
        }

        detailsContainer.innerHTML = `
            <div class="menu-card">
                <img src="${selectedItem.image}"
                     alt="${selectedItem.name}">

                <h2>${selectedItem.name}</h2>
                <p>${selectedItem.description || "Enjoy this delicious item!"}</p>
                <p>Category: ${selectedItem.category}</p>
                <h3>Price: ₹${selectedItem.price}</h3>

                <a href="index.html#order" class="main-btn">
                    Back to Order
                </a>
            </div>
        `;

    } catch (error) {
        console.error("Details page error:", error);

        detailsContainer.innerHTML =
            "<h2>Unable to load food details. Check the browser console.</h2>";
    }
}

async function initializeDetailsPage() {
    const session = await requireAuth();

    if (!session) return;

    watchAuthChanges();

    showFoodDetails();
}

initializeDetailsPage();
