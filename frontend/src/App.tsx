import { Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar/Sidebar";
import Header from "./components/Header/Header";
import Dashboard from "./pages/Dashboard/Dashboard";
import History from "./pages/History/History";
import Preferences from "./pages/Preferences/Preferences";
import styles from "./App.module.scss";

function App() {
  return (
    <div className={styles.app}>
      <Sidebar />

      <div className={styles.main}>
        <Header />

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/history" element={<History />} />
          <Route path="/preferences" element={<Preferences />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;