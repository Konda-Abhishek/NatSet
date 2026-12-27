import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { endSession } from "./session";

function Logout() {
  const navigate = useNavigate();

  useEffect(() => {
    endSession();
    navigate("/login", { replace: true });
  }, [navigate]);

  return null;
}

export default Logout;
