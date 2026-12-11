import { Navigate, Outlet } from "react-router-dom";
import getAuth from "../../../utils/auth";

// import { useAuth } from "../../../auth/useAuth.js";

import { useEffect, useState } from "react";

// const ProtectedRoute = ({ allowedRoles }) => {
//   const { isAuthenticated, role } = useAuth();

//   if (!isAuthenticated) {
//     return <Navigate to="/login" replace />;
//   }
//   if (allowedRoles && !allowedRoles.includes(role)) {
//     return <Navigate to={role === "guest" ? "/" : "/dashboard"} replace />;
//   }

//   return <Outlet />;
// };

// export default ProtectedRoute;

const ProtectedRoute = ({ allowedRoles, children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isChecked, setIsChecked] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await getAuth();

        if (user && user.user_token) {
          setIsLoggedIn(true);
          const userRole = user.user_role;
          if (allowedRoles && allowedRoles.length > 0) {
            if (allowedRoles.includes(userRole)) {
              setIsAuthorized(true);
            }
          } else {
            setIsAuthorized(true);
          }
        }
      } catch (error) {
        console.error("Auth check failed:", error);
      } finally {
        setIsChecked(true);
      }
    };
    checkAuth();
  }, [allowedRoles ? allowedRoles.join(",") : ""]);

  if (!isChecked) {
    return <div>Loading...</div>;
  }
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  if (!isAuthorized) {
    return <Navigate to="/unauthorized" replace />;
  }
  return children;
};
export default ProtectedRoute;
