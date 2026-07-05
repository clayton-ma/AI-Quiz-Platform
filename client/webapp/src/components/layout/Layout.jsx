import { Outlet } from "react-router-dom";
import NavBar from "./NavBar";
import Footer from "./Footer";
import styles from "./Layout.module.css";

export default function Layout() {
  return (
    <div className={styles.layout}>
      {/* TOP NAVBAR */}
      <header className={styles.header}>
        <NavBar />
      </header>

      {/* MAIN CONTENT */}
      <main className={styles.main}>
        <Outlet />
      </main>

      {/* FOOTER */}
      <footer className={styles.footer}>
        <Footer />
      </footer>
    </div>
  );
}
