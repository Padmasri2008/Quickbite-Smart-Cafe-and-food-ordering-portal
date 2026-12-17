
export async function loadMenu() {
    try {
        const response = await fetch("./menu.json");

        if (!response.ok) {
            throw new Error("Failed to load menu");
        }

        const menuItems = await response.json();

        return menuItems;

    } catch (error) {
        console.error("Menu loading error:", error);
        throw error;
    }
}
