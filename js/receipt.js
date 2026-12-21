
import { supabase } from "./supabaseClient.js";
import { requireAuth, watchAuthChanges } from "./auth.js";

const receiptDetails = document.getElementById("receipt-details");
const printButton = document.getElementById("print-receipt");

async function loadReceipt() {
    const session = await requireAuth();

    if (!session) return;

    watchAuthChanges();

    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("id");

    if (!orderId || !/^\d+$/.test(orderId)) {
        receiptDetails.textContent = "Invalid receipt ID.";
        return;
    }

    const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("id, total, created_at")
        .eq("id", orderId)
        .single();

    if (orderError || !order) {
        receiptDetails.textContent = "Receipt not found.";
        return;
    }

    const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("item_id, quantity, unit_price, items(name)")
        .eq("order_id", orderId);

    if (itemsError) {
        receiptDetails.textContent = "Unable to load receipt items.";
        return;
    }

    const heading = document.createElement("h2");
    heading.textContent = `Order #${order.id}`;

    const date = document.createElement("p");
    date.textContent = `Date: ${new Date(order.created_at).toLocaleString()}`;

    receiptDetails.replaceChildren(heading, date);

    items.forEach(item => {
        const row = document.createElement("p");
        const itemName = item.items?.name || `Item #${item.item_id}`;
        row.textContent =
            `${itemName} × ${item.quantity} — ₹${item.unit_price * item.quantity}`;
        receiptDetails.appendChild(row);
    });

    const total = document.createElement("h3");
    total.textContent = `Total: ₹${order.total}`;

    receiptDetails.appendChild(total);
}

printButton.addEventListener("click", () => {
    window.print();
});

loadReceipt();
