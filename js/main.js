
import { loadMenu } from "./api.js";

import { calcTotal, formatPrice } from "./utils.js";

import {
    displayMenu,
    fillFoodOptions,
    displayOrders
} from "./ui.js";


// Get HTML elements
const menuContainer = document.getElementById("menu-container");
const loading = document.getElementById("loading");
const menuError = document.getElementById("menu-error");

const filterButtons = document.querySelectorAll(".filter-btn");
const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-select");
const foodSelect = document.getElementById("food-item");
const quantityInput = document.getElementById("quantity");
const totalPrice = document.getElementById("total-price");

const orderForm = document.getElementById("order-form");
const ordersList = document.getElementById("orders-list");
const clearButton = document.getElementById("clear-orders");

let menuItems = [];
let activeCategory = "All";
let searchText = "";
let sortOrder = "";
let searchTimer;

// Load menu data
async function startMenu() {
    loading.style.display = "block";
    menuError.textContent = "";

    try {
        menuItems = await loadMenu();

        updateMenu();

        fillFoodOptions(menuItems, foodSelect);

    } catch (error) {
        console.error("Menu loading error:", error);
        menuError.textContent =
            "Unable to load menu. Please check menu.json.";
    } finally {
        loading.style.display = "none";
    }
}
function updateMenu() {
    let filteredItems = menuItems.filter(item => {
        const matchesCategory =
            activeCategory === "All" ||
            item.category === activeCategory;

        const matchesSearch =
            item.name.toLowerCase().includes(searchText.toLowerCase());

        return matchesCategory && matchesSearch;
    });

    if (sortOrder === "low-high") {
        filteredItems = [...filteredItems].sort(
            (a, b) => a.price - b.price
        );
    }

    if (sortOrder === "high-low") {
        filteredItems = [...filteredItems].sort(
            (a, b) => b.price - a.price
        );
    }

    displayMenu(filteredItems, menuContainer);
}


// Category filtering
filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        activeCategory = button.dataset.category;

        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        updateMenu();
    });
});
// Live search with 300ms debounce
searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        searchText = searchInput.value.trim();
        updateMenu();
    }, 300);
});

// Price sorting
sortSelect.addEventListener("change", () => {
    sortOrder = sortSelect.value;
    updateMenu();
});

// Select food from menu card
menuContainer.addEventListener("click", event => {

    const button = event.target.closest(".choose-btn");

    if (!button) return;

    const selectedId = button.dataset.id;

    foodSelect.value = selectedId;

    updateBill();

    document.getElementById("order").scrollIntoView({
        behavior: "smooth"
    });

});


// Update bill estimator
function updateBill() {

    const selectedId = Number(foodSelect.value);
    const quantity = Number(quantityInput.value);

    const selectedItem = menuItems.find(item =>
        item.id === selectedId
    );

    if (!selectedItem || quantity < 1) {

        totalPrice.textContent = formatPrice(0);
        return;

    }

    const total = calcTotal(selectedItem.price, quantity);

    totalPrice.textContent = formatPrice(total);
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

        showError(
            "name-error",
            "Name must contain at least 3 characters."
        );

        isValid = false;
    }


    // Validate selected item
    const selectedItem = menuItems.find(item =>
        item.id === selectedId && item.available === true
    );

    if (!selectedItem) {

        showError(
            "item-error",
            "Please select a valid item."
        );

        isValid = false;
    }


    // Validate quantity
    if (!Number.isInteger(quantity) || quantity < 1) {

        showError(
            "quantity-error",
            "Quantity must be at least 1."
        );

        isValid = false;
    }


    if (!isValid) return;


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

    totalPrice.textContent = formatPrice(0);


    // Update recent orders
    displayOrders(ordersList);

});


// Clear saved orders
clearButton.addEventListener("click", () => {

    localStorage.removeItem("quickbiteOrders");

    displayOrders(ordersList);

});


// Dark mode
const themeToggle = document.getElementById("themeToggle");

const savedTheme = localStorage.getItem("quickbiteTheme");

if (savedTheme === "dark") {
    document.body.classList.add("dark");
}

if (themeToggle) {

    themeToggle.textContent =
        document.body.classList.contains("dark")
            ? "☀️ Light Mode"
            : "🌙 Dark Mode";

    themeToggle.addEventListener("click", () => {

        document.body.classList.toggle("dark");

        const currentTheme =
            document.body.classList.contains("dark")
                ? "dark"
                : "light";

        localStorage.setItem("quickbiteTheme", currentTheme);

        themeToggle.textContent =
            currentTheme === "dark"
                ? "☀️ Light Mode"
                : "🌙 Dark Mode";

    });

}


// Load saved orders when page opens
displayOrders(ordersList);


// Start loading the menu
startMenu();
