import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import Footer from "../components/common/Footer";
import Header from "../components/common/Header";
import "../styles/ShadeFindShadeTone.css"; // We will create this file below

export default function UndertoneSlider() {
  const [undertones, setUndertones] = useState([]);
  const [selectedUndertone, setSelectedUndertone] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const shade = location.state?.shade;
  const toneKey = shade?.key || "";

  useEffect(() => {
    const fetchUndertones = async () => {
      if (!toneKey) return;
      try {
        const res = await fetch(
          `https://beauty.joyory.com/api/user/shadefinder/undertones?toneKey=${toneKey}`
        );
        const data = await res.json();
        if (data.success && Array.isArray(data.undertones)) {
          setUndertones(data.undertones);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchUndertones();
  }, [toneKey]);

  const handleNext = async () => {
    if (!selectedUndertone) return;
    try {
      const res = await fetch(
        `https://beauty.joyory.com/api/user/shadefinder/families?toneKey=${toneKey}&undertoneKey=${selectedUndertone}`
      );
      const data = await res.json();
      navigate("/shadetone", {
        state: {
          shade,
          undertoneKey: selectedUndertone,
          families: data.families || [],
        },
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleBack = () => navigate(-1);

  // Helper to get bar colors based on undertone name
  const getBarColor = (name) => {
    const n = name.toLowerCase();
    if (n.includes("warm")) return "#E59E84"; // Terracotta
    if (n.includes("neutral")) return "#CCD9D7"; // Sage
    if (n.includes("cool")) return "#D4C1F4"; // Lavender
    return "#ddd";
  };

  // Helper to get description based on undertone name
  const getUndertoneDescription = (name) => {
    if (!name) return "On the pink, red and blue side";
    const n = name.toLowerCase();
    if (n.includes("cool")) {
      return "My veins appear blue or purple || silver & platinum jewelry look best on me.";
    }
    if (n.includes("neutral")) {
      return "My veins appear blue-green || all shades of jewelry look good on me.";
    }
    if (n.includes("warm")) {
      return "My veins appear green || yellow gold jewelry looks best on me";
    }
    return "On the pink, red and blue side";
  };

  return (
    <div className="undertone-page-wrapper">
      <Header />

      <main className="container undertone-main-content">
        <div className="undertone-header mt-2 mt-md-5 pt-1 pt-md-4">
          <h1 className="display-4 display-md-6 fw-normal undertone-title page-title-main-name mt-2">What’s Your Undertone</h1>
          <p className="text-muted undertone-subtitle page-title-main-name">
            Choose the group that best represents your skin tone.
          </p>
        </div>

        {undertones.length === 0 ? (
          <div className="text-center py-5">Loading undertones...</div>
        ) : (
          <div className="row g-4 mt-lg-5 mt-3 justify-content-center page-title-main-name">
            {undertones.map((tone) => (
              <div key={tone._id} className="col-6 col-md-3">
                <div
                  className={`undertone-card ${selectedUndertone === tone.key ? "active" : ""}`}
                  onClick={() => setSelectedUndertone(tone.key)}
                >
                  {/* Top Color Bar */}
                  <div
                    className="undertone-bar"
                    style={{ backgroundColor: getBarColor(tone.name) }}
                  ></div>

                  <div className="card-body-custom d-flex align-items-start mt-3">
                    {/* Custom Radio Circle */}
                    <div className={`custom-radio-circle me-3 ${selectedUndertone === tone.key ? "selected" : ""}`}>
                      {selectedUndertone === tone.key && <div className="inner-dot"></div>}
                    </div>

                    <div>
                      <h3 className="h4 fw-normal mb-1 text-capitalize">{tone.name}</h3>
                      <p className="text-muted small undertone-desc">
                        {getUndertoneDescription(tone.name)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="d-flex justify-content-between align-items-center mt-4 mt-md-5 undertone-actions position-relative">
          <button className="btn btn-previous btn-for-shadetones" onClick={handleBack}>
            <span className="me-2">←</span> Previous
          </button>
          <button
            className="btn-next-black btn-for-back-buttons"
            disabled={!selectedUndertone}
            onClick={handleNext}
          >
            Next <span className="ms-2">→</span>
          </button>
        </div>
      </main>

      {/* Wavy Background at the bottom */}
      {/* <div className="wavy-footer-bg">
        <svg viewBox="0 0 1440 320" xmlns="http://www.w3.org/2000/svg">
          <path 
            fill="#D6E3E9" 
            fillOpacity="1" 
            d="M0,224L80,202.7C160,181,320,139,480,144C640,149,800,203,960,213.3C1120,224,1280,192,1360,176L1440,160L1440,320L1360,320C1280,320,1120,320,960,320C800,320,640,320,480,320C320,320,160,320,80,320L0,320Z"
          ></path>
        </svg>
      </div> */}

      {/* <Footer /> */}
    </div>
  );
}