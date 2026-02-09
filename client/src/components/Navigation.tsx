/*
 * Design: Bioluminescent Data — Organic Futurism
 * Navigation: Translucent glass bar with cyan glow accents
 * Fixed top, blurs the content behind it
 */
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Zap, Brain, Store, Coins, BookOpen, Menu, X } from "lucide-react";
import { useState } from "react";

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
          </div>
        </motion.div>
      )}
    </nav>
  );
}
