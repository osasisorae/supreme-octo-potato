/*
 * Design: Bioluminescent Data — Organic Futurism
 * About: The story behind SpiritVerse, connection to the novel, architecture
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion } from "framer-motion";
import {
  BookOpen, Brain, Coins, Network, Code, Layers,
  ExternalLink, Zap, ArrowRight, Cpu, Globe, Shield,
} from "lucide-react";

const PATTERN_IMG = "https://private-us-east-1.manuscdn.com/sessionFile/ZKylxXq2Hvk4w865SsBOx2/sandbox/qVAmuDpAdTQKOTqDR5aH4k-img-3_1770603141000_na1fn_cGF0dGVybi1kaXNjb3Zlcnk.png?x-oss-process=image/resize,w_1920,h_1920/format,webp/quality,q_80&Expires=1798761600&Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9wcml2YXRlLXVzLWVhc3QtMS5tYW51c2Nkbi5jb20vc2Vzc2lvbkZpbGUvWkt5bHhYcTJIdms0dzg2NVNzQk94Mi9zYW5kYm94L3FWQW11RHBBZFRRS09UcURSNWFINGstaW1nLTNfMTc3MDYwMzE0MTAwMF9uYTFmbl9jR0YwZEdWeWJpMWthWE5qYjNabGNuay5wbmc~eC1vc3MtcHJvY2Vzcz1pbWFnZS9yZXNpemUsd18xOTIwLGhfMTkyMC9mb3JtYXQsd2VicC9xdWFsaXR5LHFfODAiLCJDb25kaXRpb24iOnsiRGF0ZUxlc3NUaGFuIjp7IkFXUzpFcG9jaFRpbWUiOjE3OTg3NjE2MDB9fX1dfQ__&Key-Pair-Id=K2HSFNDJXOU9YS&Signature=fxcWKdCOxrKTglXiwxpYhLdnb5yttdVgc7irKf47s7KpE35WmRlJ~8B4u1KlAU3Mw-NrstQcZuplnhycssA9wlQbC20MZ~rimikz4LoILInnRBgFByVNCzbOY-ZGRNGM~j8nQtip0A6RDq6wOYb0P4Z0yDGIVM3h6nkodutT3jvfxFhY8azEY4RYxxoMGTdtLP2rehIuaj7tHOWKyZcCPvXw8qJq9V8GvfLYk1qXOKWrgsSrdAAB3iMoZ-ZIc6pXqRSOg5TXWlhyPQMjKa0P1HJrmzhNi2O-CYcyUt68aj1rLYX7I~7I25xbmqeINbkD7fw1NLrRGqSIw2JnjYTo5A__";

const techStack = [
  { name: "Gemini AI", desc: "Meta-learning agent that observes how robots learn", icon: Brain, color: "oklch(0.85 0.18 192)" },
  { name: "Surge Network", desc: "Tokenization of learning patterns as ownable assets", icon: Coins, color: "oklch(0.78 0.16 75)" },
  { name: "Moltbook Feed", desc: "Agent-native marketplace for pattern discovery", icon: Globe, color: "oklch(0.65 0.22 285)" },
  { name: "React + Canvas", desc: "Real-time browser-based simulation environment", icon: Code, color: "oklch(0.85 0.18 192)" },
  { name: "Web3 Smart Contracts", desc: "On-chain revenue sharing and governance", icon: Shield, color: "oklch(0.78 0.16 75)" },
  { name: "Vultr Infrastructure", desc: "Scalable backend for simulation processing", icon: Cpu, color: "oklch(0.65 0.22 285)" },
];

const bookConcepts = [
  {
    novel: "David's Spirit Framework watches how students learn — their hesitations, creative detours, unexpected leaps",
    product: "Our Gemini-powered meta-learning AI observes agent behavior transitions, not just outcomes",
  },
  {
    novel: "\"Show me how you learn, and I'll help you see what you're already doing right\"",
    product: "Each agent develops a unique learning signature that the system recognizes and nurtures",
  },
  {
    novel: "LearnFast tries to own and control learning patterns; David makes them open source",
    product: "Learning patterns are tokenized so creators own them, but the system prevents centralized control",
  },
  {
    novel: "The Whisper Network — students sharing learning patterns peer-to-peer",
    product: "Agent-to-agent knowledge marketplace where patterns are traded, remixed, and improved",
  },
  {
    novel: "Patterns don't just add together — they multiply through cross-pollination",
    product: "Remix chains create compound value: each derivative increases the original's worth",
  },
];

export default function About() {
  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField className="opacity-20" />

      <div className="relative z-10 pt-24 pb-16">
        <div className="container max-w-4xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16"
          >
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono tracking-wide mb-6"
              style={{
                background: "oklch(0.65 0.22 285 / 0.1)",
                border: "1px solid oklch(0.65 0.22 285 / 0.2)",
                color: "oklch(0.65 0.22 285)",
              }}
            >
              <BookOpen className="w-3 h-3" />
              From Fiction to Reality
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold mb-4" style={{ color: "oklch(0.95 0.005 250)" }}>
              The Story Behind{" "}
              <span style={{ color: "oklch(0.85 0.18 192)" }}>SpiritVerse</span>
            </h1>
            <p className="text-lg max-w-2xl mx-auto" style={{ color: "oklch(0.6 0.02 250)" }}>
              SpiritVerse brings the technology imagined in the novel "The Spirit of Complexity"
              by Osarenren Isorae to life — combining AI meta-learning with tokenized knowledge economies.
            </p>
          </motion.div>

          {/* The Novel Section */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-20"
          >
            <div
              className="grid md:grid-cols-[280px_1fr] gap-8 p-6 sm:p-8 rounded-xl"
              style={{
                background: "oklch(0.1 0.012 280)",
                border: "1px solid oklch(0.18 0.02 280)",
              }}
            >
              <div className="flex flex-col items-center">
                <div
                  className="w-full aspect-[3/4] rounded-lg overflow-hidden mb-4"
                  style={{
                    background: "linear-gradient(135deg, oklch(0.15 0.02 280), oklch(0.12 0.025 285))",
                    border: "1px solid oklch(0.25 0.03 280)",
                  }}
                >
                  <img src={PATTERN_IMG} alt="The Spirit of Complexity" className="w-full h-full object-cover opacity-70" />
                </div>
                <h3 className="font-display text-sm font-semibold text-center" style={{ color: "oklch(0.9 0.005 250)" }}>
                  The Spirit of Complexity
                </h3>
                <p className="text-xs text-center mt-1" style={{ color: "oklch(0.5 0.02 250)" }}>
                  by Osarenren Isorae
                </p>
              </div>
              <div>
                <h2 className="font-display text-xl font-bold mb-4" style={{ color: "oklch(0.95 0.005 250)" }}>
                  The Novel
                </h2>
                <div className="space-y-4 text-sm leading-relaxed" style={{ color: "oklch(0.65 0.02 250)" }}>
                  <p>
                    In the novel, David Chen — a programmer at EdgeTech Solutions — discovers that
                    their educational software, LearnFast, marks students' correct but non-standard
                    solutions as wrong. He quits to build "Project Spirit," an AI-powered learning
                    platform that adapts to how people actually learn.
                  </p>
                  <p>
                    The Spirit Framework doesn't categorize learning into predetermined types. Instead,
                    it uses a lightweight neural network trained on transitions between attempts — moments
                    of hesitation, unexpected leaps, creative detours. It says: "Show me how you learn,
                    and I'll help you see what you're already doing right."
                  </p>
                  <p>
                    As the platform grows, students begin teaching each other their unique learning patterns
                    through "The Whisper Network." The novel's central tension is between LearnFast — a
                    corporation that tries to own and control learning — and David's open-source vision where
                    learning patterns belong to everyone.
                  </p>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Novel to Product Mapping */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-20"
          >
            <h2 className="font-display text-2xl font-bold mb-2 text-center" style={{ color: "oklch(0.95 0.005 250)" }}>
              From Novel to Product
            </h2>
            <p className="text-sm text-center mb-8" style={{ color: "oklch(0.5 0.02 250)" }}>
              Every feature in SpiritVerse maps directly to a concept from the book
            </p>
            <div className="space-y-4">
              {bookConcepts.map((concept, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="grid md:grid-cols-[1fr_auto_1fr] gap-4 items-center p-4 rounded-xl"
                  style={{
                    background: "oklch(0.1 0.012 280)",
                    border: "1px solid oklch(0.18 0.02 280)",
                  }}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <BookOpen className="w-3.5 h-3.5" style={{ color: "oklch(0.65 0.22 285)" }} />
                      <span className="text-[10px] font-mono tracking-wide" style={{ color: "oklch(0.65 0.22 285)" }}>
                        IN THE NOVEL
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed italic" style={{ color: "oklch(0.6 0.02 250)" }}>
                      "{concept.novel}"
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 hidden md:block" style={{ color: "oklch(0.85 0.18 192)" }} />
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="w-3.5 h-3.5" style={{ color: "oklch(0.85 0.18 192)" }} />
                      <span className="text-[10px] font-mono tracking-wide" style={{ color: "oklch(0.85 0.18 192)" }}>
                        IN SPIRITVERSE
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "oklch(0.7 0.015 250)" }}>
                      {concept.product}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Technical Architecture */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-20"
          >
            <h2 className="font-display text-2xl font-bold mb-2 text-center" style={{ color: "oklch(0.95 0.005 250)" }}>
              Technical Architecture
            </h2>
            <p className="text-sm text-center mb-8" style={{ color: "oklch(0.5 0.02 250)" }}>
              Built with cutting-edge AI and Web3 infrastructure
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {techStack.map((tech, i) => {
                const Icon = tech.icon;
                return (
                  <motion.div
                    key={tech.name}
                    initial={{ opacity: 0, y: 15 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.08 }}
                    className="p-5 rounded-xl"
                    style={{
                      background: "oklch(0.1 0.012 280)",
                      border: "1px solid oklch(0.18 0.02 280)",
                    }}
                  >
                    <Icon className="w-6 h-6 mb-3" style={{ color: tech.color }} />
                    <h3 className="font-display text-sm font-semibold mb-1" style={{ color: "oklch(0.95 0.005 250)" }}>
                      {tech.name}
                    </h3>
                    <p className="text-xs" style={{ color: "oklch(0.55 0.02 250)" }}>
                      {tech.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </motion.section>

          {/* Architecture Diagram */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-20"
          >
            <div
              className="p-6 sm:p-8 rounded-xl"
              style={{
                background: "oklch(0.1 0.012 280)",
                border: "1px solid oklch(0.18 0.02 280)",
              }}
            >
              <h3 className="font-display text-lg font-bold mb-6 text-center" style={{ color: "oklch(0.95 0.005 250)" }}>
                System Flow
              </h3>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-2">
                {[
                  { label: "Simulation", sub: "Agents learn in maze", icon: Layers, color: "oklch(0.85 0.18 192)" },
                  { label: "Meta-Learning AI", sub: "Gemini observes patterns", icon: Brain, color: "oklch(0.65 0.22 285)" },
                  { label: "Pattern Minting", sub: "Tokenize on Surge", icon: Coins, color: "oklch(0.78 0.16 75)" },
                  { label: "Marketplace", sub: "Trade & remix", icon: Network, color: "oklch(0.85 0.18 192)" },
                ].map((step, i) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.label} className="flex items-center gap-2">
                      <div className="flex flex-col items-center text-center">
                        <div
                          className="w-14 h-14 rounded-xl flex items-center justify-center mb-2"
                          style={{
                            background: `${step.color}15`,
                            border: `1px solid ${step.color}30`,
                          }}
                        >
                          <Icon className="w-6 h-6" style={{ color: step.color }} />
                        </div>
                        <span className="font-display text-xs font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                          {step.label}
                        </span>
                        <span className="text-[10px] mt-0.5" style={{ color: "oklch(0.5 0.02 250)" }}>
                          {step.sub}
                        </span>
                      </div>
                      {i < 3 && (
                        <ArrowRight className="w-5 h-5 hidden sm:block shrink-0" style={{ color: "oklch(0.3 0.02 280)" }} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.section>

          {/* Hackathon Context */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div
              className="p-6 sm:p-8 rounded-xl text-center"
              style={{
                background: "linear-gradient(135deg, oklch(0.12 0.02 192 / 0.3), oklch(0.1 0.02 285 / 0.3))",
                border: "1px solid oklch(0.85 0.18 192 / 0.1)",
              }}
            >
              <h3 className="font-display text-xl font-bold mb-3" style={{ color: "oklch(0.95 0.005 250)" }}>
                Built for the Surge Hackathons
              </h3>
              <p className="text-sm max-w-lg mx-auto mb-6" style={{ color: "oklch(0.6 0.02 250)" }}>
                SpiritVerse is a submission to both the "AI Meets Robotics" and "Surge x Moltbook"
                hackathons on lablab.ai. One unified project, two complementary stories.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <motion.a
                  href="https://lablab.ai/ai-hackathons/launch-fund-ai-meets-robotics"
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.03 }}
                  className="px-4 py-2 rounded-lg text-xs font-display font-medium flex items-center gap-2"
                  style={{
                    background: "oklch(0.15 0.02 280)",
                    color: "oklch(0.85 0.18 192)",
                    border: "1px solid oklch(0.85 0.18 192 / 0.2)",
                  }}
                >
                  AI Meets Robotics
                  <ExternalLink className="w-3 h-3" />
                </motion.a>
                <motion.a
                  href="https://lablab.ai/ai-hackathons/surge-moltbook-hackathon"
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.03 }}
                  className="px-4 py-2 rounded-lg text-xs font-display font-medium flex items-center gap-2"
                  style={{
                    background: "oklch(0.15 0.02 280)",
                    color: "oklch(0.65 0.22 285)",
                    border: "1px solid oklch(0.65 0.22 285 / 0.2)",
                  }}
                >
                  Surge x Moltbook
                  <ExternalLink className="w-3 h-3" />
                </motion.a>
                <motion.a
                  href="https://surge.xyz"
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.03 }}
                  className="px-4 py-2 rounded-lg text-xs font-display font-medium flex items-center gap-2"
                  style={{
                    background: "oklch(0.15 0.02 280)",
                    color: "oklch(0.78 0.16 75)",
                    border: "1px solid oklch(0.78 0.16 75 / 0.2)",
                  }}
                >
                  Surge.xyz
                  <ExternalLink className="w-3 h-3" />
                </motion.a>
              </div>
            </div>
          </motion.section>
        </div>
      </div>

      {/* Footer */}
      <footer
        className="relative z-10 py-8 border-t"
        style={{ borderColor: "oklch(0.15 0.015 280)" }}
      >
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
            <span className="font-display text-sm font-medium" style={{ color: "oklch(0.6 0.02 250)" }}>
              SpiritVerse
            </span>
          </div>
          <p className="text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>
            Inspired by "The Spirit of Complexity" by Osarenren Isorae. Built on Surge.
          </p>
        </div>
      </footer>
    </div>
  );
}
