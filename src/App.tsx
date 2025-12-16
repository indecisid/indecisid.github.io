import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import RootLayout from "./layout/RootLayout";
import Home from "./pages/Home";
import Timeline from "./pages/Timeline";
import Projects from "./pages/Projects";
import Writings from "./pages/Writings";

export function App() {
  return (
    <Router>
      <Routes>
        <Route element={<RootLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/writings" element={<Writings />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
