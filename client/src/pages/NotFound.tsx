import { AlertCircle, Home } from "lucide-react";
import { useLocation } from "wouter";
import Navigation from "@/components/Navigation";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center px-4">
          <div className="flex justify-center mb-6">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center"
              style={{
                background: "oklch(0.85 0.18 192 / 0.1)",
                border: "1px solid oklch(0.85 0.18 192 / 0.2)",
              }}
            >
              <AlertCircle className="w-10 h-10" style={{ color: "oklch(0.85 0.18 192)" }} />
            </div>
          </div>
          <h1
            className="font-display text-6xl font-bold mb-2"
            style={{ color: "oklch(0.95 0.005 250)" }}
          >
            404
          </h1>
          <p className="text-lg mb-8" style={{ color: "oklch(0.5 0.02 250)" }}>
            This page doesn't exist in the SpiritVerse.
          </p>
          <button
            onClick={() => setLocation("/")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-display text-sm font-medium"
            style={{
              background: "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 200))",
              color: "oklch(0.08 0.01 280)",
            }}
          >
            <Home className="w-4 h-4" />
            Return Home
          </button>
        </div>
      </div>
    </div>
  );
}
