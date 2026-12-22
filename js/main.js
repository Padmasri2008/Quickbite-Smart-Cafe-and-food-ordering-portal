import { supabase } from "./supabaseClient.js";
import { requireAuth, watchAuthChanges } from "./auth.js";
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


const orderForm = document.getElementById("order-form");
const ordersList = document.getElementById("orders-list");
const clearButton = document.getElementById("clear-orders");
// Modal and toast elements
const confirmModal = document.getElementById("confirm-modal");
const closeModalButton = document.getElementById("close-modal");
const cancelOrderButton = document.getElementById("cancel-order");
const confirmOrderButton = document.getElementById("confirm-order");
const toast = document.getElementById("toast");
// Cart elements
const cartItemsContainer = document.getElementById("cart-items");
const cartTotal = document.getElementById("cart-total");

// Load previously saved cart
let cart = JSON.parse(
    localStorage.getItem("quickbiteCart") || "[]"
);
let pendingOrder = null;
let toastTimer;

let menuItems = [];
let activeCategory = "All";
let searchText = "";
let sortOrder = "";
let searchTimer;
// Display cart items
function renderCart() {
    cartItemsContainer.replaceChildren();

    if (cart.length === 0) {
        const message = document.createElement("p");
        message.textContent = "Your cart is empty.";
        cartItemsContainer.appendChild(message);

        cartTotal.textContent = formatPrice(0);
        return;
    }

    cart.forEach(item => {
        const cartRow = document.createElement("div");
        cartRow.className = "cart-item";

        const itemName = document.createElement("p");
        itemName.textContent = item.name;

        const quantityText = document.createElement("p");
        quantityText.textContent = `Quantity: ${item.quantity}`;

        const itemTotal = document.createElement("p");
        itemTotal.textContent =
            formatPrice(item.price * item.quantity);

        const decreaseButton = document.createElement("button");
        decreaseButton.textContent = "−";
        decreaseButton.dataset.action = "decrease";
        decreaseButton.dataset.id = item.id;

        const increaseButton = document.createElement("button");
        increaseButton.textContent = "+";
        increaseButton.dataset.action = "increase";
        increaseButton.dataset.id = item.id;

        const removeButton = document.createElement("button");
        removeButton.textContent = "Remove";
        removeButton.dataset.action = "remove";
        removeButton.dataset.id = item.id;

        cartRow.append(
            itemName,
            quantityText,
            itemTotal,
            decreaseButton,
            increaseButton,
            removeButton
        );

        cartItemsContainer.appendChild(cartRow);
    });

    const total = cart.reduce((sum, item) => {
        return sum + item.price * item.quantity;
    }, 0);

    cartTotal.textContent = formatPrice(total);
}
// Load menu data
async function startMenu() {
    loading.style.display = "block";
    menuError.textContent = "";

    try {
        menuItems = await loadMenu();

        updateMenu();

        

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
// Add food items to cart
menuContainer.addEventListener("click", event => {
    const button = event.target.closest(".choose-btn");

    if (!button) return;

    const selectedId = Number(button.dataset.id);

    const selectedItem = menuItems.find(item =>
        item.id === selectedId
    );

    if (!selectedItem) return;

    const existingItem = cart.find(item =>
        item.id === selectedId
    );

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: selectedItem.id,
            name: selectedItem.name,
            price: Number(selectedItem.price),
            quantity: 1
        });
    }

    localStorage.setItem("quickbiteCart", JSON.stringify(cart));

    renderCart();
    showToast();
});
// Handle cart quantity and remove buttons
cartItemsContainer.addEventListener("click", event => {
    const button = event.target.closest("button");

    if (!button) return;

    const itemId = Number(button.dataset.id);
    const action = button.dataset.action;

    const cartItem = cart.find(item => item.id === itemId);

    if (!cartItem) return;

    if (action === "increase") {
        cartItem.quantity += 1;
    } else if (action === "decrease") {
        cartItem.quantity -= 1;

        if (cartItem.quantity <= 0) {
            cart = cart.filter(item => item.id !== itemId);
        }
    } else if (action === "remove") {
        cart = cart.filter(item => item.id !== itemId);
    }

    localStorage.setItem("quickbiteCart", JSON.stringify(cart));

    renderCart();
});

// Update bill estimator







