import React from "react";
import StatCards from "../components/StatCards";

function ClientDashboard() {
  const loggedInUser = localStorage.getItem("loggedInUser");
  return (
    <div className="p-10">
      <h1 className="text-xl font-bold tracking-tight text-white font-montserrat md:text-3xl mb-8">
        Welcome {loggedInUser} to your dashboard
      </h1>
      <StatCards paidLabel="Paid out" showOpen />
    </div>
  );
}

export default ClientDashboard;
