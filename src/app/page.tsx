"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "./context/AuthContext";
import styles from "./page.module.css";

export default function Home() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  if (isLoading) {
    return (
      <div className={styles.page}>
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <h1>Welcome</h1>
          <p>Log in or create an account to continue.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/login">
              Log in
            </Link>
            <Link className={styles.secondary} href="/signup">
              Sign up
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { authedFetch } = useAuth();

  const handleGetTime = async () => {
    try {
      const res = await authedFetch("/api/time");
      if (!res.ok) {
        throw new Error("Failed to fetch time");
      }
      const data = await res.json();
      alert(`Server time: ${data.time}`);
    } catch (error) {
      console.error(error);
      alert("Error fetching time");
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Welcome, {user.name}</h1>
        <p>@{user.username}</p>
        <p>{user.email}</p>
        <button className={styles.primary} onClick={handleGetTime}>
          Get Server Time
        </button>
        <div className={styles.actions}>
          <button className={styles.secondary} onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
