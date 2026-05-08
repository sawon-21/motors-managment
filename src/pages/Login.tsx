import React, { useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../services/firebase";
import { useNavigate } from "react-router-dom";
import { Bike } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

export default function Login() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError("");
      await signInWithPopup(auth, googleProvider);
      // Let AuthContext handle redirect or we check it here
      // Realistically we can just redirect to root which decides based on role
      navigate("/");
    } catch (err: any) {
      if (err.code !== "auth/popup-closed-by-user") {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-2">
            <div className="p-3 bg-blue-100 rounded-full">
              <Bike className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <CardTitle className="text-2xl">MIMS Login</CardTitle>
          <p className="text-sm text-gray-500">Motorcycle Installment Management System</p>
        </CardHeader>
        <CardContent>
          {error && <div className="p-3 mb-4 text-sm text-red-600 bg-red-50 rounded-md">{error}</div>}
          <div className="space-y-4">
            <Button
              className="w-full h-11 text-base"
              onClick={handleGoogleLogin}
              disabled={loading}
            >
              Sign in with Google
            </Button>
            <p className="text-xs text-center text-gray-500 mt-4">
              Authorized personnel & registered customers only.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
