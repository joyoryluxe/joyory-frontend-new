// src/component/Home.jsx
import { useContext, useEffect } from "react";
import { UserContext } from "../context/UserContext";
import Header from "../components/common/Header";
import Footer from "../components/common/Footer";
import TopCategories from "../components/sections/home/TopCategories";
import ProductPramonation from "../components/sections/home/ProductPromotion";
import Allsaleproduct from "./AllSaleProduct";
import BestSellers from "../components/sections/home/BestSellers";
import Foryou from "../components/sections/home/ForYou";
import BrandsSlider from "../components/sections/home/BrandsSlider";
import HeroSlider from "../components/sections/home/HeroSlider";
import HomeHero from "../components/sections/home/HomeHero";
import OffersSlider from "../components/sections/home/OffersSlider";
import Chatbot from "../components/common/Chatbot";
import SkinTypes from "../components/sections/home/SkinTypes";
import VideoSlider from "../components/sections/home/VideoSlider";
import Virtualtryonhome from "../components/sections/home/VirtualTryOnHome";
import BannerSlider from "../components/sections/home/BannerSlider";
import Build from "../components/sections/home/Build";
import Certificate from "../components/sections/home/Certificate";
import SectionSkeleton from "../components/common/SectionSkeleton";
import SEOMeta from "../components/common/SEOMeta";

function Home() {
  const { user, guestLogin, loading: authLoading } = useContext(UserContext);

  // Guest login handling
  useEffect(() => {
    if (!user && !authLoading) {
      guestLogin();
    }
  }, [user, guestLogin, authLoading]);

  // Scroll to top
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  // The auth check reads local storage, so this lasts a moment at most.
  // Show the header and a hero-shaped placeholder (matching the boot
  // skeleton in index.html) instead of a full-screen loader.
  if (authLoading) {
    return (
      <>
        <Header />
        <div style={{ padding: "24px clamp(12px, 3.9vw, 56px)" }}>
          <SectionSkeleton size="hero" variant="banner" label="Loading the homepage" />
        </div>
      </>
    );
  }

  return (
    <>
      <SEOMeta type="home" />
      <h1 style={{ display: "none" }}>Joyory - India's Premium Beauty & Cosmetics Store</h1>
      <Header />

      <HomeHero />
      <TopCategories />
      {/* Admin-managed campaign banners (Media in admin), now below the fold */}
      <HeroSlider />
      <OffersSlider />
      <Virtualtryonhome type="Mainvirtualtryon" />
      <Foryou />

      <ProductPramonation />
      <BestSellers />
      <BannerSlider />
      <SkinTypes />
      <Build />
      <Certificate />

      {/* <div>
        <Chatbot />
      </div> */}

      <Footer />
    </>
  );
}

export default Home;




