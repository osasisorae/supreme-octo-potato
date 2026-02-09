/*
 * Design: Bioluminescent Data — Organic Futurism
 * Navigation: Translucent glass bar with cyan glow accents
 * Fixed top, blurs the content behind it
 */
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Zap, Brain, Store, Coins, BookOpen, Menu, X, LogIn, LogOut, User } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

const navItems = [
  { href: "/", label: "Home", icon: Zap },
  { href: "/simulation", label: "Simulation", icon: Brain },
  { href: "/marketplace", label: "Marketplace", icon: Store },
  { href: "/tokenomics", label: "Tokenomics", icon: Coins },
  { href: "/about", label: "About", icon: BookOpen },
];

export default function Navigation() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, loading, isAuthenticated, logout } = useAuth();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50">
      <div
        className="backdrop-blur-xl border-b"
        style={{
          background: "oklch(0.08 0.01 280 / 0.8)",
          borderColor: "oklch(0.25 0.03 280 / 0.5)",
        }}
      >
        <div className="container flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/">
            <motion.div
              className="flex items-center gap-2.5 group"
              whileHover={{ scale: 1.02 }}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.85 0.18 192 / 0.2), oklch(0.65 0.22 285 / 0.2))",
                  border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                }}
              >
                <Zap className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
              </div>
              <span
                className="font-display text-lg font-semibold tracking-tight"
                style={{ color: "oklch(0.92 0.01 250)" }}
              >
                Spirit<span style={{ color: "oklch(0.85 0.18 192)" }}>Verse</span>
              </span>
            </motion.div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = location === item.href;
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <motion.div
                    className="relative px-3 py-2 rounded-lg flex items-center gap-1.5 text-sm font-medium transition-colors"
                    style={{
                      color: isActive
                        ? "oklch(0.85 0.18 192)"
                        : "oklch(0.6 0.02 250)",
                      background: isActive
                        ? "oklch(0.85 0.18 192 / 0.1)"
                        : "transparent",
                    }}
                    whileHover={{
                      backgroundColor: "oklch(0.85 0.18 192 / 0.08)",
                      color: "oklch(0.85 0.18 192)",
                    }}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                    {isActive && (
                      <motion.div
                        layoutId="nav-indicator"
                        className="absolute bottom-0 left-2 right-2 h-px"
                        style={{
                          background:
                            "linear-gradient(90deg, transparent, oklch(0.85 0.18 192), transparent)",
                        }}
                      />
                    )}
                  </motion.div>
                </Link>
              );
            })}

            {/* Auth Button */}
            <div className="ml-3 pl-3 border-l" style={{ borderColor: "oklch(0.25 0.03 280 / 0.5)" }}>
              {loading ? (
                <div className="w-8 h-8 rounded-full animate-pulse" style={{ background: "oklch(0.2 0.02 280)" }} />
              ) : isAuthenticated && user ? (
                <div className="flex items-center gap-2">
                  <div
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
                    style={{
                      background: "oklch(0.15 0.02 280)",
                      border: "1px solid oklch(0.25 0.02 280)",
                    }}
                  >
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                      style={{
                        background: "linear-gradient(135deg, oklch(0.85 0.18 192 / 0.3), oklch(0.65 0.22 285 / 0.3))",
                        color: "oklch(0.85 0.18 192)",
                        border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                      }}
                    >
                      {user.name ? user.name.charAt(0).toUpperCase() : <User className="w-3 h-3" />}
                    </div>
                    <span className="text-xs font-medium max-w-[100px] truncate" style={{ color: "oklch(0.8 0.01 250)" }}>
                      {user.name || "User"}
                    </span>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => logout()}
                    className="p-2 rounded-lg transition-colors"
                    style={{ color: "oklch(0.5 0.02 250)" }}
                    title="Sign out"
                  >
                    <LogOut className="w-4 h-4" />
                  </motion.button>
                </div>
              ) : (
                <motion.a
                  href={getLoginUrl()}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-display font-semibold"
                  style={{
                    background: "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 200))",
                    color: "oklch(0.08 0.01 280)",
                    boxShadow: "0 0 15px oklch(0.85 0.18 192 / 0.2)",
                  }}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign in with Moltbook
                </motion.a>
              )}
            </div>
          </div>

          {/* Mobile toggle */}
          <button
            className="md:hidden p-2 rounded-lg"
            style={{ color: "oklch(0.85 0.18 192)" }}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden backdrop-blur-xl border-b"
          style={{
            background: "oklch(0.08 0.01 280 / 0.95)",
            borderColor: "oklch(0.25 0.03 280 / 0.5)",
          }}
        >
          <div className="container py-4 flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = location === item.href;
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className="px-4 py-3 rounded-lg flex items-center gap-3 text-sm font-medium"
                    style={{
                      color: isActive
                        ? "oklch(0.85 0.18 192)"
                        : "oklch(0.6 0.02 250)",
                      background: isActive
                        ? "oklch(0.85 0.18 192 / 0.1)"
                        : "transparent",
                    }}
                    onClick={() => setMobileOpen(false)}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </div>
                </Link>
              );
            })}

            {/* Mobile Auth */}
            <div className="mt-2 pt-2 border-t" style={{ borderColor: "oklch(0.25 0.03 280 / 0.5)" }}>
              {loading ? (
                <div className="px-4 py-3 text-sm" style={{ color: "oklch(0.5 0.02 250)" }}>Loading...</div>
              ) : isAuthenticated && user ? (
                <div className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{
                        background: "linear-gradient(135deg, oklch(0.85 0.18 192 / 0.3), oklch(0.65 0.22 285 / 0.3))",
                        color: "oklch(0.85 0.18 192)",
                        border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                      }}
                    >
                      {user.name ? user.name.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                    </div>
                    <span className="text-sm font-medium" style={{ color: "oklch(0.8 0.01 250)" }}>
                      {user.name || "User"}
                    </span>
                  </div>
                  <button
                    onClick={() => { logout(); setMobileOpen(false); }}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg"
                    style={{
                      color: "oklch(0.6 0.02 250)",
                      background: "oklch(0.15 0.02 280)",
                      border: "1px solid oklch(0.25 0.02 280)",
                    }}
                  >
                    <LogOut className="w-3 h-3" />
                    Sign out
                  </button>
                </div>
              ) : (
                <a
                  href={getLoginUrl()}
                  className="mx-4 my-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-display font-semibold"
                  style={{
                    background: "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 200))",
                    color: "oklch(0.08 0.01 280)",
                  }}
                  onClick={() => setMobileOpen(false)}
                >
                  <LogIn className="w-4 h-4" />
                  Sign in with Moltbook
                </a>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </nav>
  );
}
