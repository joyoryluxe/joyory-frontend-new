import React, { useEffect } from "react";
import { FaInstagram, FaFacebookF, FaLinkedinIn } from "react-icons/fa";
import logo from "../assets/Logo.png";
import "../styles/Maintenance.css";

const SOCIAL_LINKS = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/joyory_luxe/",
    icon: <FaInstagram aria-hidden="true" />,
  },
  {
    label: "Facebook",
    href: "https://www.facebook.com/61578381750346/?locale=en_GB",
    icon: <FaFacebookF aria-hidden="true" />,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/joyory-luxe-pvt-ltd",
    icon: <FaLinkedinIn aria-hidden="true" />,
  },
];

export default function Maintenance() {
  const year = new Date().getFullYear();

  useEffect(() => {
    document.title = "Joyory — Under Maintenance";
  }, []);

  return (
    <main className="jm-root" role="main">
      <div className="jm-orb jm-orb--one" aria-hidden="true" />
      <div className="jm-orb jm-orb--two" aria-hidden="true" />

      <section className="jm-card" aria-labelledby="maintenance-heading">
        <div className="jm-logoWrap">
          <img src={logo} alt="Joyory" className="jm-logo" />
        </div>

        <div className="jm-badge" role="status">
          <span className="jm-dot" aria-hidden="true" />
          Under Maintenance
        </div>

        <h1 id="maintenance-heading" className="jm-title">
          We&apos;ll Be Back Shortly
        </h1>

        <p className="jm-subtitle">
          We&apos;re currently performing scheduled maintenance to make your
          Joyory beauty experience even better. Thank you for your patience —
          we&apos;ll be live again soon.
        </p>

        <div className="jm-loaderTrack" aria-hidden="true">
          <div className="jm-loaderBar" />
        </div>

        <p className="jm-contact">
          Need assistance? Reach us at{" "}
          <a href="mailto:hello@joyory.com" className="jm-contactLink">
            hello@joyory.com
          </a>
        </p>

        <div className="jm-social" aria-label="Joyory social media">
          {SOCIAL_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="jm-socialBtn"
              aria-label={`Joyory on ${item.label}`}
              title={item.label}
            >
              {item.icon}
            </a>
          ))}
        </div>

        <div className="jm-divider" />

        <p className="jm-footer">© {year} Joyory. All rights reserved.</p>
      </section>
    </main>
  );
}

