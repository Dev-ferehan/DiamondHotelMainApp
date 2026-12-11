import React from "react";
import { jwtDecode } from "jwt-decode";
async function getAuth() {
  const userToken = localStorage.getItem("token");
  if (!userToken) return null;
  const decodedToken = await decodeTokenPayload(userToken);

  const user = {
    user_token: userToken,
    email: decodedToken.email,
    user_role: decodedToken.role,
  };

  return user;
}
const decodeTokenPayload = async (token) => {
  const decoded = await jwtDecode(token);
  return decoded;
};
export default getAuth;


