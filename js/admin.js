import { supabase } from "./supabaseClient.js";
import { requireAdmin, watchAuthChanges } from "./auth.js";
// Admin dashboard elements
const adminItemsContainer = document.getElementById("admin-items");
const adminMessage = document.getElementById("admin-message");

let adminItems = [];
const statusFilter = document.getElementById("status-filter");

let currentPage = 0;
const pageSize = 5;
let totalCount = 0;
const searchInput = document.getElementById("admin-search");

let searchTimer;

searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        currentPage = 0;
        loadAdminItems();
    }, 300);
});
// Filter items by status
statusFilter.addEventListener("change", () => {
    currentPage = 0;
    loadAdminItems();
});
// Load all menu items from Supabase
async function loadAdminItems() {

    adminItemsContainer.textContent = "Loading items...";

    let query = supabase
        .from("items")
        .select("id, name, price, is_available, is_archived", {
            count: "exact"
        });

    // Search
    const searchText = searchInput.value.trim();

    if (searchText) {
        query = query.ilike("name", `%${searchText}%`);
    }

    // Status filter
    const selectedStatus = statusFilter.value;

    if (selectedStatus === "available") {
        query = query
            .eq("is_available", true)
            .eq("is_archived", false);
    }

    if (selectedStatus === "unavailable") {
        query = query
            .eq("is_available", false)
            .eq("is_archived", false);
    }

    if (selectedStatus === "archived") {
        query = query.eq("is_archived", true);
    }

    // Pagination
    const start = currentPage * pageSize;
    const end = start + pageSize - 1;

    const { data, error, count } = await query
        .order("id", { ascending: true })
        .range(start, end);

    if (error) {
        console.error("Admin menu loading error:", error);
        adminMessage.textContent = "Unable to load menu items.";
        return;
    }

    adminItems = data;
    totalCount = count || 0;

    displayAdminItems();

    // Update pagination display
    document.getElementById("page-number").textContent =
        `Page ${currentPage + 1} of ${Math.max(1, Math.ceil(totalCount / pageSize))}`;

    document.getElementById("previous-page").disabled =
        currentPage === 0;

    document.getElementById("next-page").disabled =
        start + pageSize >= totalCount;
}

// Display menu items
function displayAdminItems() {

    adminItemsContainer.replaceChildren();

    if (adminItems.length === 0) {
        adminItemsContainer.textContent = "No menu items found.";
        return;
    }

    adminItems.forEach(item => {

        const card = document.createElement("article");
        card.className = "menu-card";

        const heading = document.createElement("h3");
        heading.textContent = item.name;

        const price = document.createElement("p");
        price.textContent = `₹${item.price}`;

        const status = document.createElement("p");

        if (item.is_archived === true) {
            status.textContent = "Archived";
        } else if (item.is_available === true) {
            status.textContent = "Available";
        } else {
            status.textContent = "Unavailable";
        }

        // Archive / Unarchive button
        const archiveButton = document.createElement("button");

        if (item.is_archived === true) {
            archiveButton.textContent = "Unarchive";
            archiveButton.dataset.action = "unarchive";
        } else {
            archiveButton.textContent = "Archive";
            archiveButton.dataset.action = "archive";
        }

        archiveButton.dataset.id = item.id;

        // Availability button
        const availabilityButton = document.createElement("button");

        availabilityButton.textContent = item.is_available
            ? "Mark Unavailable"
            : "Mark Available";

        availabilityButton.dataset.action = "toggle-availability";
        availabilityButton.dataset.id = item.id;

        card.append(
            heading,
            price,
            status,
            availabilityButton,
            archiveButton
        );

        adminItemsContainer.appendChild(card);
    });
}
// Check admin access
async function initializeAdmin() {
    const isAdmin = await requireAdmin();

    if (!isAdmin) return;

    watchAuthChanges();

    console.log("Admin dashboard access granted.");

    await loadAdminItems();
}
// Export menu items as CSV
// Export orders as CSV
document.getElementById("export-csv")
    .addEventListener("click", async () => {

        const { data, error } = await supabase
            .from("orders")
            .select("id, user_id, total, status, created_at")
            .order("id", { ascending: true });

        if (error) {
            adminMessage.textContent = "Orders CSV export failed.";
            console.error(error);
            return;
        }

        const headers = [
            "Order ID",
            "Customer ID",
            "Total",
            "Status",
            "Order Date"
        ];

        const rows = data.map(order => [
            order.id,
            order.user_id,
            order.total,
            order.status,
            order.created_at
        ]);

        const csv = [headers, ...rows]
            .map(row => row.map(value =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(","))
            .join("\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "orders-report.csv";
        link.click();

        URL.revokeObjectURL(url);

        adminMessage.textContent =
            "Orders report downloaded successfully.";
    });

initializeAdmin();
// Handle availability changes
adminItemsContainer.addEventListener("click", async (event) => {

    const button = event.target.closest("button");

    if (!button) return;

const action = button.dataset.action;

if (action === "archive" || action === "unarchive") {

    const itemId = Number(button.dataset.id);
    const shouldArchive = action === "archive";

    button.disabled = true;

    const { error } = await supabase
        .from("items")
        .update({ is_archived: shouldArchive })
        .eq("id", itemId);

    if (error) {
        console.error("Archive update error:", error);
        adminMessage.textContent = "Unable to update archive status.";
        button.disabled = false;
        return;
    }

    adminMessage.textContent = shouldArchive
        ? "Item archived successfully."
        : "Item unarchived successfully.";

    await loadAdminItems();
    return;
}

if (action !== "toggle-availability") return;

    const itemId = Number(button.dataset.id);

    const item = adminItems.find(item => item.id === itemId);

    if (!item) return;

    button.disabled = true;

    const { error } = await supabase
        .from("items")
        .update({
            is_available: !item.is_available
        })
        .eq("id", itemId);

    if (error) {
        console.error("Availability update error:", error);
        adminMessage.textContent = "Unable to update availability.";
        button.disabled = false;
        return;
    }

    adminMessage.textContent = "Availability updated successfully.";

    await loadAdminItems();
});
// Previous page
document.getElementById("previous-page")
    .addEventListener("click", () => {

        if (currentPage > 0) {
            currentPage--;
            loadAdminItems();
        }
    });

// Next page
document.getElementById("next-page")
    .addEventListener("click", () => {

        if ((currentPage + 1) * pageSize < totalCount) {
            currentPage++;
            loadAdminItems();
        }
    });
// Admin logout
const logoutButton = document.getElementById("admin-logout");

logoutButton.addEventListener("click", async () => {
    await supabase.auth.signOut();
});