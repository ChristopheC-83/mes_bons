export const LOCAL_WALLET_SLUG = "local";
export const LOCAL_WALLET_NAME = "Notre portefeuille";

export function areLocalToolsEnabled() {
  return process.env.NODE_ENV === "development";
}
