import { BrowserRouter as Router, Navigate, Routes, Route } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import Homepage from "./Homepage";
import Signup from "./Signup";
import Login from "./Login";
import Logout from "./Logout";
import ClientLayout from "./Client/ClientLayout";
import ClientDashboard from "./Client/ClientDashboard";
import OllamaNewTask from "./Client/OllamaNewTask";
import ClientProject from "./Client/ClientProject";
import ClientProjects from "./Client/ClientProjects";
import Account from "./Account";
import Receipt from "./Receipt";
import FreelancerLayout from "./Freelancer/FreelancerLayout";
import FreelancerDashboard from "./Freelancer/FreelancerDashboard";
import ProtectedRoute from "./ProtectedRoute";
import FreelancerProject from "./Freelancer/FreelancerProject"
import FreelancerView from "./Freelancer/FreelancerView"
import FreelancerExecution from "./Freelancer/FreelancerExecution";

export default function App() {
  return (
    <Router>
      <ToastContainer />
      <Routes>
        <Route path="/" element={<Homepage />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/logout" element={<Logout />} />

        <Route
          path="/client"
          element={
            <ProtectedRoute allowedRole="client">
              <ClientLayout />
            </ProtectedRoute>
          }
        >
          <Route path="home" element={<ClientDashboard />} />
          <Route path="new" element={<OllamaNewTask />} />
          <Route path="messages" element={<Navigate to="/client/new" replace />} />
          <Route path="projects" element={<ClientProjects />} />
          <Route path="projects/:id" element={<ClientProject />} />
          <Route path="account" element={<Account />} />
        </Route>

        <Route
          path="/freelancer"
          element={
            <ProtectedRoute allowedRole="freelancer">
              <FreelancerLayout />
            </ProtectedRoute>
          }
        >
          <Route path="home" element={<FreelancerDashboard />} />
          <Route path="projects" element={<FreelancerProject />} />
          <Route path="mine" element={<FreelancerProject mine key="mine" />} />
          <Route path="projects/:id" element={<FreelancerView />} />
          <Route path="execution/:id" element={<FreelancerExecution />} />
          <Route path="account" element={<Account />} />
        </Route>

        <Route
          path="/receipt/:id/:taskId"
          element={
            <ProtectedRoute>
              <Receipt />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
