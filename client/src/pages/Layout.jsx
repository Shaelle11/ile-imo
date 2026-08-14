import Nav from "../components/Nav";
import Sidebar from "../components/Sidebar";
import { useState } from "react";


export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <>
     <header className="bg-ink px-8 py-12 items-center">
      <Nav onMenuClick={() => setSidebarOpen(true)} />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </header>
    <footer>

    </footer>
</>
  );
}

