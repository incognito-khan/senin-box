import React, { useState, useEffect } from "react";
import { X, CheckCircle, AlertCircle } from "lucide-react";

const Toast = ({
  message,
  onClose,
  duration = 2000,
  type = "success",
  location = "top_right",
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Trigger entrance animation
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsVisible(true);

    const timer = setTimeout(() => {
      // Start exit animation
      setIsExiting(true);
      setTimeout(() => {
        onClose();
      }, 300); // Wait for exit animation to complete
    }, duration);

    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const getToastStyles = () => {
    switch (type) {
      case "error":
        return {
          bg: "bg-red-50",
          text: "text-red-800",
          icon: <AlertCircle className="w-5 h-5 text-red-500" />,
          border: "border-red-200",
        };
      case "success":
      default:
        return {
          bg: "bg-primary",
          text: "text-white",
          icon: <CheckCircle className="w-5 h-5 text-white" />,
          border: "border-primary",
        };
    }
  };

  const getPositionStyles = () => {
    switch (location) {
      case "top_left":
        return "top-4 left-4";
      case "bottom_left":
        return "bottom-4 left-4";
      case "bottom_right":
        return "bottom-4 right-4";
      case "top_right":
      default:
        return "top-4 right-4";
    }
  };

  const getAnimationStyles = () => {
    const isLeft = location.includes("left");
    const isTop = location.includes("top");

    if (isVisible && !isExiting) {
      return "translate-x-0 opacity-100 scale-100";
    }

    if (isLeft) {
      return "translate-x-[-100%] opacity-0 scale-95";
    } else {
      return "translate-x-[100%] opacity-0 scale-95";
    }
  };

  const styles = getToastStyles();
  const positionClass = getPositionStyles();
  const animationClass = getAnimationStyles();

  return (
    <div
      className={`fixed ${positionClass} z-[9999] rounded-lg shadow-lg p-4 flex items-center gap-3 max-w-sm transform transition-all duration-300 ease-out ${animationClass} ${styles.bg} ${styles.border || "border-gray-200"}`}
    >
      {styles.icon}
      <span className={`text-sm font-medium flex-1 ${styles.text}`}>
        {message}
      </span>
      <button
        onClick={() => {
          setIsExiting(true);
          setTimeout(onClose, 300);
        }}
        className={`p-1 rounded-full hover:bg-white/20 transition-colors ${styles.text}`}
      >
        <X size={16} />
      </button>
    </div>
  );
};

export default Toast;
