import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import App from "./App";
import OwnerLogin from "./OwnerLogin";
import OwnerDashboard from "./OwnerDashboard";
import "./owner.css";

const root = ReactDOM.createRoot(document.getElementById("root"));
const basename = process.env.REACT_APP_OWNER_BASENAME || "/";

root.render(
  <BrowserRouter basename={basename}>
    <Routes>
      <Route path="/" element={<App />}>
        <Route index element={<OwnerLogin />} />
        <Route path="dashboard" element={<OwnerDashboard />} />
      </Route>
    </Routes>
  </BrowserRouter>
);
