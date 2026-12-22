// Plain (non-client) module so the server layout can inline the script.
export const THEME_KEY = "proptally_theme";

/**
 * Runs in <head> before the page paints so there is no flash of the wrong
 * theme. Light is the default; "dark" only when the user picked it.
 */
export const THEME_BOOT_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;
