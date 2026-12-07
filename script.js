
// Get HTML elements
const menuContainer = document.getElementById("menu-container");
const loading = document.getElementById("loading");
const menuError = document.getElementById("menu-error");

const filterButtons = document.querySelectorAll(".filter-btn");
const foodSelect = document.getElementById("food-item");
const quantityInput = document.getElementById("quantity");
const totalPrice = document.getElementById("total-price");

const orderForm = document.getElementById("order-form");
const ordersList = document.getElementById("orders-list");
const clearButton = document.getElementById("clear-orders");

let menuItems = [];

// Load menu data from JSON file

async function loadMenu() {

    loading.style.display = "block";
    menuError.textContent = "";

    try {

        const res = await fetch("./menu.json");

        console.log("Response status:", res.status);

        if (!res.ok) {
            throw new Error("Menu file not found!");
        }

        const data = await res.json();

        console.log("Menu loaded:", data);

        menuItems = data;

        displayMenu(menuItems);
        fillFoodOptions();

    } catch (error) {

        console.error("Menu loading error:", error);

        menuError.textContent =
            "Unable to load menu. Please check menu.json.";

    } finally {

        loading.style.display = "none";

    }
}

// Display menu cards
function displayMenu(items) {
    menuContainer.innerHTML = "";

    const availableItems = items.filter(item => item.available === true);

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
            <p class="price">₹${item.price}</p>
            <button class="choose-btn" data-id="${item.id}">
                Order Now
            </button>
        `;

        menuContainer.appendChild(card);
    });
}

// Category filtering
filterButtons.forEach(button => {

    button.addEventListener("click", () => {

        const category = button.dataset.category;

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        if (category === "All") {
            displayMenu(menuItems);
        } else {
            const filteredItems = menuItems.filter(item =>
                item.category === category
            );

            displayMenu(filteredItems);
        }
    });

});

// Add menu items to order dropdown
function fillFoodOptions() {

    foodSelect.innerHTML = '<option value="">Choose an item</option>';

    menuItems.forEach(item => {

        if (item.available === true) {
            const option = document.createElement("option");

            option.value = item.id;
            option.textContent = `${item.name} - ₹${item.price}`;

            foodSelect.appendChild(option);
        }

    });
}

// Select food from menu card
menuContainer.addEventListener("click", event => {

    if (event.target.classList.contains("choose-btn")) {

        const selectedId = event.target.dataset.id;

        foodSelect.value = selectedId;

        updateBill();

        document.getElementById("order").scrollIntoView({
            behavior: "smooth"
        });
    }

});

// Calculate total price
function calcTotal(price, qty) {
    return price * qty;
}

// Update bill estimator
function updateBill() {

    const selectedId = Number(foodSelect.value);
    const quantity = Number(quantityInput.value);

    const selectedItem = menuItems.find(item =>
        item.id === selectedId
    );

    if (!selectedItem || quantity < 1) {
        totalPrice.textContent = "₹0";
        return;
    }

    const total = calcTotal(selectedItem.price, quantity);

    totalPrice.textContent = `₹${total}`;
}

foodSelect.addEventListener("change", updateBill);
quantityInput.addEventListener("input", updateBill);

// Display validation errors
function showError(id, message) {
    document.getElementById(id).textContent = message;
}

// Place order
orderForm.addEventListener("submit", event => {

    event.preventDefault();

    const customerName = document
        .getElementById("customer-name")
        .value.trim();

    const selectedId = Number(foodSelect.value);
    const quantity = Number(quantityInput.value);

    // Clear old errors
    showError("name-error", "");
    showError("item-error", "");
    showError("quantity-error", "");

    document.getElementById("order-message").textContent = "";

    let isValid = true;

    // Validate customer name
    if (customerName.length < 3) {
        showError("name-error",
            "Name must contain at least 3 characters.");
        isValid = false;
    }

    // Validate selected item
    const selectedItem = menuItems.find(item =>
        item.id === selectedId && item.available === true
    );

    if (!selectedItem) {
        showError("item-error", "Please select a valid item.");
        isValid = false;
    }

    // Validate quantity
    if (!Number.isInteger(quantity) || quantity < 1) {
        showError("quantity-error",
            "Quantity must be at least 1.");
        isValid = false;
    }

    if (!isValid) {
        return;
    }

    // Calculate order total
    const total = calcTotal(selectedItem.price, quantity);

    const newOrder = {
        name: customerName,
        item: selectedItem.name,
        quantity: quantity,
        total: total,
        date: new Date().toLocaleString()
    };

    // Save order in LocalStorage
    const savedOrders = JSON.parse(
        localStorage.getItem("quickbiteOrders") || "[]"
    );

    savedOrders.unshift(newOrder);

    localStorage.setItem(
        "quickbiteOrders",
        JSON.stringify(savedOrders)
    );

    document.getElementById("order-message").textContent =
        "Your order has been placed successfully!";

    document.getElementById("order-message").style.color = "green";

    // Reset form
    orderForm.reset();
    totalPrice.textContent = "₹0";

    // Update recent orders
    displayOrders();
});

// Display saved orders
function displayOrders() {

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
            `${order.item} × ${order.quantity} | Total: ₹${order.total}`;

        const date = document.createElement("small");
        date.textContent = order.date;

        orderCard.append(heading, details, date);

        ordersList.appendChild(orderCard);
    });
}

// Clear saved orders
clearButton.addEventListener("click", () => {

    localStorage.removeItem("quickbiteOrders");

    displayOrders();
});

// Load saved orders when page opens
displayOrders();

// Start loading the menu
loadMenu();
