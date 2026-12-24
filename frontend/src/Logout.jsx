import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

function Logout() {
  const navigate = useNavigate();

  useEffect(() => {
    ["token", "loggedInUser", "role", "userId"].forEach((key) =>
      localStorage.removeItem(key),
    );
    navigate("/login", { replace: true });
  }, [navigate]);

  return null;
}

export default Logout;
