/*
 * Design: Bioluminescent Data — Organic Futurism
 * Home: Full-bleed hero with particle field, feature cards, simulation preview
 * Dark canvas, glowing accents, organic motion
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { Brain, Coins, Network, Sparkles, ArrowRight, Zap, Shield, Globe } from "lucide-react";
import { getMarketStats } from "@/lib/patternStore";
import { useState, useEffect } from "react";

const HERO_IMG = "https://private-us-east-1.manuscdn.com/sessionFile/ZKylxXq2Hvk4w865SsBOx2/sandbox/qVAmuDpAdTQKOTqDR5aH4k-img-1_1770603134000_na1fn_aGVyby1iZw.png?x-oss-process=image/resize,w_1920,h_1920/format,webp/quality,q_80&Expires=1798761600&Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9wcml2YXRlLXVzLWVhc3QtMS5tYW51c2Nkbi5jb20vc2Vzc2lvbkZpbGUvWkt5bHhYcTJIdms0dzg2NVNzQk94Mi9zYW5kYm94L3FWQW11RHBBZFRRS09UcURSNWFINGstaW1nLTFfMTc3MDYwMzEzNDAwMF9uYTFmbl9hR1Z5YnkxaVp3LnBuZz94LW9zcy1wcm9jZXNzPWltYWdlL3Jlc2l6ZSx3XzE5MjAsaF8xOTIwL2Zvcm1hdCx3ZWJwL3F1YWxpdHkscV84MCIsIkNvbmRpdGlvbiI6eyJEYXRlTGVzc1RoYW4iOnsiQVdTOkVwb2NoVGltZSI6MTc5ODc2MTYwMH19fV19&Key-Pair-Id=K2HSFNDJXOU9YS&Signature=nBUkwMeNT7cu-A3nyKZYpGM22YMVFxDoAM06ZWVHf-46lsEHPmwtPEFOm7tAu2KoLjBCVOAdhDobBE~cAHACESN~85KKPVOyX23g3TQUEAaauhX8TKxX30k1raVQKQqfkESn5GWYWmganhW666qhbawKAczLPwkbVOqbdMdOXy98Kk3BT2hfr2bLVTinfEIdpeTUupoaNpAb8sg4uzWxcUap3RBGCH~BEwqpG6z6iwDxoo8JHU0qz8UIQzjdPabZOFYv73qRDRSDR8i4P~EVyaYpI-91wRYnsyz~WPI1yH-jsTf~K02uLkXqfTKW2TPASFFGWPz2Zkvbzv4A3IvmLA__";

const SIM_IMG = "https://private-us-east-1.manuscdn.com/sessionFile/ZKylxXq2Hvk4w865SsBOx2/sandbox/qVAmuDpAdTQKOTqDR5aH4k-img-2_1770603138000_na1fn_c2ltdWxhdGlvbi12aXo.png?x-oss-process=image/resize,w_1920,h_1920/format,webp/quality,q_80&Expires=1798761600&Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9wcml2YXRlLXVzLWVhc3QtMS5tYW51c2Nkbi5jb20vc2Vzc2lvbkZpbGUvWkt5bHhYcTJIdms0dzg2NVNzQk94Mi9zYW5kYm94L3FWQW11RHBBZFRRS09UcURSNWFINGstaW1nLTJfMTc3MDYwMzEzODAwMF9uYTFmbl9jMmx0ZFd4aGRHbHZiaTEyYVhvLnBuZz94LW9zcy1wcm9jZXNzPWltYWdlL3Jlc2l6ZSx3XzE5MjAsaF8xOTIwL2Zvcm1hdCx3ZWJwL3F1YWxpdHkscV84MCIsIkNvbmRpdGlvbiI6eyJEYXRlTGVzc1RoYW4iOnsiQVdTOkVwb2NoVGltZSI6MTc5ODc2MTYwMH19fV19&Key-Pair-Id=K2HSFNDJXOU9YS&Signature=lMzHnlLZ8Qx69EC-fTVG8UUClKdj2tpSyyEnfIwOpEzpVLV~-FxRBaYvWpEVbJgOicDLO3O0x4ahOKKQTFoFbKCc5adyp8PWkN1t7FlfcE9oavRJr5iXf7Vxkvrw~BaXEMSCCxrIvzIrHYU8RRW7XWro1s2QtNMz2uOs-~-Af4z-EiBGi4tu7w2usSk8lS-LRwCDYBktmxatWxZ1TVFnWAihRBlROvHta9lDlBKyNIVHKVgAsAe~YXMuE0dF8lo7HXlKELbVRV0zU8xkxDlHFcDf631tNW3yzXpiPagUppv8zwjcXHRKhhjmlP2vf-k44eumLN8NOGKBqtNrcE3ZUA__";

const PATTERN_IMG = "https://private-us-east-1.manuscdn.com/sessionFile/ZKylxXq2Hvk4w865SsBOx2/sandbox/qVAmuDpAdTQKOTqDR5aH4k-img-3_1770603141000_na1fn_cGF0dGVybi1kaXNjb3Zlcnk.png?x-oss-process=image/resize,w_1920,h_1920/format,webp/quality,q_80&Expires=1798761600&Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9wcml2YXRlLXVzLWVhc3QtMS5tYW51c2Nkbi5jb20vc2Vzc2lvbkZpbGUvWkt5bHhYcTJIdms0dzg2NVNzQk94Mi9zYW5kYm94L3FWQW11RHBBZFRRS09UcURSNWFINGstaW1nLTNfMTc3MDYwMzE0MTAwMF9uYTFmbl9jR0YwZEdWeWJpMWthWE5qYjNabGNuay5wbmc~eC1vc3MtcHJvY2Vzcz1pbWFnZS9yZXNpemUsd18xOTIwLGhfMTkyMC9mb3JtYXQsd2VicC9xdWFsaXR5LHFfODAiLCJDb25kaXRpb24iOnsiRGF0ZUxlc3NUaGFuIjp7IkFXUzpFcG9jaFRpbWUiOjE3OTg3NjE2MDB9fX1dfQ__&Key-Pair-Id=K2HSFNDJXOU9YS&Signature=fxcWKdCOxrKTglXiwxpYhLdnb5yttdVgc7irKf47s7KpE35WmRlJ~8B4u1KlAU3Mw-NrstQcZuplnhycssA9wlQbC20MZ~rimikz4LoILInnRBgFByVNCzbOY-ZGRNGM~j8nQtip0A6RDq6wOYb0P4Z0yDGIVM3h6nkodutT3jvfxFhY8azEY4RYxxoMGTdtLP2rehIuaj7tHOWKyZcCPvXw8qJq9V8GvfLYk1qXOKWrgsSrdAAB3iMoZ-ZIc6pXqRSOg5TXWlhyPQMjKa0P1HJrmzhNi2O-CYcyUt68aj1rLYX7I~7I25xbmqeINbkD7fw1NLrRGqSIw2JnjYTo5A__";

const MARKET_IMG = "https://private-us-east-1.manuscdn.com/sessionFile/ZKylxXq2Hvk4w865SsBOx2/sandbox/qVAmuDpAdTQKOTqDR5aH4k-img-4_1770603139000_na1fn_bWFya2V0cGxhY2UtdG9rZW5z.png?x-oss-process=image/resize,w_1920,h_1920/format,webp/quality,q_80&Expires=1798761600&Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9wcml2YXRlLXVzLWVhc3QtMS5tYW51c2Nkbi5jb20vc2Vzc2lvbkZpbGUvWkt5bHhYcTJIdms0dzg2NVNzQk94Mi9zYW5kYm94L3FWQW11RHBBZFRRS09UcURSNWFINGstaW1nLTRfMTc3MDYwMzEzOTAwMF9uYTFmbl9iV0Z5YTJWMGNHeGhZMlV0ZEc5clpXNXoucG5nP3gtb3NzLXByb2Nlc3M9aW1hZ2UvcmVzaXplLHdfMTkyMCxoXzE5MjAvZm9ybWF0LHdlYnAvcXVhbGl0eSxxXzgwIiwiQ29uZGl0aW9uIjp7IkRhdGVMZXNzVGhhbiI6eyJBV1M6RXBvY2hUaW1lIjoxNzk4NzYxNjAwfX19XX0_&Key-Pair-Id=K2HSFNDJXOU9YS&Signature=NUBkFUMyENxYjyBfNWa7ay7GbQ0cK~MkoXc5RyQqA6ZUCZQgjKdGPIN~FSjW5q~dFp38goXqPkRxjUMCWn8c6O8gzuWEKGolzrpreOqn~M9oQElAMgFD5eZ1OvCTB-kz1myk~Wn0DKD1e~xPn8CKPlyaFsl5JNVkbl1RtRa9HHHvNzC2gn6LCt5ha90FAx1yIZ5PeRxuxRz7I4XvR5zeDkEPbjxCOVeehBjFKvoEex1GiVDaR3byCl~lonMgiVm9B8lX7S7Eb-2wrHENrYndaaMuMvanBEvOUVcnilNWM5wAWeza93SSkkvTUoWWKXWy3wzmbfB6pWVQVt6bAZKeAw__";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6 },
  }),
};

const features = [
  {
    icon: Brain,
    title: "Meta-Learning AI",
    description: "AI agents that don't just solve problems — they discover how they learn. Our Gemini-powered tutor observes hesitations, creative detours, and unexpected leaps.",
    color: "192",
  },
  {
    icon: Coins,
    title: "Tokenized Knowledge",
    description: "Learning patterns minted as ownable assets on Surge. Creators earn revenue every time their discovery is used or remixed by other agents.",
    color: "75",
  },
  {
    icon: Network,
    title: "The Whisper Network",
    description: "Agents share learning strategies peer-to-peer. Patterns don't just add together — they multiply, creating emergent intelligence across the network.",
    color: "285",
  },
  {
    icon: Shield,
    title: "Anti-LearnFast Governance",
    description: "No single entity can gatekeep knowledge. Reputation is earned through contribution, not purchased. Governance that survives bots, sybils, and whales.",
    color: "192",
  },
];

// Stats are now computed from real data inside the component

export default function Home() {
  const [marketStats, setMarketStats] = useState(getMarketStats());

  useEffect(() => {
    const handler = () => setMarketStats(getMarketStats());
    window.addEventListener("spiritverse-pattern-update", handler);
    const interval = setInterval(handler, 15000);
    return () => {
      window.removeEventListener("spiritverse-pattern-update", handler);
      clearInterval(interval);
    };
  }, []);

  const stats = [
    { label: "Simulation Runs", value: marketStats.totalRuns.toLocaleString(), icon: Zap },
    { label: "Patterns Discovered", value: marketStats.totalPatterns.toLocaleString(), icon: Sparkles },
    { label: "Transferable Patterns", value: marketStats.transferPatterns.toLocaleString(), icon: Coins },
    { label: "Unique Agents", value: marketStats.uniqueAgents.toLocaleString(), icon: Globe },
  ];

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Hero background image */}
        <div className="absolute inset-0 z-0">
          <img
            src={HERO_IMG}
            alt=""
            className="w-full h-full object-cover opacity-50"
          />
          <div
            className="absolute inset-0"
            style={{
              background: "linear-gradient(to bottom, oklch(0.08 0.01 280 / 0.1) 0%, oklch(0.08 0.01 280 / 0.5) 60%, oklch(0.08 0.01 280) 100%)",
            }}
          />
        </div>

        <div className="container relative z-10 pt-24 pb-16">
          <div className="max-w-3xl">
            <motion.a
              href="https://tsoc.site/"
              target="_blank"
              rel="noopener noreferrer"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              custom={0}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono tracking-wide mb-8 hover:opacity-80 transition-opacity cursor-pointer"
              style={{
                background: "oklch(0.85 0.18 192 / 0.1)",
                border: "1px solid oklch(0.85 0.18 192 / 0.2)",
                color: "oklch(0.85 0.18 192)",
              }}
            >
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "oklch(0.85 0.18 192)" }} />
              Inspired by "The Spirit of Complexity"
            </motion.a>

            <motion.h1
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              custom={1}
              className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight mb-6"
              style={{ color: "oklch(0.95 0.005 250)" }}
            >
              Where AI Learns{" "}
              <span className="text-glow-cyan" style={{ color: "oklch(0.85 0.18 192)" }}>
                How to Learn
              </span>
              <br />
              <span className="text-glow-violet" style={{ color: "oklch(0.65 0.22 285)" }}>
                &
              </span>{" "}
              Knowledge Becomes{" "}
              <span className="text-glow-amber" style={{ color: "oklch(0.78 0.16 75)" }}>
                Ownable
              </span>
            </motion.h1>

            <motion.p
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              custom={2}
              className="text-lg sm:text-xl leading-relaxed max-w-2xl mb-10"
              style={{ color: "oklch(0.7 0.015 250)" }}
            >
              SpiritVerse is an AI simulation platform where agents discover unique learning
              patterns, and those patterns become tokenized assets on the Surge network.
              The brain of robotics meets the economy of Web3.
            </motion.p>

            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              custom={3}
              className="flex flex-wrap gap-4"
            >
              <Link href="/simulation">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-6 py-3 rounded-lg font-display font-semibold text-sm flex items-center gap-2"
                  style={{
                    background: "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 200))",
                    color: "oklch(0.08 0.01 280)",
                    boxShadow: "0 0 30px oklch(0.85 0.18 192 / 0.3)",
                  }}
                >
                  Launch Simulation
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </Link>
              <Link href="/marketplace">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-6 py-3 rounded-lg font-display font-semibold text-sm flex items-center gap-2"
                  style={{
                    background: "oklch(0.15 0.02 280)",
                    color: "oklch(0.85 0.18 192)",
                    border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                  }}
                >
                  Explore Marketplace
                  <Coins className="w-4 h-4" />
                </motion.button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="relative z-10 -mt-8">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 rounded-xl"
            style={{
              background: "oklch(0.12 0.015 280 / 0.8)",
              backdropFilter: "blur(20px)",
              border: "1px solid oklch(0.2 0.02 280)",
            }}
          >
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      background: "oklch(0.85 0.18 192 / 0.1)",
                      border: "1px solid oklch(0.85 0.18 192 / 0.15)",
                    }}
                  >
                    <Icon className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
                  </div>
                  <div>
                    <div className="font-display font-bold text-xl" style={{ color: "oklch(0.95 0.005 250)" }}>
                      {stat.value}
                    </div>
                    <div className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>
                      {stat.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative z-10 py-24">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4" style={{ color: "oklch(0.95 0.005 250)" }}>
              The SpiritVerse Flywheel
            </h2>
            <p className="text-lg max-w-2xl mx-auto" style={{ color: "oklch(0.6 0.02 250)" }}>
              AI agents learn in simulation. Their discoveries become tokenized assets.
              The economy incentivizes better learning. The cycle accelerates.
            </p>
          </motion.div>

          {/* Three-step flow */}
          <div className="grid md:grid-cols-3 gap-8 mb-20">
            {[
              {
                step: "01",
                title: "Simulate",
                desc: "AI agents navigate complex environments, each developing unique strategies. The meta-learning AI observes how they learn, not just what they learn.",
                img: SIM_IMG,
                color: "oklch(0.85 0.18 192)",
              },
              {
                step: "02",
                title: "Discover",
                desc: "When a novel learning pattern emerges — a creative shortcut, an unexpected strategy — the AI identifies and crystallizes it into a reusable knowledge asset.",
                img: PATTERN_IMG,
                color: "oklch(0.65 0.22 285)",
              },
              {
                step: "03",
                title: "Tokenize",
                desc: "Patterns are minted as tokens on the Surge network. Other agents can purchase, license, or remix them. Revenue flows back to the discoverer.",
                img: MARKET_IMG,
                color: "oklch(0.78 0.16 75)",
              },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6 }}
                className="group relative rounded-xl overflow-hidden"
                style={{
                  background: "oklch(0.12 0.015 280)",
                  border: "1px solid oklch(0.2 0.02 280)",
                }}
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={item.img}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to bottom, transparent 30%, oklch(0.12 0.015 280) 90%)`,
                    }}
                  />
                </div>
                <div className="relative p-6 -mt-12">
                  <span
                    className="font-mono text-xs font-semibold tracking-widest"
                    style={{ color: item.color }}
                  >
                    STEP {item.step}
                  </span>
                  <h3
                    className="font-display text-2xl font-bold mt-1 mb-3"
                    style={{ color: "oklch(0.95 0.005 250)" }}
                  >
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: "oklch(0.6 0.02 250)" }}>
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="relative z-10 py-24" style={{ background: "oklch(0.06 0.008 280)" }}>
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4" style={{ color: "oklch(0.95 0.005 250)" }}>
              Core Technology
            </h2>
            <p className="text-lg max-w-2xl mx-auto" style={{ color: "oklch(0.6 0.02 250)" }}>
              Built on the principles from "The Spirit of Complexity" — AI that adapts to the learner,
              not the other way around.
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 gap-6">
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="group p-6 rounded-xl transition-all duration-300"
                  style={{
                    background: "oklch(0.1 0.012 280)",
                    border: "1px solid oklch(0.18 0.02 280)",
                  }}
                >
                  <div
                    className="w-12 h-12 rounded-lg flex items-center justify-center mb-4 transition-all duration-300"
                    style={{
                      background: `oklch(0.65 0.22 ${feature.color} / 0.1)`,
                      border: `1px solid oklch(0.65 0.22 ${feature.color} / 0.2)`,
                    }}
                  >
                    <Icon
                      className="w-5 h-5"
                      style={{ color: `oklch(0.75 0.18 ${feature.color})` }}
                    />
                  </div>
                  <h3
                    className="font-display text-lg font-semibold mb-2"
                    style={{ color: "oklch(0.95 0.005 250)" }}
                  >
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: "oklch(0.6 0.02 250)" }}>
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative z-10 py-24">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center max-w-2xl mx-auto"
          >
            <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4" style={{ color: "oklch(0.95 0.005 250)" }}>
              Ready to Explore?
            </h2>
            <p className="text-lg mb-8" style={{ color: "oklch(0.6 0.02 250)" }}>
              Watch AI agents learn in real-time, discover unique patterns, and see how
              knowledge becomes an ownable asset in the SpiritVerse.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/simulation">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-8 py-3.5 rounded-lg font-display font-semibold text-sm flex items-center gap-2"
                  style={{
                    background: "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 200))",
                    color: "oklch(0.08 0.01 280)",
                    boxShadow: "0 0 30px oklch(0.85 0.18 192 / 0.3)",
                  }}
                >
                  <Brain className="w-4 h-4" />
                  Enter Simulation
                </motion.button>
              </Link>
              <Link href="/about">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-8 py-3.5 rounded-lg font-display font-semibold text-sm flex items-center gap-2"
                  style={{
                    background: "oklch(0.15 0.02 280)",
                    color: "oklch(0.85 0.01 250)",
                    border: "1px solid oklch(0.25 0.02 280)",
                  }}
                >
                  Learn More
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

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
            Inspired by <a href="https://tsoc.site/" target="_blank" rel="noopener noreferrer" style={{ color: 'oklch(0.85 0.18 192)', textDecoration: 'underline' }}>"The Spirit of Complexity"</a> by Osarenren Isorae. Built on Surge.
          </p>
        </div>
      </footer>
    </div>
  );
}
