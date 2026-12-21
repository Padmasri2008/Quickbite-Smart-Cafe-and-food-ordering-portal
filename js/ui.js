
import { formatPrice } from "./utils.js";

// Display menu cards
export function displayMenu(items, menuContainer) {
    menuContainer.replaceChildren();

    if (items.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No items available.";
        menuContainer.appendChild(message);
        return;
    }

    items.forEach(({ id, name, price }) => {
        const card = document.createElement("article");
        card.className = "menu-card";

        const heading = document.createElement("h3");
        heading.textContent = name;

        const priceText = document.createElement("p");
        priceText.textContent = `₹${price}`;

        const button = document.createElement("button");
        button.className = "choose-btn";
        button.dataset.id = id;
        button.textContent = "Add to Cart";

        const detailsLink = document.createElement("a");
        detailsLink.href = `details.html?id=${id}`;
        detailsLink.className = "main-btn";
        detailsLink.textContent = "View Details";

        card.append(heading, priceText, button, detailsLink);
        menuContainer.appendChild(card);
    });
}

// Add menu items to order dropdown
export function fillFoodOptions(menuItems, foodSelect) {
    foodSelect.innerHTML =
        '<option value="">Choose an item</option>';

    menuItems.forEach(item => {
        if (item.is_available === true && item.is_archived === false) {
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