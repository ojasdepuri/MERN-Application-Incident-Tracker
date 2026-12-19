import client from "./client";

export async function registerAccount(account) {
  const { data } = await client.post("/auth/register", account);
  return data.data.user;
}

export async function signIn(credentials) {
  const { data } = await client.post("/auth/login", credentials);
  return data.data.user;
}

export async function signOut() {
  await client.post("/auth/logout");
}

export async function getCurrentUser() {
  const { data } = await client.get("/auth/me");
  return data.data.user;
}
