import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import PrivateRoute from "./components/PrivateRoute";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Vault from "./pages/Vault";
import JoinRoom from "./pages/JoinRoom";
import "./App.css";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/vault"
            element={
              <PrivateRoute>
                <Vault />
              </PrivateRoute>
            }
          />
          <Route path="/join/:code" element={<JoinRoom />} />
          <Route path="*" element={<Navigate to="/vault" />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
