import { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { PRODUCT_REDIRECTS } from "./data/urlRedirects";
import ScrollToTop from "./components/common/ScrollToTop";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { UserProvider } from "./context/UserContext";
import ProtectedRoute from "./components/common/ProtectedRoute";
import CartProvider from "./context/CartContext";
import { WishlistProvider } from "./context/WishlistContext";
import Home from "./pages/Home";
import Signup from "./pages/Signup";
import PhoneAuth from "./pages/PhoneAuth";
import ForgotPassword from "./pages/ForgotPassword";
import Otp from "./pages/Otp";
import ResetPassword from "./pages/ResetPassword";
import VerifyOtp from "./pages/VerifyOtp";
import TopCategories from "./components/sections/home/TopCategories";
import ProductPage from "./pages/ProductPage";
import ProductDetail from "./pages/ProductDetail";
import BestSellers from "./components/sections/home/BestSellers";
import Foryou from "./components/sections/home/ForYou";
import Blog from "./pages/Blog";
import BlogDetails from "./pages/BlogDetails";
import Wishlist from "./pages/Wishlist";
import AddressSelection from "./pages/AddressSelection";
import PaymentPage from "./pages/PaymentPage";
import Wallet from "./pages/Wallet";
import Myorders from "./pages/MyOrders";
import OffersSlider from "./components/sections/home/OffersSlider";
import BrandsSlider from "./components/sections/home/BrandsSlider";
import BrandPage from "./pages/BrandPage";
import PromotionProductsPage from "./pages/PromotionProductsPage";
import Aboutus from "./pages/AboutUs";
import VideoSlider from "./components/sections/home/VideoSlider";
import FoundationShadeFinder from "./pages/FoundationShadeFinder";
import Shadefinder from "./pages/ShadeFinder";
import Shadefinderundertone from "./pages/ShadeFinderUndertone";
import Shadetone from "./pages/ShadeTone";
import Foundation from "./pages/Foundation";
import Virtualtryon from "./pages/VirtualTryOn";
import VtoProducts from "./pages/VtoProducts";
import Recommendations from "./pages/Recommendations";
import Skintypes from "./components/sections/home/SkinTypes";
import Allsaleproduct from "./pages/AllSaleProduct";
import Referral from "./pages/Referral";
import Sidebarcomon from "./components/common/SidebarCommon";
import Gifting from "./pages/Gifting";
import RecommendationSlider from "./components/common/RecommendationSlider";
import MyGiftCard from "./pages/MyGiftCard";
import Giftcardinnersection from "./pages/Giftcardinnersection";
import Addtocard from "./components/common/AddToCard";
import Ordersuccess from "./pages/OrderSuccess";
import TrackOrder from "./pages/TrackOrder";
import Affiliate from "./pages/Affiliate";

// Protected Pages
import Useraccount from "./pages/UserAccount";
import CartPage from "./pages/CartPage";
import CancelOrder from "./pages/CancelOrder";
import PaymentProcess from "./pages/PaymentProcess";
import ShopProduct from "./pages/ShopProduct";
import OrderDetails from "./pages/OrderDetails";
import OrderTrack from "./pages/OrderTrack";
import Chatbot from "./components/common/Chatbot";
import Virtualtryonhome from "./components/sections/home/VirtualTryOnHome";
import Help from "./pages/Help";
import AffiliateSignup from "./pages/AffiliateSignup";
import Affiliatelogin from "./pages/AffiliateLogin";
import Affiliatedashboard from "./pages/AffiliateDashboard";
import VariantOverlay from "./components/common/VariantOverlay";
import SearchPage from "./pages/SearchPage";
import Returnreplace from "./pages/ReturnReplace";
import ReturnReplaceDetails from "./pages/ReturnReplaceDetails";
import Mainvirtualtryon from "./pages/MainVirtualTryOn";
import DiscountProductsPage from "./pages/DiscountProductsPage";
import HeaderSearchbar from "./components/common/HeaderSearchbar";
import Bannerslider from "./components/sections/home/BannerSlider";
import ProductDetailDescription from "./components/sections/product/ProductDetailDescription";
import ProductDetailsHero from "./components/sections/product/ProductDetailsHero";
import CustomerReviews from "./components/common/CustomerReviews";
import HeaderCategories from "./components/common/HeaderCategories";
import Build from "./components/sections/home/Build";
import Certificate from "./components/sections/home/Certificate";
import Mobileheaderview from "./components/common/MobileHeaderView";
import CategoryLandingPage from "./pages/CategoryLandingPage";
import Offerlanding from "./pages/OfferLanding";
import Foryoulanding from "./pages/ForYouLanding";
import AiBeautyLab from "./pages/AiBeautyLab";
// import SkinDiagnosis from "./pages/SkinDiagnosis";
// import AddressSection from "./component/AddressSection";
import AddressSections from "./pages/AddressSections";
import PageNotFound from "./pages/PageNotFound";
import ComingSoon from "./pages/ComingSoon";
import BeautyConcierge from "./pages/BeautyConcierge";
import IngredientCompatibility from "./pages/IngredientCompatibility";
import IngredientDetail from "./pages/IngredientDetail";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import RoutineBuilder from "./pages/RoutineBuilder";
import MetaPixelTracker from "./components/common/MetaPixelTracker";
import RouteSeo from "./components/common/RouteSeo";
import ReturnPathTracker from "./components/common/ReturnPathTracker";
import DiscountPopup from "./components/common/DiscountPopup";
import CartDrawer from "./components/common/CartDrawer";

import CookieConsentBanner from "./components/common/CookieConsentBanner";
import Maintenance from "./pages/Maintenance";
import { getBackendUrl } from "./api/axios";

function App() {
  // null = checking backend, true = Maintenance page, false = Joyory live website
  const [maintenanceMode, setMaintenanceMode] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const checkMaintenanceStatus = async () => {
      try {
        const res = await fetch(
          `${getBackendUrl()}/api/store/maintenance-status?_t=${Date.now()}`,
          { cache: "no-store", signal: controller.signal }
        );
        if (!res.ok) throw new Error("Failed to fetch status");
        const data = await res.json();
        if (isMounted) setMaintenanceMode(Boolean(data?.maintenanceMode));
      } catch {
        // Ignore cleanup aborts (e.g. React StrictMode); fail open on real errors/timeouts
        if (isMounted) setMaintenanceMode(false);
      } finally {
        clearTimeout(timeoutId);
      }
    };

    checkMaintenanceStatus();
    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);
  useEffect(() => {
    let isDown = false;
    let startX;
    let scrollLeft;
    let moved = false;
    let activeContainer = null;

    const handleMouseDown = (e) => {
      const container = e.target.closest('.cat-wrap');
      if (!container) return;

      isDown = true;
      activeContainer = container;
      startX = e.pageX - container.offsetLeft;
      scrollLeft = container.scrollLeft;
      moved = false;

      // Temporarily disable smooth scroll behavior to track drag responsively
      container.style.scrollBehavior = 'auto';
      container.style.cursor = 'grabbing';
      container.style.userSelect = 'none';
    };

    const handleMouseMove = (e) => {
      if (!isDown || !activeContainer) return;
      const x = e.pageX - activeContainer.offsetLeft;
      const walk = (x - startX);
      if (Math.abs(walk) > 5) {
        moved = true;
        activeContainer.scrollLeft = scrollLeft - walk;
      }
    };

    const handleMouseUp = () => {
      if (activeContainer) {
        activeContainer.style.scrollBehavior = 'smooth';
        activeContainer.style.cursor = '';
        activeContainer.style.userSelect = '';
      }
      isDown = false;
    };

    const handleMouseLeave = () => {
      if (activeContainer) {
        activeContainer.style.scrollBehavior = 'smooth';
        activeContainer.style.cursor = '';
        activeContainer.style.userSelect = '';
      }
      isDown = false;
    };

    const handleClickCapture = (e) => {
      if (moved && activeContainer && e.target.closest('.cat-wrap') === activeContainer) {
        e.stopPropagation();
        e.preventDefault();
        moved = false;
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('click', handleClickCapture, true);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('click', handleClickCapture, true);
    };
  }, []);

  if (maintenanceMode === null) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#fafcfd",
        }}
        aria-label="Loading Joyory"
      >
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            border: "3px solid rgba(0, 119, 182, 0.16)",
            borderTopColor: "#0077b6",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (maintenanceMode) {
    return <Maintenance />;
  }

  return (
    <UserProvider>
      <Router>
        <ScrollToTop />
        <RouteSeo />
        <ReturnPathTracker />
        <MetaPixelTracker />
        <CookieConsentBanner />
        <CartProvider>
          <WishlistProvider>
            <ToastContainer position="top-right" autoClose={3000} />
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Home />} />
              <Route path="/signup" element={<PhoneAuth />} />
              <Route path="/login" element={<PhoneAuth />} />
              <Route path="/otp" element={<Otp />} />
              <Route path="/forgotpassword" element={<ForgotPassword />} />
              <Route path="/resetpassword" element={<ResetPassword />} />
              <Route path="/verifyotp" element={<VerifyOtp />} />
              <Route path="/topcategories" element={<TopCategories />} />

              {/* 301 Permanent Redirects (Client-side Navigation Fallback) */}
              <Route path="/Signup" element={<Navigate to="/signup" replace />} />
              <Route path="/categories/skin-moisturizer" element={<Navigate to="/category/skin/skin-moisturizer" replace />} />
              <Route path="/Products/category/skin-mask" element={<Navigate to="/category/skin/skin-mask" replace />} />
              <Route path="/products/category/skin-mask" element={<Navigate to="/category/skin/skin-mask" replace />} />
              <Route path="/categories/eyes" element={<Navigate to="/category/makeup/eyes" replace />} />
              <Route path="/categories/skin-serums-and-essences-serum" element={<Navigate to="/category/skin/skin-serums-and-essences" replace />} />
              <Route path="/About-us" element={<Navigate to="/aboutus" replace />} />
              <Route path="/about-us" element={<Navigate to="/aboutus" replace />} />
              <Route path="/product/forever-matte-lipstick-cherry-love-56-g-lakme-makeup" element={<Navigate to="/category/makeup/lips" replace />} />
              <Route path="/product/beyond-matte-lip-liquid-brown-souvenir-24-ml-lakme-makeup" element={<Navigate to="/category/makeup/lips" replace />} />
              <Route path="/Allsaleproduct" element={<Navigate to="/all-sale-products" replace />} />
              <Route path="/Virtualtryonhome" element={<Navigate to="/virtual-try-on-home" replace />} />
              {Object.entries(PRODUCT_REDIRECTS).map(([oldPath, newPath]) => (
                <Route key={oldPath} path={oldPath} element={<Navigate to={newPath} replace />} />
              ))}

              {/* Category & Product Routes */}
              <Route path="/category/*" element={<ProductPage />} />
              <Route path="/Products/category" element={<ProductPage />} />
              <Route path="/products/category" element={<ProductPage />} />
              <Route path="/Products/category/:slug" element={<ProductPage />} />
              <Route path="/products/category/:slug" element={<ProductPage />} />
              <Route path="/products" element={<ProductPage />} />
              <Route path="/Products" element={<ProductPage />} />
              <Route path="/products/:filter?" element={<ProductPage />} />

              <Route path="/products/skintype/:slug" element={<ProductPage />} />
              <Route path="/products/ingredients/*" element={<ProductPage />} />
              <Route path="/products/Skintype/*" element={<ProductPage />} />
              <Route path="/product/:slug" element={<ProductDetail />} />
              <Route path="/bestsellers" element={<BestSellers />} />
              <Route path="/blog/:slug" element={<BlogDetails />} />
              <Route path="/Blog" element={<Blog />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/OffersSlider" element={<OffersSlider />} />
              <Route path="/BrandsSlider" element={<BrandsSlider />} />
              <Route path="/brand/:brandSlug" element={<BrandPage />} />
              <Route path="/promotion/:slug" element={<PromotionProductsPage />} />
              <Route path="/promotions/:slug" element={<PromotionProductsPage />} />
              <Route path="/Products/promotion/:slug" element={<ProductPage />} />
              <Route path="/Products/:slug" element={<ProductPage />} />

              {/* About Us Routes */}
              <Route path="/Aboutus" element={<Aboutus />} />
              <Route path="/aboutus" element={<Aboutus />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy-policy" element={<Privacy />} />
              <Route path="/VideoSlider" element={<VideoSlider />} />

              {/* Shade Finder Routes */}
              <Route path="/FoundationShadeFinder" element={<FoundationShadeFinder />} />
              <Route path="/foundation-shade-finder" element={<FoundationShadeFinder />} />
              <Route path="/shadefinder" element={<Shadefinder />} />
              <Route path="/shade-finder" element={<Shadefinder />} />
              <Route path="/Shadefinderundertone" element={<Shadefinderundertone />} />
              <Route path="/Shadetone" element={<Shadetone />} />
              <Route path="/Foundation" element={<Foundation />} />

              {/* Virtual Try-On Routes */}
              <Route path="/Mainvirtualtryon" element={<Mainvirtualtryon />} />
              <Route path="/mainvirtualtryon" element={<Mainvirtualtryon />} />
              <Route path="/main-virtual-try-on" element={<Mainvirtualtryon />} />
              <Route path="/Virtualtryon" element={<Virtualtryon />} />
              <Route path="/virtualtryon" element={<Virtualtryon />} />
              <Route path="/virtual-try-on" element={<Virtualtryon />} />
              <Route path="/virtual-try-on-home" element={<Virtualtryonhome />} />
              <Route path="/vto-products" element={<VtoProducts />} />

              {/* Recommendations & Sales */}
              <Route path="/Recommendations" element={<Recommendations />} />
              <Route path="/recommendations" element={<Recommendations />} />
              <Route path="/Skintypes" element={<Skintypes />} />
              <Route path="/productpage/:slug" element={<PromotionProductsPage />} />
              <Route path="/all-sale-products" element={<Allsaleproduct />} />
              <Route path="/Referral" element={<Referral />} />
              <Route path="/Sidebarcomon" element={<Sidebarcomon />} />
              <Route path="/Gifting" element={<Gifting />} />
              <Route path="/RecommendationSlider" element={<RecommendationSlider />} />
              <Route path="/Giftcardinnersection/:id" element={<Giftcardinnersection />} />
              <Route path="/Giftcardinnersection" element={<Giftcardinnersection />} />

              {/* Cart & Wishlist Routes */}
              <Route path="/CartPage" element={<CartPage />} />
              <Route path="/cartpage" element={<CartPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/Wishlist" element={<Wishlist />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/Addtocard" element={<Addtocard />} />
              <Route path="/Wallet" element={<Wallet />} />
              <Route path="/AddressSections" element={<AddressSections />} />
              <Route path="/AddressSelection" element={<AddressSelection />} />
              <Route path="/PaymentPage" element={<PaymentPage />} />
              <Route path="/PaymentProcess" element={<PaymentProcess />} />

              {/* User Account & Orders Routes */}
              <Route path="/Useraccount" element={<Useraccount />} />
              <Route path="/useraccount" element={<Useraccount />} />
              <Route path="/profile" element={<Useraccount />} />
              <Route path="/account" element={<Useraccount />} />
              <Route path="/Myorders" element={<Myorders />} />
              <Route path="/myorders" element={<Myorders />} />
              <Route path="/orders" element={<Myorders />} />
              <Route path="/my-orders" element={<Myorders />} />
              <Route path="/Ordersuccess/:orderId" element={<Ordersuccess />} />
              <Route path="/Ordersuccess" element={<Ordersuccess />} />
              <Route path="/ordersuccess/:orderId" element={<Ordersuccess />} />
              <Route path="/ordersuccess" element={<Ordersuccess />} />
              <Route path="/TrackOrder" element={<TrackOrder />} />
              <Route path="/CancelOrder/:orderId" element={<CancelOrder />} />
              <Route path="/ShopProduct" element={<ShopProduct />} />
              <Route path="/order-details/:shipmentId" element={<OrderDetails />} />
              <Route path="/orderTrack/:awb" element={<OrderTrack />} />

              {/* AI & Chatbot */}
              <Route path="/Chatbot" element={<Chatbot />} />
              <Route path="/Help" element={<Help />} />
              <Route path="/help" element={<Help />} />
              <Route path="/Help/category/:categoryId" element={<Help />} />
              <Route path="/help/category/:categoryId" element={<Help />} />

              {/* Affiliate Routes */}
              <Route path="/affiliate" element={<Affiliate />} />
              <Route path="/Affiliatesignup" element={<AffiliateSignup />} />
              <Route path="/affiliatesignup" element={<AffiliateSignup />} />
              <Route path="/affiliate-signup" element={<AffiliateSignup />} />
              <Route path="/Affiliatelogin" element={<Affiliatelogin />} />
              <Route path="/affiliatelogin" element={<Affiliatelogin />} />
              <Route path="/affiliate-login" element={<Affiliatelogin />} />
              <Route path="/Affiliatedashboard" element={<Affiliatedashboard />} />
              <Route path="/affiliatedashboard" element={<Affiliatedashboard />} />
              <Route path="/affiliate-dashboard" element={<Affiliatedashboard />} />

              {/* Returns & Replacements */}
              <Route path="/VariantOverlay" element={<VariantOverlay />} />
              <Route path="/returnreplace" element={<Returnreplace />} />
              <Route path="/return-policy" element={<Returnreplace />} />
              <Route path="/returns" element={<Returnreplace />} />
              <Route path="/ReturnReplaceDetails/:shipmentId/:returnId" element={<ReturnReplaceDetails />} />

              <Route path="/DiscountProductsPage" element={<DiscountProductsPage />} />
              <Route path="/HeaderSearchbar" element={<HeaderSearchbar />} />
              <Route path="/Bannerslider" element={<Bannerslider />} />
              <Route path="/ProductDetailDescription" element={<ProductDetailDescription />} />
              <Route path="/ProductDetailsHero" element={<ProductDetailsHero />} />
              <Route path="/CustomerReviews" element={<CustomerReviews />} />
              <Route path="/HeaderCategories" element={<HeaderCategories />} />
              <Route path="/Build" element={<Build />} />
              <Route path="/Certificate" element={<Certificate />} />
              <Route path="/Mobileheaderview" element={<Mobileheaderview />} />
              <Route path="/category/:slug" element={<CategoryLandingPage />} />
              <Route path="/Offerlanding" element={<Offerlanding />} />
              <Route path="/offerlanding" element={<Offerlanding />} />
              <Route path="/offers" element={<Offerlanding />} />

              {/* For You / Beauty Quiz Routes */}
              <Route path="/Foryoulanding" element={<Foryoulanding />} />
              <Route path="/foryoulanding" element={<Foryoulanding />} />
              <Route path="/foryou" element={<Foryou />} />
              <Route path="/quiz" element={<Foryoulanding />} />
              <Route path="/beauty-quiz" element={<Foryoulanding />} />

              {/* AI Beauty Lab & Routine Routes */}
              <Route path="/ai-beauty-lab" element={<AiBeautyLab />} />
              {/* <Route path="/skin-diagnosis" element={<SkinDiagnosis />} /> */}
              <Route path="/routines" element={<RoutineBuilder />} />
              <Route path="/routines/:shareToken" element={<RoutineBuilder />} />
              <Route path="/routine-builder" element={<RoutineBuilder />} />
              <Route path="/skincare-routine-builder" element={<RoutineBuilder />} />
              <Route path="/ingredient-compatibility" element={<IngredientCompatibility />} />
              <Route path="/ingredient/:name" element={<IngredientDetail />} />
              <Route path="/coming-soon" element={<ComingSoon />} />

              {/* Protected Routes */}
              <Route
                path="/MyGiftCard"
                element={
                  <ProtectedRoute allowGuest={false}>
                    <MyGiftCard />
                  </ProtectedRoute>
                }
              />

              {/* 404 & Catch-All Fallback Routes */}
              <Route path="/404" element={<PageNotFound />} />
              <Route path="*" element={<PageNotFound />} />
            </Routes>

            {/* ── AI Beauty Concierge (global floating widget) ── */}
            <CartDrawer />
            <BeautyConcierge />
            <DiscountPopup />
          </WishlistProvider>
        </CartProvider>
      </Router>
    </UserProvider>
  );
}

export default App;