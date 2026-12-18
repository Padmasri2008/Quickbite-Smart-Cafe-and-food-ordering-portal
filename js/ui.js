
import { formatPrice } from "./utils.js";

// Display menu cards
export function displayMenu(items, menuContainer) {
    menuContainer.innerHTML = "";

    const availableItems = items.filter(
        ({ available }) => available === true
    );

    if (availableItems.length === 0) {
        menuContainer.innerHTML = "<p>No items available.</p>";
        return;
    }

    const cards = availableItems.map(
        ({ id, name, category, price }) => `
            <article class="menu-card">
                <h3>${name}</h3>
                <p class="category">${category}</p>
                <p class="price">${formatPrice(price)}</p>

                <button class="choose-btn" data-id="${id}">
                    Order Now
                </button>

                <a href="details.html?id=${id}" class="main-btn">
                    View Details
                </a>
            </article>
        `
    );

    menuContainer.innerHTML = cards.join("");
}

// Add menu items to order dropdown
export function fillFoodOptions(menuItems, foodSelect) {
    foodSelect.innerHTML =
        '<option value="">Choose an item</option>';

    menuItems.forEach(item => {
        if (item.available === true) {
            const option = document.createElement("option");

            option.value = item.id;
            option.textContent =
                `${item.name} - ${formatPrice(item.price)}`;

            foodSelect.appendChild(option);
        }
    });
}

// Display saved orders
export function displayOrders(ordersList) {
    const savedOrders = JSON.parse(
        localStorage.getItem("quickbiteOrders") || "[]"
    );

    ordersList.innerHTML = "";

    if (savedOrders.length === 0) {
        ordersList.innerHTML = "<p>No orders placed yet.</p>";
        return;
    }

    savedOrders.forEach(order => {
        const orderCard = document.createElement("article");
        orderCard.className = "order-card";

        const heading = document.createElement("h3");
        heading.textContent = order.name;

        const details = document.createElement("p");
        details.textContent =
            `${order.item} × ${order.quantity} | Total: ${formatPrice(order.total)}`;

        const date = document.createElement("small");
        date.textContent = order.date;

        orderCard.append(heading, details, date);
        ordersList.appendChild(orderCard);
    });
}
