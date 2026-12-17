
import { formatPrice } from "./utils.js";

// Display menu cards
export function displayMenu(items, menuContainer) {

    menuContainer.innerHTML = "";

    const availableItems = items.filter(item =>
        item.available === true
    );

    if (availableItems.length === 0) {
        menuContainer.innerHTML = "<p>No items available.</p>";
        return;
    }

    availableItems.forEach(item => {

        const card = document.createElement("article");
        card.className = "menu-card";

        card.innerHTML = `
            <h3>${item.name}</h3>
            <p class="category">${item.category}</p>
            <p class="price">${formatPrice(item.price)}</p>
            <button class="choose-btn" data-id="${item.id}">
                Order Now
            </button>
        `;

        menuContainer.appendChild(card);
    });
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
