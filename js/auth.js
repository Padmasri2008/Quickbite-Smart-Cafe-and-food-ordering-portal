import { supabase } from "./supabaseClient.js";

const authForm = document.getElementById("auth-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const authButton = document.getElementById("auth-button");
const toggleButton = document.getElementById("toggle-auth");
const message = document.getElementById("auth-message");

let isLogin = false;

// Switch between Login and Sign Up
if (authForm && toggleButton && authButton) {
    toggleButton.addEventListener("click", () => {
        isLogin = !isLogin;

        authButton.textContent = isLogin ? "Login" : "Sign Up";

        toggleButton.textContent = isLogin
            ? "New customer? Sign Up"
            : "Already have an account? Login";

        message.textContent = "";
    });
}
// Handle form submission
if (authForm){
authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    authButton.disabled = true;
    authButton.textContent = "Please wait...";

    try {
        let result;

        if (isLogin) {
            result = await supabase.auth.signInWithPassword({
                email,
                password
            });
        } else {
            result = await supabase.auth.signUp({
                email,
                password
            });
        }

        if (result.error) {
            throw result.error;
        }

        if (isLogin) {
    const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", result.data.user.id)
        .maybeSingle();

    if (roleError) {
        throw roleError;
    }

    if (roleData && roleData.role === "admin") {
        window.location.href = "admin.html";
    } else {
        window.location.href = "index.html";
    }
} else {
    message.textContent =
        "Sign-up successful! Check your email for verification.";
}

    } catch (error) {
        message.textContent = error.message;
    } finally {
        authButton.disabled = false;
        authButton.textContent = isLogin ? "Login" : "Sign Up";
    }
});
}
export async function requireAuth() {
    const {
        data: { session },
        error
    } = await supabase.auth.getSession();

    if (error || !session) {
        window.location.href = "login.html";
        return null;
    }

    return session;
}
export function watchAuthChanges() {
    supabase.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT" || !session) {
            window.location.href = "login.html";
        }
    });
}
// Check whether the logged-in user is an admin
export async function requireAdmin() {

    // First check login
    const session = await requireAuth();

    if (!session) return false;

    // Check user's role in Supabase
    const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .maybeSingle();

    if (error || !data || data.role !== "admin") {
        window.location.href = "index.html";
        return false;
    }

    return true;
}