import { toast } from "react-toastify";

const OPTIONS = {
  position: "bottom-right",
  autoClose: 3000,
  hideProgressBar: true,
  theme: "dark",
};

export const handleSuccess = (message) => toast.success(message, OPTIONS);

export const handleError = (message) => toast.error(message, OPTIONS);
