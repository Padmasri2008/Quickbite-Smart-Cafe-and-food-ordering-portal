import { supabase } from "./supabaseClient.js";

export async function loadMenu() {
    const { data, error } = await supabase
        .from("items")
        .select("id, name, price, is_available, is_archived")
        .eq("is_archived", false)
        .eq("is_available", true);

    if (error) {
        console.error("Menu loading error:", error);
        throw error;
    }

    return data;
}