// Display validation errors
function showError(id, message) {

    document.getElementById(id).textContent = message;

}
function showToast() {
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

// Place order
orderForm.addEventListener("submit", event => {
    event.preventDefault();

    const customerName = document
        .getElementById("customer-name")
        .value.trim();

    const orderMessage = document.getElementById("order-message");

    // Clear previous errors
    showError("name-error", "");
    orderMessage.textContent = "";

    // Validate customer name
    if (customerName.length < 3) {
        showError(
            "name-error",
            "Name must contain at least 3 characters."
        );
        return;
    }

    // Check whether cart is empty
    if (cart.length === 0) {
        orderMessage.textContent =
            "Please add items to your cart first.";
        return;
    }

    // Calculate total using reduce()
    const total = cart.reduce((sum, item) => {
        return sum + Number(item.price) * item.quantity;
    }, 0);

    // Store order temporarily for confirmation
    pendingOrder = {
        name: customerName,
        items: cart.map(item => ({
            item_id: item.id,
            name: item.name,
            price: Number(item.price),
            quantity: item.quantity
        })),
        total: total,
        date: new Date().toLocaleString()
    };

    // Show confirmation modal
    confirmModal.hidden = false;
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

function closeModal() {
    confirmModal.hidden = true;
}

closeModalButton.addEventListener("click", closeModal);
cancelOrderButton.addEventListener("click", closeModal);

// Close when clicking outside the modal content
confirmModal.addEventListener("click", event => {
    if (event.target === confirmModal) {
        closeModal();
    }
});

// Close using Escape key
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !confirmModal.hidden) {
        closeModal();
    }
});

// Confirm and save order
// Save confirmed order to Supabase
confirmOrderButton.addEventListener("click", async () => {

    if (!pendingOrder) return;

    const orderMessage = document.getElementById("order-message");

    // Check internet connection
    if (!navigator.onLine) {
        orderMessage.textContent =
            "You are offline. Please check your internet connection.";
        return;
    }

    // Prevent multiple clicks and show saving status
confirmOrderButton.disabled = true;
confirmOrderButton.textContent = "Saving...";

    try {
        // Get logged-in customer
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError) throw userError;

        // Save main order
        const { data: orderData, error: orderError } =
            await supabase
                .from("orders")
                .insert({
                    user_id: userData.user.id,
                    total: pendingOrder.total
                })
                .select("id")
                .single();

        if (orderError) throw orderError;

        // Prepare all cart items
        const orderItems = pendingOrder.items.map(item => ({
            order_id: orderData.id,
            item_id: item.item_id,
            quantity: item.quantity,
            unit_price: item.price
        }));

        // Save order items
        const { error: itemsError } = await supabase
            .from("order_items")
            .insert(orderItems);

        if (itemsError) throw itemsError;

        // Save a local summary for the Recent Orders display
        const savedOrders = JSON.parse(
            localStorage.getItem("quickbiteOrders") || "[]"
        );

        savedOrders.unshift({
            name: pendingOrder.name,
            item: pendingOrder.items.map(item =>
                `${item.name} × ${item.quantity}`
            ).join(", "),
            quantity: pendingOrder.items.reduce(
                (sum, item) => sum + item.quantity, 0
            ),
            total: pendingOrder.total,
            date: pendingOrder.date
        });

        localStorage.setItem(
            "quickbiteOrders",
            JSON.stringify(savedOrders)
        );

        // Clear cart only after both Supabase saves succeed
        cart = [];
        localStorage.removeItem("quickbiteCart");

        renderCart();
        displayOrders(ordersList);
        orderForm.reset();

        orderMessage.textContent =
            "Your order has been placed successfully!";

        pendingOrder = null;
        confirmModal.hidden = true;
        showToast();
        window.location.href = `receipt.html?id=${orderData.id}`;
    } catch (error) {
        console.error("Order placement error:", error);

        orderMessage.textContent =
            "Unable to place your order. Please try again.";
    } 
    finally {
    confirmOrderButton.disabled = false;
    confirmOrderButton.textContent = "Confirm Order";
}
});
async function initializeApp() {
    const session = await requireAuth();

    if (!session) return;

    // Check the logged-in user's role
    const { data: roleData, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .maybeSingle();

    if (error) {
        console.error("Role checking error:", error);
        return;
    }

    // Redirect admin users to Admin Dashboard
    if (roleData && roleData.role === "admin") {
        window.location.href = "admin.html";
        return;
    }

    // Continue normally for customers
    watchAuthChanges();

    displayOrders(ordersList);
    renderCart();
    startMenu();
}



initializeApp();
const logoutButton = document.getElementById("logout-button");

logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.textContent = "Logging out...";

    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error("Logout error:", error);
        logoutButton.disabled = false;
        logoutButton.textContent = "Logout";
    }
});
