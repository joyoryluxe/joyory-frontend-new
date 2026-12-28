import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { Sparkles, RefreshCw, ShieldCheck, Wand2, Gift } from "lucide-react";
import joyoryLogo from "../assets/Logo.png";

const MaintenancePage = () => {
  useEffect(() => {
    document.title = "Joyory — Scheduled Maintenance";
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = "noindex, nofollow";
  }, []);

  const features = [
    {
      icon: ShieldCheck,
      title: "100% Authentic Brands",
      desc: "Curated skincare & makeup",
    },
    {
      icon: Wand2,
      title: "AI Shade & Try-On",
      desc: "Personalized beauty matches",
    },
    {
      icon: Gift,
      title: "Joy Points & Offers",
      desc: "Rewards on every order",
    },
  ];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #f5f9fd 0%, #eaf2fa 50%, #f7faff 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        fontFamily: "'DM Sans', 'Montserrat', sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Animated ambient Joyory-blue orbs */}
      <motion.div
        animate={{
          y: [0, -24, 0],
          x: [0, 14, 0],
          scale: [1, 1.06, 1],
        }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "absolute",
          top: "-120px",
          right: "-100px",
          width: "380px",
          height: "380px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(18,72,116,0.16) 0%, rgba(18,72,116,0) 70%)",
          pointerEvents: "none",
        }}
      />
      <motion.div
        animate={{
          y: [0, 22, 0],
          x: [0, -16, 0],
          scale: [1, 1.08, 1],
        }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "absolute",
          bottom: "-140px",
          left: "-120px",
          width: "420px",
          height: "420px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(30,96,145,0.14) 0%, rgba(30,96,145,0) 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Main Glass Card */}
      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        style={{
          maxWidth: "680px",
          width: "100%",
          background: "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          borderRadius: "28px",
          border: "1px solid rgba(18, 72, 116, 0.1)",
          boxShadow: "0 24px 64px rgba(18, 72, 116, 0.1)",
          padding: "48px 36px",
          textAlign: "center",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Joyory Logo */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          style={{ marginBottom: "22px" }}
        >
          <img
            src={joyoryLogo}
            alt="Joyory"
            style={{
              height: "48px",
              width: "auto",
              objectFit: "contain",
            }}
          />
        </motion.div>

        {/* Status Pill */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.45 }}
          style={{ marginBottom: "22px" }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 18px",
              borderRadius: "999px",
              background: "#e9f2fa",
              color: "#124874",
              fontSize: "13px",
              fontWeight: 600,
              letterSpacing: "0.4px",
              border: "1px solid rgba(18, 72, 116, 0.12)",
            }}
          >
            <motion.span
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
              style={{ display: "inline-flex" }}
            >
              <Sparkles size={15} />
            </motion.span>
            Scheduled Beauty Upgrade in Progress
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.5 }}
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: "clamp(28px, 4vw, 40px)",
            fontWeight: 700,
            color: "#0f2537",
            lineHeight: 1.2,
            marginBottom: "14px",
          }}
        >
          Something Beautiful Is Being Refreshed
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.36, duration: 0.5 }}
          style={{
            fontSize: "16px",
            color: "#4b5b6b",
            lineHeight: 1.65,
            maxWidth: "510px",
            margin: "0 auto 24px",
          }}
        >
          We&apos;re currently upgrading our store to bring you a faster, smoother beauty shopping experience. Thank you for your patience — we&apos;ll be back online shortly!
        </motion.p>

        {/* Animated Shimmer Progress Bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.42, duration: 0.5 }}
          style={{
            maxWidth: "340px",
            height: "6px",
            margin: "0 auto 30px",
            borderRadius: "999px",
            background: "#e3edf6",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <motion.div
            animate={{ x: ["-100%", "220%"] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            style={{
              width: "45%",
              height: "100%",
              borderRadius: "999px",
              background: "linear-gradient(90deg, #124874 0%, #2a7bb8 50%, #124874 100%)",
            }}
          />
        </motion.div>

        {/* Feature Highlights */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "12px",
            marginBottom: "30px",
            textAlign: "left",
          }}
        >
          {features.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45 + idx * 0.08, duration: 0.45 }}
                whileHover={{ y: -4, boxShadow: "0 12px 24px rgba(18, 72, 116, 0.08)" }}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2ecf5",
                  borderRadius: "16px",
                  padding: "16px",
                  transition: "border-color 0.2s ease",
                }}
              >
                <Icon size={19} color="#124874" style={{ marginBottom: "8px" }} />
                <div style={{ fontSize: "13px", fontWeight: 600, color: "#0f2537" }}>
                  {item.title}
                </div>
                <div style={{ fontSize: "12px", color: "#5e6f80", marginTop: "3px" }}>
                  {item.desc}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Refresh Button */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.45 }}
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => window.location.reload()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "12px 26px",
              borderRadius: "999px",
              border: "none",
              background: "linear-gradient(135deg, #124874 0%, #1e6091 100%)",
              color: "#ffffff",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
              boxShadow: "0 10px 24px rgba(18, 72, 116, 0.22)",
            }}
          >
            <RefreshCw size={15} />
            Check if we&apos;re back online
          </motion.button>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default MaintenancePage;
