"use client";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export function AppToastContainer() {
  return (
    <ToastContainer
      position="bottom-right"
      autoClose={2800}
      closeOnClick
      pauseOnHover
      draggable
      theme="light"
    />
  );
}
