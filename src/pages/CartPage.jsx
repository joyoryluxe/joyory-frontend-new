import ProductCardCartButton from "../components/common/ProductCardCartButton";
import React, { useEffect, useState, useContext, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { useNavigate, useLocation } from "react-router-dom";
import Header from "../components/common/Header";
import Footer from "../components/common/Footer";
import "../styles/CartPage.css";
import "../styles/ForYou.css";
import "../App.css";
import "../styles/Foundation.css";
import { CartContext } from "../context/CartContext";
import { WishlistContext } from "../context/WishlistContext";
import { FaTimes, FaHeart, FaRegHeart, FaChevronDown, FaCheck } from "react-icons/fa";
import { Modal, Button, Alert } from "react-bootstrap";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import applyGif from "../assets/Apply.gif";
import axios from "axios";
import { UserContext } from "../context/UserContext.jsx";
import bagIcon from "../assets/bag.svg";
import SliderNavButtons from "../components/common/SliderNavButtons";
import useSwiperNav from "../hooks/useSwiperNav";

const API_BASE = "https://beauty.joyory.com/api/user/cart";
const INITIATE_ORDER_API = `${API_BASE}/order/initiate`;
const RECOMMENDATIONS_API = "https://beauty.joyory.com/api/user/recommendations/cart";
const WISHLIST_CACHE_KEY = "guestWishlist";

// ─── Variant helpers (same as Foryou.jsx) ────────────────────────────────────
const getSku = (v) => v?.sku || v?.variantSku || `sku-${v?._id || "default"}`;

const isValidHexColor = (hex) => {
  if (!hex || typeof hex !== "string") return false;
  return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(hex.trim());
};

const getVariantDisplayText = (variant) =>
  (
    variant?.shadeName ||
    variant?.name ||
    variant?.size ||
    variant?.ml ||
    variant?.weight ||
    "Default"
  ).toUpperCase();

const groupVariantsByType = (variants) => {
  const grouped = { color: [], text: [] };
  (variants || []).forEach((v) => {
    if (!v) return;
    if (v.hex && isValidHexColor(v.hex)) grouped.color.push(v);
    else grouped.text.push(v);
  });
  return grouped;
};

// ─── Recommendation / Wishlist product card (mirrors Foryou.jsx exactly) ───────────
const formatPrice = (price) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(parseFloat(price || 0));

// ─── Recommendation / Wishlist product card (mirrors Foryou.jsx exactly) ───────────
const CartRecommendationSection = ({
  sectionKey,
  title,
  products,
  navigate,
  user,
  onAddToCartSuccess,
}) => {
  const { swiperInstance, navState, swiperNavProps } = useSwiperNav();

  return (
    <div className="mb-5">
      <div className="d-flex align-items-center justify-content-between gap-2 mt-3 mb-3">
        <h2
          className="text-start foryou-heading ms-0 mb-0 fw-normal"
          style={{ fontSize: "1.4rem" }}
        >
          {title}
        </h2>
        <SliderNavButtons
          swiperInstance={swiperInstance}
          navState={navState}
          label={title || "Recommended For You"}
        />
      </div>

      <Swiper
        {...swiperNavProps}
        spaceBetween={20}
        slidesPerView={2}
        breakpoints={{
          576: { slidesPerView: 2 },
          768: { slidesPerView: 3 },
          992: { slidesPerView: 4 },
          1200: { slidesPerView: 4 },
          1400: { slidesPerView: 4 },
        }}
      >
        {products.map((product) => (
          <SwiperSlide key={`${sectionKey}-${product._id}`}>
            <RecoProductCard
              product={product}
              navigate={navigate}
              user={user}
              onAddToCartSuccess={onAddToCartSuccess}
            />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};

// ─── Recommendation / Wishlist product card (mirrors Foryou.jsx exactly) ───────────
const RecoProductCard = ({ product, navigate, user, onAddToCartSuccess }) => {
  const allVariants = useMemo(
    () => product?.variants || product?.product?.variants || product?.shadeOptions || product?.product?.shadeOptions || [],
    [product]
  );

  const hasVariants = allVariants.length > 0;

  const [selectedVariant, setSelectedVariant] = useState(
    () => product?.selectedVariant || product?.product?.selectedVariant || allVariants.find((v) => v.stock > 0) || allVariants[0] || {}
  );
  const [tempSelectedVariant, setTempSelectedVariant] = useState(null);
  const [variantSelected, setVariantSelected] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistData, setWishlistData] = useState([]);
  const [showVariantOverlay, setShowVariantOverlay] = useState(false);

  // ===================== OUT OF STOCK POPUP STATE =====================
  const [showOutOfStockPopup, setShowOutOfStockPopup] = useState(false);
  const [outOfStockProductName, setOutOfStockProductName] = useState("");

  const handleOutOfStockClick = (productName) => {
    setOutOfStockProductName(productName || "This product");
    setShowOutOfStockPopup(true);
    setTimeout(() => setShowOutOfStockPopup(false), 3000);
  };

  const closeOutOfStockPopup = () => setShowOutOfStockPopup(false);
  // ===================== END OUT OF STOCK POPUP STATE =====================

  const location = useLocation();

  /* wishlist helpers */
  const isInWishlist = useCallback(
    (productId, sku) =>
      wishlistData.some((i) => (i.productId === productId || i._id === productId) && i.sku === sku),
    [wishlistData]
  );

  const fetchWishlistData = useCallback(async () => {
    try {
      if (user && !user.guest) {
        const res = await axios.get('https://beauty.joyory.com/api/user/wishlist', { withCredentials: true });
        if (res.data.success) setWishlistData(res.data.wishlist || []);
      } else {
        const local = JSON.parse(localStorage.getItem(WISHLIST_CACHE_KEY)) || [];
        setWishlistData(local.map((i) => ({ productId: i._id, _id: i._id, sku: i.sku })));
      }
    } catch { setWishlistData([]); }
  }, [user]);

  useEffect(() => { fetchWishlistData(); }, [fetchWishlistData]);

  /* computed */
  const displayVariant = tempSelectedVariant || selectedVariant || {};

  const displayPrice = parseFloat(
    displayVariant?.displayPrice || displayVariant?.discountedPrice || displayVariant?.price || product?.price || product?.product?.price || 0
  );
  const originalPrice = parseFloat(
    displayVariant?.originalPrice || displayVariant?.mrp || product?.mrp || product?.product?.mrp || displayPrice
  );
  let discountPercent = parseFloat(displayVariant?.discountPercent || product?.discountPercent || product?.product?.discountPercent || 0);
  if (!discountPercent && originalPrice > displayPrice)
    discountPercent = Math.round(((originalPrice - displayPrice) / originalPrice) * 100);

  const activeVar = displayVariant || (allVariants.find((v) => v.stock > 0) || allVariants[0]);
  const stock = parseInt((hasVariants ? activeVar?.stock : (product?.stock || product?.product?.stock)) || 0);
  const outOfStock = stock <= 0;

  // Check if ALL variants are out of stock
  const isCompletelyOutOfStock = hasVariants
    ? allVariants.every(v => parseInt(v.stock || 0) <= 0)
    : parseInt(product?.stock || product?.product?.stock || 0) <= 0;

  const showSelectVariantBtn = hasVariants && allVariants.length > 1;

  const imageUrl = useMemo(() => {
    let rawImage = displayVariant?.images?.[0] || displayVariant?.image ||
      product?.selectedVariant?.images?.[0] || product?.product?.selectedVariant?.images?.[0] ||
      product?.images?.[0] || product?.product?.images?.[0] ||
      product?.image || product?.product?.image ||
      '';
    if (rawImage) {
      return rawImage.startsWith("http")
        ? rawImage
        : `https://res.cloudinary.com/dekngswix/image/upload/${rawImage}`;
    }
    return 'https://placehold.co/400x300/ffffff/cccccc?text=Product';
  }, [displayVariant, product]);

  const sku = getSku(displayVariant);
  const productId = product?.product?._id || product?._id;
  const productInWishlist = isInWishlist(productId, sku);
  const groupedVariants = groupVariantsByType(allVariants);

  const getBrandName = () => {
    const brand = product?.brand || product?.product?.brand;
    if (!brand) return 'Unknown Brand';
    if (typeof brand === 'object' && brand.name) return brand.name;
    return typeof brand === 'string' ? brand : 'Unknown Brand';
  };

  const getProductSlug = () =>
    product?.slugs?.[0] || product?.product?.slugs?.[0] ||
    product?.slug || product?.product?.slug ||
    productId;

  /* actions */
  const handleVariantSelect = (v) => { setSelectedVariant(v); setVariantSelected(true); };

  const closeVariantOverlay = () => {
    setShowVariantOverlay(false);
    setTempSelectedVariant(null);
  };

  const handleAddToCart = async (forceVariant = null) => {
    setAddingToCart(true);
    try {
      let payload;
      if (hasVariants) {
        const sel = forceVariant || selectedVariant || (allVariants.find((v) => v.stock > 0) || allVariants[0]);
        if (!sel || (sel.stock ?? 0) <= 0) { toast.error('Please select an in-stock variant.'); return; }
        payload = { productId: productId, variants: [{ variantSku: getSku(sel), quantity: 1 }] };
      } else {
        if (outOfStock) { toast.error('Product is out of stock.'); return; }
        payload = { productId: productId, quantity: 1 };
      }

      // Cache selected variant
      const chosen = forceVariant || selectedVariant || (allVariants.find((v) => v.stock > 0) || allVariants[0]);
      if (hasVariants && chosen) {
        const cache = JSON.parse(localStorage.getItem("cartVariantCache") || "{}");
        cache[productId] = chosen;
        localStorage.setItem("cartVariantCache", JSON.stringify(cache));
      } else {
        const cache = JSON.parse(localStorage.getItem("cartVariantCache") || "{}");
        delete cache[productId];
        localStorage.setItem("cartVariantCache", JSON.stringify(cache));
      }

      const res = await axios.post(`${API_BASE}/add`, payload, {
        withCredentials: true,
      });
      if (!res.data.success) throw new Error(res.data.message || 'Failed');
      toast.success('Product added to cart!');
      if (onAddToCartSuccess) {
        onAddToCartSuccess();
      } else {
        navigate('/cartpage');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to add product');
      if (err.response?.status === 401) navigate('/login', { state: { from: location?.pathname } });
    } finally {
      setAddingToCart(false);
    }
  };

  const handleToggleWishlist = async (e) => {
    e.stopPropagation();
    if (!selectedVariant) { toast.error('Please select a variant first'); return; }

    if (!user || user.guest) {
      toast.error('Please login to use wishlist');
      localStorage.setItem("pendingWishlistAction", JSON.stringify({ productId, sku }));
      navigate('/login', { state: { from: "/wishlist" } });
      return;
    }

    setWishlistLoading(true);
    try {
      const inWl = isInWishlist(productId, sku);
      if (inWl) {
        await axios.delete(`https://beauty.joyory.com/api/user/wishlist/${productId}`, { withCredentials: true, data: { sku } });
        toast.success('Removed from wishlist!');
      } else {
        await axios.post(`https://beauty.joyory.com/api/user/wishlist/${productId}`, { sku }, { withCredentials: true });
        toast.success('Added to wishlist!');
      }
      await fetchWishlistData();
    } catch (err) {
      if (err.response?.status === 401) {
        toast.error('Please login to use wishlist');
        localStorage.setItem("pendingWishlistAction", JSON.stringify({ productId, sku }));
        navigate('/login', { state: { from: "/wishlist" } });
      }
      else toast.error('Failed to update wishlist');
    } finally {
      setWishlistLoading(false);
    }
  };

  // Determine if we should show out of stock state (entirely OOS)
  const showOutOfStock = isCompletelyOutOfStock && !hasVariants;

  const buttonDisabled = addingToCart || showOutOfStock;

  let buttonText = "Add to Bag";
  if (addingToCart) {
    buttonText = "Adding...";
  } else if (showOutOfStock) {
    buttonText = "Out of Stock";
  } else if (showSelectVariantBtn) {
    buttonText = "Select Variant";
  } else if (outOfStock) {
    buttonText = "Out of Stock";
  }

  const pName = product?.product?.name || product?.name || 'Unnamed Product';

  return (
    <div className="foryou-card-wrapper" style={{ flex: "0 0 auto" }}>
      <div className="foryou-card">
        {/* Product Image with Overlays */}
        <div
          className="foryou-img-wrapper"
          onClick={() => {
            if (showOutOfStock) {
              handleOutOfStockClick(pName);
            } else {
              navigate(`/product/${getProductSlug()}`);
            }
          }}
          style={{ cursor: 'pointer', position: 'relative' }}
        >
          <img
            src={imageUrl}
            alt={pName}
            className="foryou-img img-fluid"
            loading="lazy"
            onError={(e) => { e.currentTarget.src = 'https://placehold.co/400x300/ffffff/cccccc?text=Product'; }}
            style={{
              opacity: showOutOfStock ? 0.6 : 1,
              filter: showOutOfStock ? 'grayscale(0.3)' : 'none',
            }}
          />

          {(product?.supportsVTO || product?.product?.supportsVTO) && (
            <div
              className="support-beauty-badge"
              title="Try It On"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/product/${getProductSlug()}`);
              }}
              onTouchStart={(e) => e.stopPropagation()}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                <path d="M8 10a4 4 0 1 1 8 0c0 2.2-1.8 4-4 4s-4-1.8-4-4z" />
                <path d="M10 10h.01" />
                <path d="M14 10h.01" />
                <path d="M10 13c.5.5 1.5.7 2 .7s1.5-.2 2-.7" />
                <path d="M6 19c0-1.5 1.5-2.5 6-2.5s6 1 6 2.5" />
              </svg>
              <span className="vto-text">TRY IT ON</span>
            </div>
          )}

          {/* OUT OF STOCK OVERLAY */}
          {showOutOfStock && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                backgroundColor: 'rgba(255, 255, 255, 0.7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 3,
              }}
            >
              <div
                style={{
                  backgroundColor: '#dc3545',
                  color: '#fff',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <FaTimes />
                Out of Stock
              </div>
            </div>
          )}

          {/* Wishlist Icon - Hidden when out of stock */}
          {!showOutOfStock && (
            <button
              className={`product-card-wishlist-btn ${productInWishlist ? 'in-wishlist' : ''}`}
              onClick={handleToggleWishlist}
              disabled={wishlistLoading}
              title={productInWishlist ? "Remove from wishlist" : "Add to wishlist"}
            >
              {wishlistLoading ? (
                <div className="spinner-border spinner-border-sm" role="status" />
              ) : productInWishlist ? (
                <FaHeart />
              ) : (
                <FaRegHeart />
              )}
            </button>
          )}
        </div>

        {/* Product Info */}
        <div className="foryou-product-info w-100 ps-lg-0 p-0 pt-md-0">
          <div className="justify-content-between d-flex flex-column" style={{ height: '200px' }}>
            {/* Brand Name */}
            <div className="brand-name small text-muted mb-1 mt-2 text-start">{getBrandName()}</div>

            {/* Product Name */}<div className="product-card-title-wrap"><h6
              className="foryou-name m-0 p-0"
              onClick={() => {
                if (showOutOfStock) {
                  handleOutOfStockClick(pName);
                } else {
                  navigate(`/product/${getProductSlug()}`);
                }
              }}
              style={{
                cursor: 'pointer',
                opacity: showOutOfStock ? 0.6 : 1,
              }}
            >
              {(() => {
                const varText = displayVariant ? getVariantDisplayText(displayVariant) : "";
                return varText && varText.toUpperCase() !== "DEFAULT" ? `${pName} - ${varText}` : pName;
              })()}
            </h6></div>{/* Show out of stock message in variant area */}
            {showOutOfStock && (
              <div className="mt-2 mb-2">
                <span
                  style={{
                    color: '#dc3545',
                    fontSize: '13px',
                    fontWeight: 500,
                  }}
                >
                  <FaTimes style={{ fontSize: '11px', marginRight: '4px' }} />
                  Currently unavailable
                </span>
              </div>
            )}

            {/* Price Section */}
            <div className="price-section mb-3 mt-auto">
              <div className="d-flex align-items-baseline flex-wrap">
                <span
                  className="current-price fw-400 fs-5"
                  style={{
                    textDecoration: showOutOfStock ? 'line-through' : 'none',
                    opacity: showOutOfStock ? 0.6 : 1,
                  }}
                >
                  {formatPrice(displayPrice)}
                </span>
                {originalPrice > displayPrice && !showOutOfStock && (
                  <>
                    <span className="original-price text-muted text-decoration-line-through ms-2 fs-6">{formatPrice(originalPrice)}</span>
                    <span className="discount-percent fw-bold ms-2">({discountPercent}% OFF)</span>
                  </>
                )}
              </div>
            </div>
            {product.nextOrderDiscountMessage && (
              <div className="next-order-discount-tag" title={product.nextOrderDiscountMessage} onClick={(e) => { e.stopPropagation(); window.showDiscountPopup && window.showDiscountPopup(product.nextOrderDiscountMessage, e.currentTarget); }}>
                <span className="text-truncate">{product.nextOrderDiscountMessage}</span>
              </div>
            )}

            {/* Add to Cart / Select Variant / Out of Stock Button */}
            <ProductCardCartButton
              item={product}
              displayVariant={displayVariant}
              showOutOfStock={showOutOfStock}
              isCurrentVariantOutOfStock={outOfStock}
              showSelectVariantButton={showSelectVariantBtn}
              isAdding={addingToCart}
              handleAddToCart={() => handleAddToCart()}
              handleOutOfStockClick={() => handleOutOfStockClick(pName)}
              openVariantOverlay={() => setShowVariantOverlay(true)}
            />
          </div>
        </div>
      </div>

      {/* Desktop Variant Overlay */}
      {showVariantOverlay && !showOutOfStock && (
        <div className="variant-overlay" onClick={(e) => { e.stopPropagation(); closeVariantOverlay(); }}>
          <div
            className="variant-overlay-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overlay-header d-flex justify-content-between align-items-center p-3 border-bottom">
              <h5 className="m-0 page-title-main-name">Select Variant</h5>
              <button onClick={(e) => { e.stopPropagation(); closeVariantOverlay(); }} style={{ background: 'none', border: 'none', fontSize: '40px' }}>×</button>
            </div>

            <div className="variant-overlay-body">
              {groupedVariants.color.length > 0 && (
                <div className="d-flex flex-wrap gap-3 justify-content-start align-items-center mb-3">
                  {groupedVariants.color.map((v) => {
                    const isSel = displayVariant.sku === v.sku;
                    const isOOS = (v.stock ?? 0) <= 0;
                    return (
                      <div
                        key={getSku(v) || v._id}
                        style={{ cursor: isOOS ? "not-allowed" : "pointer", position: "relative" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isOOS) {
                            handleVariantSelect(v);
                            setTempSelectedVariant(v);
                          }
                        }}
                        title={v.shadeName}
                      >
                        <div
                          style={{
                            width: "32px",
                            height: "32px",
                            borderRadius: "20%",
                            backgroundColor: v.hex || "#ccc",
                            border: isSel ? "3px solid #000" : "1px solid #ddd",
                            opacity: isOOS ? 0.4 : 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {isSel && (
                            <span style={{ color: "#fff", fontWeight: "bold", fontSize: 14 }}>
                              ✓
                            </span>
                          )}
                        </div>
                        {isOOS && (
                          <span style={{
                            position: "absolute", top: 0, left: 8, right: 0, bottom: 0,
                            display: "flex", alignItems: "center", justifyCorner: "center",
                            color: "red", fontWeight: "bold", fontSize: 16, pointerEvents: "none"
                          }}>✕</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {groupedVariants.text.length > 0 && (
                <div className="d-flex flex-wrap gap-2 justify-content-start align-items-center">
                  {groupedVariants.text.map((v) => {
                    const isSel = displayVariant.sku === v.sku;
                    const isOOS = (v.stock ?? 0) <= 0;
                    return (
                      <div
                        key={getSku(v) || v._id}
                        className="variant-text-item"
                        style={{ cursor: isOOS ? "not-allowed" : "pointer" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isOOS) {
                            handleVariantSelect(v);
                            setTempSelectedVariant(v);
                          }
                        }}
                      >
                        <div
                          style={{
                            padding: "8px 16px",
                            borderRadius: "8px",
                            border: isSel ? "2px solid #000" : "1px solid #ddd",
                            background: isSel ? "#f8f9fa" : "#fff",
                            opacity: isOOS ? 0.4 : 1,
                            textDecoration: isOOS ? "line-through" : "none"
                          }}
                        >
                          {getVariantDisplayText(v)}
                          {isOOS && <span className="text-danger small ms-1">(OOS)</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="variant-overlay-footer">
              <div className="small text-muted fw-semibold">
                Selected: <span className="text-dark fw-bold">{getVariantDisplayText(displayVariant)}</span>
              </div>
              <div className="mt-1 mb-2 text-start">
                <span
                  onClick={(e) => { e.stopPropagation(); navigate(`/product/${getProductSlug()}`); }}
                  className="text-decoration-none fw-semibold"
                  style={{ cursor: 'pointer', fontSize: '12px' }}
                >
                  View Details
                </span>
              </div>
              <button
                className={`btn w-100 addtocartbuttton d-flex align-items-center justify-content-center gap-2 ${addingToCart ? "btn-dark" : "btn-outline-dark"}`}
                onClick={async (e) => {
                  e.stopPropagation();
                  const chosen = tempSelectedVariant || selectedVariant || (allVariants.find((v) => v.stock > 0) || allVariants[0]);
                  if (chosen) {
                    handleVariantSelect(chosen);
                  }
                  await handleAddToCart(chosen);
                  closeVariantOverlay();
                }}
                disabled={addingToCart || (displayVariant && displayVariant.stock <= 0)}
                style={{
                  transition: "background-color 0.3s ease, color 0.3s ease",
                }}
              >
                {addingToCart ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Adding...
                  </>
                ) : displayVariant?.stock <= 0 ? (
                  "Out of Stock"
                ) : (
                  <>
                    Add to Bag
                    {!addingToCart && displayVariant?.stock > 0 && (
                      <img src={bagIcon} className="img-fluid ms-1" style={{ marginTop: '-3px', height: "20px" }} alt="Bag-icon" />
                    )}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Sheet Drawer using React Portal */}
      {showVariantOverlay && !showOutOfStock && createPortal(
        <>
          <div
            className="mobile-sheet-backdrop"
            onClick={(e) => { e.stopPropagation(); closeVariantOverlay(); }}
          />
          <div className="mobile-sheet-container" onClick={(e) => e.stopPropagation()}>
            {/* Drag grabber */}
            <div className="mobile-sheet-grabber" onClick={closeVariantOverlay} style={{ cursor: 'pointer' }} />

            {/* Header */}
            <div className="mobile-sheet-header">
              <h3 className="mobile-sheet-title">
                {groupedVariants.color.length > 0 ? "Select Shade" : "Select Variant"}
              </h3>
              <button className="mobile-sheet-close-btn" onClick={closeVariantOverlay}>
                &times;
              </button>
            </div>

            {/* Body content */}
            <div className="mobile-sheet-body">
              {groupedVariants.color.length > 0 && (
                <div className="mobile-sheet-variants-grid">
                  {groupedVariants.color.map((v) => {
                    const isSel = displayVariant.sku === v.sku;
                    const isOOS = (v.stock ?? 0) <= 0;
                    const variantText = getVariantDisplayText(v);

                    return (
                      <div
                        key={getSku(v) || v._id}
                        className={`mobile-sheet-variant-item ${isSel ? "selected" : ""} ${isOOS ? "oos" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isOOS) {
                            handleVariantSelect(v);
                            setTempSelectedVariant(v);
                          }
                        }}
                      >
                        <div
                          className={`mobile-sheet-color-circle ${isSel ? "selected" : ""} ${isOOS ? "oos" : ""}`}
                          style={{ backgroundColor: v.hex || "#ccc", position: "relative" }}
                        >
                          {isSel && (
                            <FaCheck className="mobile-sheet-check-icon" />
                          )}
                          {isOOS && (
                            <span style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              right: 0,
                              bottom: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'red',
                              fontWeight: 'bold',
                              fontSize: '14px',
                              pointerEvents: 'none',
                            }}>✕</span>
                          )}
                        </div>
                        <span className="mobile-sheet-variant-text">
                          {variantText}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {groupedVariants.text.length > 0 && (
                <div className="mobile-sheet-variants-grid">
                  {groupedVariants.text.map((v) => {
                    const isSel = displayVariant.sku === v.sku;
                    const isOOS = (v.stock ?? 0) <= 0;
                    const variantText = getVariantDisplayText(v);

                    return (
                      <div
                        key={getSku(v) || v._id}
                        className="mobile-sheet-variant-item"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isOOS) {
                            handleVariantSelect(v);
                            setTempSelectedVariant(v);
                          }
                        }}
                      >
                        <button className={`mobile-sheet-text-pill ${isSel ? "selected" : ""} ${isOOS ? "oos" : ""}`}>
                          <span>{variantText}</span>
                          {isSel && <FaCheck style={{ fontSize: '10px' }} />}
                          {isOOS && (
                            <span style={{
                              color: 'red',
                              fontWeight: 'bold',
                              marginLeft: '6px',
                              fontSize: '12px',
                            }}>✕</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer Price & Info */}
            <div className="mobile-sheet-footer">
              <div className="mobile-sheet-footer-left">
                <span className="mobile-sheet-selected-label">
                  {getVariantDisplayText(displayVariant)}
                </span>
                <div className="mobile-sheet-price-row">
                  <span className="mobile-sheet-current-price">
                    {formatPrice(displayVariant.displayPrice)}
                  </span>
                  {displayVariant.originalPrice > displayVariant.displayPrice && (
                    <>
                      <span className="mobile-sheet-original-price">
                        {formatPrice(displayVariant.originalPrice)}
                      </span>
                      <span className="mobile-sheet-discount">
                        ({displayVariant.discountPercent || 0}% OFF)
                      </span>
                    </>
                  )}
                </div>
              </div>
              <span
                className="mobile-sheet-view-details"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/product/${getProductSlug()}`);
                  closeVariantOverlay();
                }}
              >
                View Details
              </span>
            </div>

            {/* Add to Bag Button */}
            <div className="mobile-sheet-action-wrap">
              <button
                className="mobile-sheet-btn-add"
                disabled={addingToCart || (displayVariant && displayVariant.stock <= 0)}
                onClick={async (e) => {
                  e.stopPropagation();
                  const chosen = tempSelectedVariant || selectedVariant || (allVariants.find((v) => v.stock > 0) || allVariants[0]);
                  if (chosen) {
                    handleVariantSelect(chosen);
                  }
                  await handleAddToCart(chosen);
                  closeVariantOverlay();
                }}
              >
                {addingToCart ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" />
                    Adding...
                  </>
                ) : (displayVariant && displayVariant.stock <= 0) ? (
                  "Out of Stock"
                ) : (
                  "Add to Bag"
                )}
              </button>
            </div>
          </div>
        </>
        , document.body
      )}

      {/* Out of stock popup using React Portal */}
      {showOutOfStockPopup && createPortal(
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onClick={closeOutOfStockPopup}
        >
          <div
            style={{
              backgroundColor: '#fff',
              borderRadius: '12px',
              padding: '30px 40px',
              maxWidth: '400px',
              width: '90%',
              textAlign: 'center',
              boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={closeOutOfStockPopup}
              style={{
                position: 'absolute',
                top: '10px',
                right: '15px',
                background: 'none',
                border: 'none',
                fontSize: '24px',
                cursor: 'pointer',
                color: '#666',
              }}
            >
              &times;
            </button>
            <div style={{ fontSize: '50px', marginBottom: '15px' }}>😢</div>
            <h4 style={{ fontWeight: 600, marginBottom: '10px' }}>Out of Stock</h4>
            <p style={{ color: '#666', margin: 0 }}>
              Oops! {outOfStockProductName} is out of stock right now. We are working hard to restock it as soon as possible!
            </p>
          </div>
        </div>
        , document.body
      )}
    </div>
  );
};
// ─── Confetti Burst Component ───────────────────────────────────────────────
const ConfettiBurst = ({ active }) => {
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    if (active) {
      const colors = ['#f1c40f', '#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c', '#ff7675', '#74b9ff', '#a29bfe'];
      const shapes = ['50%', '0%']; // circle or square
      const newParticles = Array.from({ length: 120 }).map((_, i) => {
        const angle = Math.random() * Math.PI * 2;
        const distance = 100 + Math.random() * 400;
        const shootX = Math.cos(angle) * distance;
        const shootY = -150 - Math.random() * 500; // shoot upwards

        return {
          id: i,
          color: colors[Math.floor(Math.random() * colors.length)],
          borderRadius: shapes[Math.floor(Math.random() * shapes.length)],
          shootX: `${shootX}px`,
          shootY: `${shootY}px`,
          rotateDeg: `${Math.random() * 1080 - 540}deg`,
          width: `${6 + Math.random() * 8}px`,
          height: `${6 + Math.random() * 12}px`,
          delay: `${Math.random() * 0.2}s`,
          duration: `${2 + Math.random() * 1.5}s`,
          left: `${40 + Math.random() * 20}vw`, // start near the middle
          top: `90vh`, // start near the bottom
        };
      });
      setParticles(newParticles);

      const timer = setTimeout(() => {
        setParticles([]);
      }, 4000);
      return () => clearTimeout(timer);
    } else {
      setParticles([]);
    }
  }, [active]);

  if (particles.length === 0) return null;

  return (
    <div className="confetti-container">
      {particles.map((p) => (
        <span
          key={p.id}
          className="confetti-particle"
          style={{
            backgroundColor: p.color,
            borderRadius: p.borderRadius,
            width: p.width,
            height: p.height,
            left: p.left,
            top: p.top,
            animationDelay: p.delay,
            animationDuration: p.duration,
            '--shoot-x': p.shootX,
            '--shoot-y': p.shootY,
            '--rotate-deg': p.rotateDeg,
          }}
        />
      ))}
    </div>
  );
};

// ─── Main CartPage ────────────────────────────────────────────────────────────
const CartPage = () => {
  const [isClicked, setIsClicked] = useState(false);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [showApplyAnimation, setShowApplyAnimation] = useState(false);
  const [movingToWishlist, setMovingToWishlist] = useState(false);

  const handleClick = () => {
    setIsClicked(true);
    handleCloseConfirm(); // your existing function
  };

  const navigate = useNavigate();
  const location = useLocation();
  const { syncCartFromBackend } = useContext(CartContext);

  const getCleanProductSlug = (item) => {
    try {
      const slugMap = JSON.parse(localStorage.getItem("productSlugMap") || "{}");
      return slugMap[item.productId] || item.productSlug || item.productId;
    } catch {
      return item.productSlug || item.productId;
    }
  };
  const { syncWishlist } = useContext(WishlistContext);
  const { user } = useContext(UserContext);

  const [cartData, setCartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [initiating, setInitiating] = useState(false);
  const [stockError, setStockError] = useState("");
  const [usePoints, setUsePoints] = useState(() => localStorage.getItem("useRewardPoints") === "true");
  const [pointsToUseState, setPointsToUseState] = useState(() => {
    if (localStorage.getItem("useRewardPoints") === "true") {
      const savedAmount = localStorage.getItem("rewardPointsAmount");
      return savedAmount ? Number(savedAmount) : 99999999;
    }
    return 0;
  });
  const [showPointsConfetti, setShowPointsConfetti] = useState(false);
  const [showPointsRules, setShowPointsRules] = useState(false);
  const cartCallRef = useRef(0);

  // Recommendations
  const [recommendations, setRecommendations] = useState([]);
  const [recoLoading, setRecoLoading] = useState(false);

  // Confirm remove modal
  const [showConfirm, setShowConfirm] = useState(false);
  const [itemToRemove, setItemToRemove] = useState(null);

  // Selective checkout state (select items to pay for)
  const [selectedCartItemIds, setSelectedCartItemIds] = useState([]);
  const selectAllCheckboxRef = useRef(null);
  const initializedSelectionRef = useRef(false);
  const prevCartItemIdsRef = useRef(new Set());

  // In-stock / selectable items (out of stock items cannot be checked for checkout)
  const selectableItems = useMemo(() => {
    return (cartData?.cart || []).filter(
      item => item.stockStatus !== "out_of_stock" && item.canCheckout !== false
    );
  }, [cartData?.cart]);

  // Last in-stock item added to cart
  const lastAddedSelectableItem = useMemo(() => {
    if (!selectableItems.length) return null;
    return selectableItems[selectableItems.length - 1];
  }, [selectableItems]);

  // Selected cart items list (falls back to last added item if user has selected nothing)
  const selectedCartItems = useMemo(() => {
    if (!cartData?.cart?.length) return [];
    const selectedSet = new Set(selectedCartItemIds);
    const matched = cartData.cart.filter(item => selectedSet.has(item.cartItemId));
    if (matched.length > 0) return matched;
    // Fallback: if user has selected nothing, the last item he has added to cart will be by default selected
    if (lastAddedSelectableItem) return [lastAddedSelectableItem];
    return [];
  }, [cartData?.cart, selectedCartItemIds, lastAddedSelectableItem]);

  // Offers (multi-buy etc.) are worked out by the backend for the selected items only.
  // Empty key = everything selected, so the backend uses the whole cart.
  const selectionKey = useMemo(() => {
    if (!cartData?.cart?.length || !selectedCartItems.length) return "";
    if (selectedCartItems.length === cartData.cart.length) return "";
    return selectedCartItems.map((i) => i.cartItemId).sort().join(",");
  }, [cartData?.cart, selectedCartItems]);
  const selectionKeyRef = useRef("");
  selectionKeyRef.current = selectionKey;
  const lastSentSelectionRef = useRef("");

  // Sync selected IDs when cart loads: default the last item added to cart
  useEffect(() => {
    if (!cartData?.cart?.length) return;
    const currentItems = cartData.cart;
    const currentInStockIds = new Set(
      currentItems
        .filter(i => i.stockStatus !== 'out_of_stock' && i.canCheckout !== false)
        .map(i => i.cartItemId)
    );

    const lastItem = [...currentItems]
      .reverse()
      .find(i => i.stockStatus !== 'out_of_stock' && i.canCheckout !== false);

    setSelectedCartItemIds(prev => {
      if (!initializedSelectionRef.current) {
        initializedSelectionRef.current = true;
        prevCartItemIdsRef.current = new Set(currentItems.map(i => i.cartItemId));
        // By default: last item added to cart is selected
        return lastItem ? [lastItem.cartItemId] : [];
      }

      // If new items were added into cart after initial load, include the newly added item
      const newInStock = currentItems.filter(
        i => !prevCartItemIdsRef.current.has(i.cartItemId) && currentInStockIds.has(i.cartItemId)
      );

      prevCartItemIdsRef.current = new Set(currentItems.map(i => i.cartItemId));

      if (newInStock.length > 0) {
        const newIds = newInStock.map(i => i.cartItemId);
        const kept = prev.filter(id => currentInStockIds.has(id));
        return Array.from(new Set([...kept, ...newIds]));
      }

      const kept = prev.filter(id => currentInStockIds.has(id));
      if (kept.length === 0 && lastItem) {
        // If user has selected nothing, default to the last item added to cart
        return [lastItem.cartItemId];
      }
      return kept;
    });
  }, [cartData?.cart]);

  // Sync indeterminate state of "Select All" checkbox
  useEffect(() => {
    if (!selectAllCheckboxRef.current) return;
    const totalSelectable = selectableItems.length;
    const selectedCount = selectedCartItems.length;
    selectAllCheckboxRef.current.indeterminate =
      selectedCount > 0 && selectedCount < totalSelectable;
  }, [selectedCartItems.length, selectableItems.length]);

  const handleToggleSelectItem = (cartItemId) => {
    setSelectedCartItemIds(prev => {
      const currentSelected = prev.length > 0
        ? prev
        : (lastAddedSelectableItem ? [lastAddedSelectableItem.cartItemId] : []);

      const isCurrentlySelected = currentSelected.includes(cartItemId);
      if (isCurrentlySelected) {
        const next = currentSelected.filter(id => id !== cartItemId);
        if (next.length === 0) {
          // If user has selected nothing, the last item added to cart will be by default selected
          toast.info("By default, the last item added to cart remains selected.", { toastId: "default-last-item", autoClose: 2000 });
          return lastAddedSelectableItem ? [lastAddedSelectableItem.cartItemId] : [];
        }
        return next;
      } else {
        return [...currentSelected, cartItemId];
      }
    });
  };

  const handleToggleSelectAll = () => {
    if (!selectableItems.length) return;
    if (selectedCartItems.length === selectableItems.length) {
      // If user deselects all, by default the last item added to cart will be selected
      if (lastAddedSelectableItem) {
        setSelectedCartItemIds([lastAddedSelectableItem.cartItemId]);
        toast.info("By default, the last item added to cart remains selected.", { toastId: "default-last-item", autoClose: 2000 });
      } else {
        setSelectedCartItemIds([]);
      }
    } else {
      setSelectedCartItemIds(selectableItems.map(i => i.cartItemId));
    }
  };

  // Items grouped by brand, in the order brands first appear in the cart.
  // Each brand ships its own items, with its own delivery charge.
  const brandSections = useMemo(() => {
    const map = new Map();
    for (const item of cartData?.cart || []) {
      const key = item.brandId || `name:${item.brand || "Joyory"}`;
      if (!map.has(key)) map.set(key, { key, brandId: item.brandId, name: item.brand || "Joyory", items: [] });
      map.get(key).items.push(item);
    }
    return [...map.values()];
  }, [cartData?.cart]);

  const brandChargeById = useMemo(
    () => new Map((cartData?.brandCharges || []).map((g) => [g.brandId || "", g])),
    [cartData?.brandCharges]
  );

  const handleToggleSelectBrand = (section) => {
    const ids = section.items
      .filter((i) => i.stockStatus !== "out_of_stock" && i.canCheckout !== false)
      .map((i) => i.cartItemId);
    if (!ids.length) return;
    const current = new Set(selectedCartItems.map((i) => i.cartItemId));
    if (ids.every((id) => current.has(id))) {
      const next = [...current].filter((id) => !ids.includes(id));
      if (!next.length) {
        toast.info("By default, the last item added to cart remains selected.", { toastId: "default-last-item", autoClose: 2000 });
        setSelectedCartItemIds(lastAddedSelectableItem ? [lastAddedSelectableItem.cartItemId] : []);
        return;
      }
      setSelectedCartItemIds(next);
    } else {
      setSelectedCartItemIds([...new Set([...current, ...ids])]);
    }
  };

  // Check if any SELECTED item has stock issues
  const selectedStockOffender = useMemo(() => {
    return selectedCartItems.find((i) => !i.canCheckout || i.stockStatus === "out_of_stock");
  }, [selectedCartItems]);

  // Dynamic real-time pricing strictly for selected items
  const summaryPricing = useMemo(() => {
    if (!cartData) {
      return {
        bagMrp: 0,
        bagDiscount: 0,
        subTotal: 0,
        shipping: 0,
        couponDiscount: 0,
        pointsDiscount: 0,
        taxableAmount: 0,
        gstRate: "0%",
        gstAmount: 0,
        payable: 0,
        totalSavings: 0,
        itemCount: 0,
        shippingMessage: "",
      };
    }

    if (selectedCartItems.length === 0) {
      return {
        bagMrp: 0,
        bagDiscount: 0,
        subTotal: 0,
        shipping: 0,
        couponDiscount: 0,
        pointsDiscount: 0,
        taxableAmount: 0,
        gstRate: cartData.gstRate || "0%",
        gstAmount: 0,
        payable: 0,
        totalSavings: 0,
        itemCount: 0,
        shippingMessage: "",
      };
    }

    const isAllSelected = selectedCartItems.length === cartData.cart.length;

    let bagMrp = 0;
    let subTotal = 0;

    for (const item of selectedCartItems) {
      const orig = item.selectedVariant?.originalPrice || item.price;
      const mrp = (orig && orig > item.price) ? orig : item.price;
      bagMrp += mrp * item.quantity;
      // price after BOGO / multi-buy for the selected items
      subTotal += Math.max(0, item.subTotal - (item.promoDiscount || 0));
    }

    const bagDiscount = Math.max(0, bagMrp - subTotal);

    // Delivery charges come from the server, per brand, for the selected items.
    const brandCharges = cartData.brandCharges || [];
    const shipping = brandCharges.reduce((sum, g) => sum + (Number(g.shippingCharge) || 0), 0);
    const convenienceFee = brandCharges.reduce((sum, g) => sum + (Number(g.convenienceFee) || 0), 0);

    let couponDiscount = 0;
    if (cartData.couponDiscount > 0) {
      if (isAllSelected) {
        couponDiscount = cartData.couponDiscount;
      } else {
        const totalCartSubtotal = cartData.cart.reduce((sum, i) => sum + i.subTotal, 0);
        if (totalCartSubtotal > 0) {
          const ratio = subTotal / totalCartSubtotal;
          couponDiscount = Math.min(subTotal, Math.round(cartData.couponDiscount * ratio * 100) / 100);
        }
      }
    }

    let pointsDiscount = 0;
    const isSelectionEligibleForPoints = subTotal >= 499;
    if (usePoints && isSelectionEligibleForPoints && (cartData.wallet?.rewardPoints > 0 || cartData.wallet?.pointsDiscount > 0)) {
      const pointsRate = cartData.wallet?.pointsRate || 0.1;
      const availablePoints = cartData.wallet?.rewardPoints || 0;
      const availablePointsValue = Number((availablePoints * pointsRate).toFixed(2));
      // Cap at 50% of selected subtotal (real money rule)
      const max50Percent = Math.round((subTotal * 0.5) * 100) / 100;
      const maxAllowed = Math.min(availablePointsValue, max50Percent, Math.max(0, subTotal - couponDiscount));

      if (isAllSelected && cartData.wallet?.pointsDiscount > 0) {
        pointsDiscount = Math.min(cartData.wallet.pointsDiscount, maxAllowed);
      } else {
        pointsDiscount = maxAllowed;
      }
      pointsDiscount = Math.round(pointsDiscount * 100) / 100;
    }

    const gstRateStr = cartData.gstRate || "0%";
    const gstPct = parseFloat(gstRateStr) || 0;
    const baseAfterDiscount = Math.max(0, subTotal - couponDiscount - pointsDiscount);

    let gstAmount = 0;
    let taxableAmount = baseAfterDiscount;
    if (gstPct > 0) {
      gstAmount = Math.round((baseAfterDiscount * (gstPct / 100)) * 100) / 100;
    }

    taxableAmount = Math.round((taxableAmount + shipping + convenienceFee) * 100) / 100;
    const payable = Math.max(0, Math.round((taxableAmount + gstAmount) * 100) / 100);
    const totalSavings = (bagDiscount + couponDiscount + pointsDiscount);

    return {
      bagMrp: isAllSelected && cartData.bagMrp ? cartData.bagMrp : bagMrp,
      bagDiscount: isAllSelected && cartData.bagDiscount !== undefined ? cartData.bagDiscount : bagDiscount,
      subTotal,
      shipping,
      convenienceFee,
      brandCharges,
      couponDiscount: isAllSelected ? cartData.couponDiscount : couponDiscount,
      pointsDiscount: pointsDiscount,
      taxableAmount: isAllSelected ? cartData.taxableAmount : taxableAmount,
      gstRate: gstRateStr,
      gstAmount: isAllSelected ? cartData.gstAmount : gstAmount,
      gstMessage: cartData.gstMessage,
      payable: isAllSelected ? cartData.payable : payable,
      totalSavings: isAllSelected ? cartData.totalSavings : totalSavings,
      savingsMessage: totalSavings > 0 ? `You will save ₹${totalSavings.toFixed(2)} on this order` : "",
      itemCount: selectedCartItems.reduce((sum, i) => sum + i.quantity, 0),
      shippingMessage: subTotal > 0
        ? (shipping > 0
          ? (brandCharges.find((g) => g.nextShipping)?.message || "")
          : "Free delivery on your order!")
        : "",
    };
  }, [cartData, selectedCartItems, usePoints]);

  const handleShowConfirm = (item) => { setItemToRemove(item); setShowConfirm(true); };
  const handleCloseConfirm = () => { setShowConfirm(false); setItemToRemove(null); };
  const handleConfirmRemove = () => {
    setShowPointsConfetti(false);
    setCouponMessage("");
    if (itemToRemove) handleRemoveByProductId(itemToRemove.productId, itemToRemove.selectedVariant?.sku || null, itemToRemove.cartItemId);
    handleCloseConfirm();
  };

  const handleMoveToWishlist = async () => {
    if (!itemToRemove) return;
    setShowPointsConfetti(false);
    setCouponMessage("");
    setMovingToWishlist(true);
    try {
      const productId = itemToRemove.productId;
      const variantSku = itemToRemove.selectedVariant?.sku || null;

      if (user && !user.guest) {
        // Logged-in user: Call backend API
        const res = await fetch(`https://beauty.joyory.com/api/user/cart/${productId}/move-to-wishlist`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sku: variantSku }),
        });

        if (!res.ok) {
          throw new Error("Failed to move item to wishlist");
        }
      } else {
        // Guest user: Save pending action and redirect to login
        localStorage.setItem("pendingCartAction", JSON.stringify({
          type: "move-to-wishlist",
          productId,
          sku: variantSku
        }));
        handleCloseConfirm();
        toast.info("Please login to move items to your wishlist");
        navigate("/login", { state: { from: "/cartpage" } });
        return;
      }

      handleCloseConfirm();
      syncCartFromBackend();
      navigate("/Wishlist");
    } catch (err) {
      console.error("Error moving item to wishlist:", err);
      alert("Failed to move item to wishlist. Please try again.");
    } finally {
      setMovingToWishlist(false);
    }
  };

  const [couponMessage, setCouponMessage] = useState("");
  const [couponMessageColor, setCouponMessageColor] = useState("info");
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [activeCouponTab, setActiveCouponTab] = useState("available");
  const [manualCoupon, setManualCoupon] = useState("");

  const handleAddToCartSuccess = async () => {
    setShowPointsConfetti(false);
    setCouponMessage("");
    sessionStorage.setItem("cartPendingToast", JSON.stringify({ message: "Product added to cart!", type: "success" }));
    window.location.reload();
  };

  // ── fetch cart ──────────────────────────────────────────────────────────────
  const fetchCart = async (discountCode = null, silent = false, pointsVal = null) => {
    cartCallRef.current++;
    const currentCallId = cartCallRef.current;
    try {
      if (!silent) setLoading(true);

      const queryParams = new URLSearchParams();
      // Add cache buster to ensure the request is not cached
      queryParams.append("t", Date.now().toString());

      const finalDiscount = discountCode !== null
        ? discountCode
        : "";
      if (finalDiscount) {
        queryParams.append("discount", finalDiscount);
      }

      let finalPoints = 0;
      if (pointsVal !== null) {
        finalPoints = Number(pointsVal);
      } else {
        const wantPoints = localStorage.getItem("useRewardPoints") === "true";
        if (wantPoints) {
          const savedAmount = localStorage.getItem("rewardPointsAmount");
          finalPoints = savedAmount ? Number(savedAmount) : 99999999;
        }
      }

      // Always append pointsToUse to sync backend state with frontend state
      queryParams.append("pointsToUse", finalPoints);

      // Selected items, so offers are worked out on what's actually being bought
      const sentSelection = selectionKeyRef.current;
      lastSentSelectionRef.current = sentSelection;
      if (sentSelection) queryParams.append("selected", sentSelection);

      const queryString = queryParams.toString();
      const url = queryString ? `${API_BASE}/summary?${queryString}` : `${API_BASE}/summary?t=${Date.now()}`;
      const res = await fetch(url, { cache: "no-store", credentials: "include" });

      if (res.status === 400) {
        if (currentCallId !== cartCallRef.current) return;
        setCartData({ cart: [], freebies: [], bagMrp: 0, bagDiscount: 0, autoDiscount: 0, couponDiscount: 0, shipping: 0, taxableAmount: 0, gstRate: "0%", gstAmount: 0, gstMessage: "", payable: 0, appliedCoupon: null, applicableCoupons: [], inapplicableCoupons: [], promotions: [], totalSavings: 0, savingsMessage: "", grandTotal: 0, shippingMessage: "" });
        setStockError("");
        if (!silent) setLoading(false);
        return;
      }
      if (!res.ok) {
        if (res.status === 401) {
          console.warn("Unauthorized: fetchCart returned 401");
        }
        throw new Error("Failed to fetch cart");
      }

      const data = await res.json();
      if (currentCallId !== cartCallRef.current) return;
      const normalizedCart = (data.cart || []).map((item) => {
        const variant = item.variant || {};
        const price = variant.displayPrice || variant.discountedPrice || 0;
        const originalPrice = variant.originalPrice || price;
        const discountPercent = variant.discountPercent || (originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0);
        const discounts = discountPercent > 0 ? [{ type: "Discount", amount: originalPrice - price, note: `${discountPercent}% Off` }] : [];
        return {
          cartItemId: item._id || `${item.product}-${variant.sku || "default"}`,
          productId: (typeof item.product === 'object' && item.product?._id) ? String(item.product._id) : String(item.product || item.productId),
          productSlug: item.slug || (item.product && typeof item.product === 'object' ? item.product.slugs?.[0] || item.product.slug : null) || null,
          name: item.name || "Unnamed Product",
          image: variant.image || "/placeholder.png",
          // Each brand ships its own items; the cart is grouped by brand.
          brand: (item.brand && typeof item.brand === "object" ? item.brand.name : item.brand) || "",
          brandId: (item.brand && typeof item.brand === "object" ? item.brand._id : null) || null,
          selectedVariant: variant,
          quantity: item.quantity || 1,
          price,
          subTotal: item.itemTotal || price * (item.quantity || 1),
          // BOGO / multi-buy saving the backend put on this line
          promoDiscount: Number(item.promoDiscount) || 0,
          discounts,
          stockStatus: item.stockStatus || (variant.stock > 0 ? "in_stock" : "out_of_stock"),
          stockMessage: item.stockMessage || "",
          canCheckout: item.canCheckout !== false,
        };
      });

      const p = data.priceDetails || {};
      const mappedWallet = data.wallet ? {
        ...data.wallet,
        pointsValue: data.wallet.pointsValue !== undefined && data.wallet.pointsValue !== null
          ? Number(data.wallet.pointsValue)
          : ((Number(data.wallet.rewardPoints) || 0) * (data.wallet.pointsRate || 0.1)),
        pointsDiscount: data.wallet.pointsDiscount !== undefined && data.wallet.pointsDiscount !== null
          ? Number(data.wallet.pointsDiscount)
          : ((Number(data.wallet.pointsUsed) || 0) * (data.wallet.pointsRate || 0.1)),
      } : {
        rewardPoints: 0,
        pointsValue: 0,
        canUsePoints: false,
        pointsUsed: 0,
        pointsDiscount: 0,
        pointsMessage: "",
        pointsRate: 0.1,
        isGuest: !user || user.guest,
      };

      setCartData({
        cart: normalizedCart,
        freebies: data.freebies || [],
        bagMrp: p.bagMrp || 0, bagDiscount: p.bagDiscount || 0, autoDiscount: p.autoDiscount || 0,
        couponDiscount: p.couponDiscount || 0, shipping: p.shippingCharge || 0,
        taxableAmount: p.taxableAmount || 0, gstRate: p.gstRate || "0%",
        gstAmount: p.gstAmount || 0, gstMessage: p.gstMessage || "",
        payable: p.payable || 0, appliedCoupon: data.appliedCoupon || null,
        applicableCoupons: data.applicableCoupons || [], inapplicableCoupons: data.inapplicableCoupons || [],
        promotions: data.appliedPromotions || [], totalSavings: p.totalSavings || 0,
        multiBuyOffers: data.multiBuyOffers || [],
        savingsMessage: p.savingsMessage || "", grandTotal: data.grandTotal || p.payable || 0,
        shippingMessage: p.shippingMessage || "",
        // Per-brand delivery charges for the items being bought (from the server)
        brandCharges: data.brandCharges || p.brandCharges || [],
        convenienceFee: p.convenienceFee || 0,
        wallet: mappedWallet,
      });

      if (mappedWallet) {
        const canUsePoints = mappedWallet.canUsePoints;
        const pointsUsed = mappedWallet.pointsUsed || 0;
        const wantPoints = localStorage.getItem("useRewardPoints") === "true";

        // If points are already applied, or if user is eligible to apply them
        const isEligibleOrUsing = canUsePoints || (pointsUsed > 0);
        const shouldBeActive = isEligibleOrUsing && wantPoints;

        if (shouldBeActive) {
          setUsePoints(true);
          setPointsToUseState(pointsUsed || mappedWallet.rewardPoints);
          localStorage.setItem("useRewardPoints", "true");
        } else {
          setUsePoints(false);
          localStorage.setItem("useRewardPoints", "false");
          setPointsToUseState(mappedWallet.rewardPoints);
        }
      } else {
        setUsePoints(false);
        setPointsToUseState(0);
      }
      const offender = (data.cart || []).find((i) => !i.canCheckout);
      setStockError(offender ? offender.stockMessage : "");
    } catch (err) {
      console.error("Error fetching cart:", err);
      if (currentCallId !== cartCallRef.current) return;
      // Fallback to local guest cart if user is guest or not logged in
      const isGuest = !user || user.guest;
      if (isGuest) {
        try {
          const guestCart = JSON.parse(localStorage.getItem("guestCart") || "[]");
          const normalizedCart = guestCart.map((item) => ({
            cartItemId: item.cartItemId || `${item.productId}-${item.selectedVariant?.sku || "default"}`,
            productId: item.productId,
            productSlug: item.selectedVariant?.slug || (item.product ? item.product.slugs?.[0] || item.product.slug : null) || null,
            name: item.name || "Unnamed Product",
            image: item.image || "/placeholder.png",
            brand: item.brand || "",
            selectedVariant: item.selectedVariant || {},
            quantity: item.quantity || 1,
            price: item.price || 0,
            subTotal: (item.price || 0) * (item.quantity || 1),
            discounts: [],
            stockStatus: "in_stock",
            stockMessage: "",
            canCheckout: true,
          }));

          const totalAmount = normalizedCart.reduce((sum, item) => sum + item.subTotal, 0);

          setCartData({
            cart: normalizedCart,
            freebies: [],
            bagMrp: totalAmount,
            bagDiscount: 0,
            autoDiscount: 0,
            couponDiscount: 0,
            shipping: 0,
            taxableAmount: totalAmount,
            gstRate: "12%",
            gstAmount: Math.round(totalAmount * 0.12 * 100) / 100,
            gstMessage: "",
            payable: totalAmount,
            appliedCoupon: null,
            applicableCoupons: [],
            inapplicableCoupons: [],
            promotions: [],
            totalSavings: 0,
            savingsMessage: "",
            grandTotal: totalAmount,
            shippingMessage: "",
            wallet: {
              rewardPoints: 0,
              pointsValue: 0,
              canUsePoints: false,
              pointsUsed: 0,
              pointsDiscount: 0,
              pointsMessage: "",
              pointsRate: 0.1,
              isGuest: true,
            },
          });
          setStockError("");
        } catch (localErr) {
          console.error("Error parsing guestCart from localStorage:", localErr);
          setCartData(null);
        }
      } else {
        setCartData(null);
      }
    } finally {
      if (currentCallId === cartCallRef.current) {
        if (!silent) setLoading(false);
      }
    }
  };

  // ── fetch recommendations ───────────────────────────────────────────────────
  // Re-price offers when the customer changes which items are selected.
  useEffect(() => {
    if (!cartData) return;
    if (selectionKey === lastSentSelectionRef.current) return;
    const timer = setTimeout(() => {
      fetchCart(localStorage.getItem("appliedCoupon"), true);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionKey]);

  const fetchRecommendations = async () => {
    try {
      setRecoLoading(true);
      const url = `${RECOMMENDATIONS_API}?t=${Date.now()}`;
      const res = await fetch(url, { cache: "no-store", credentials: "include" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.sections)) {
        setRecommendations(data.sections);
      }
    } catch (err) {
      console.error("Error fetching recommendations:", err);
    } finally {
      setRecoLoading(false);
    }
  };

  // ── quantity change ─────────────────────────────────────────────────────────
  const handleQuantityChange = async (cartItemId, newQty) => {
    if (newQty < 1) return;
    if (newQty > 6) return alert("Max 6 units allowed.");
    setShowPointsConfetti(false);
    setCouponMessage("");
    const item = cartData?.cart?.find((i) => i.cartItemId === cartItemId);
    if (!item) return;
    try {
      const appliedCoupon = cartData?.appliedCoupon?.code || null;
      const res = await fetch(`${API_BASE}/update`, {
        method: "PUT", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: item.productId,
          variantSku: item.selectedVariant?.sku || null,
          quantity: newQty,
          discount: appliedCoupon,
          cartItemId: item.cartItemId,
          cartId: item.cartItemId,
        }),
      });
      if (!res.ok) throw new Error("Failed to update quantity");
      sessionStorage.setItem("cartPendingToast", JSON.stringify({ message: "Cart updated successfully!", type: "success" }));
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert("Failed to update quantity. Please try again.");
      window.location.reload();
    }
  };

  // ── remove item ─────────────────────────────────────────────────────────────
  const handleRemoveByProductId = async (productId, variantSku = null, cartItemId = null) => {
    if (!productId) return;
    setShowPointsConfetti(false);
    setCouponMessage("");
    try {
      const params = new URLSearchParams();
      if (variantSku) params.append("variantSku", variantSku);
      if (cartItemId) params.append("cartItemId", cartItemId);
      const url = params.toString()
        ? `${API_BASE}/remove/${productId}?${params.toString()}`
        : `${API_BASE}/remove/${productId}`;
      const res = await fetch(url, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Server failed to remove item");
      sessionStorage.setItem("cartPendingToast", JSON.stringify({ message: "Item removed from cart.", type: "success" }));
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert("Failed to remove item from cart.");
      window.location.reload();
    }
  };

  // ── coupon handlers ─────────────────────────────────────────────────────────
  // const handleCouponSubmit = async (code) => {
  //   if (!code) { setCouponMessage("Please enter a coupon code."); setCouponMessageColor("warning"); return; }
  //   try {
  //     await fetchCart(code);
  //     localStorage.setItem("appliedCoupon", code);
  //     setCouponMessage(`Coupon ${code} applied successfully!`);
  //     setCouponMessageColor("success");
  //     setShowCouponModal(false);
  //     setManualCoupon("");
  //   } catch { setCouponMessage("Failed to apply coupon."); setCouponMessageColor("danger"); }
  // };





  const handleCouponSubmit = async (code) => {
    setShowPointsConfetti(false);
    if (!code) {
      setCouponMessage("Please enter a coupon code.");
      setCouponMessageColor("warning");
      return;
    }

    const trimmedCode = code.trim().toLowerCase();
    if (cartData?.appliedCoupon?.code && cartData.appliedCoupon.code.trim().toLowerCase() === trimmedCode) {
      setCouponMessage("Coupon already applied!");
      setCouponMessageColor("warning");
      return;
    }

    try {
      setApplyingCoupon(true);
      setShowApplyAnimation(true);

      // simulate animation duration (you can tweak timing)
      await new Promise((res) => setTimeout(res, 1500));

      await fetchCart(code);
      await syncCartFromBackend();
      localStorage.setItem("appliedCoupon", code);

      // hide animation + modal
      setShowApplyAnimation(false);
      setShowCouponModal(false);
      setManualCoupon("");

      // Save pending toast and reload
      sessionStorage.setItem("cartPendingToast", JSON.stringify({ message: `Coupon ${code} applied successfully!`, type: "success" }));
      window.location.reload();

    } catch {
      setCouponMessage("Failed to apply coupon.");
      setCouponMessageColor("danger");
      setShowApplyAnimation(false);
    } finally {
      setApplyingCoupon(false);
    }
  };



  const handleRemoveCoupon = async () => {
    setShowPointsConfetti(false);
    localStorage.removeItem("appliedCoupon");
    sessionStorage.setItem("cartPendingToast", JSON.stringify({ message: "Coupon removed.", type: "info" }));
    window.location.reload();
  };

  const handleShowDiscountProducts = (coupon) => {
    navigate("/DiscountProductsPage", { state: { coupon, activeCouponTab } });
  };

  // ── checkout ────────────────────────────────────────────────────────────────
  // const handleProceed = async () => {
  //   try {
  //     setInitiating(true);
  //     if (!document.cookie.includes("token=")) {
  //       navigate("/login", { state: { from: "/cartpage", message: "Please login to proceed with checkout" } });
  //       return;
  //     }
  //     const body = {
  //       discountCode: cartData?.appliedCoupon?.code || null,
  //       pointsToUse: cartData?.pointsToUse || 0,
  //       giftCardCode: cartData?.giftCardApplied?.code || null,
  //       giftCardPin: cartData?.giftCardApplied?.pin || null,
  //       giftCardAmount: cartData?.giftCardApplied?.amount || 0,
  //       taxableAmount: cartData?.taxableAmount || 0,
  //       gstAmount: cartData?.gstAmount || 0,
  //       gstRate: cartData?.gstRate || "0%",
  //     };
  //     const res = await fetch(INITIATE_ORDER_API, {
  //       method: "POST", credentials: "include",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify(body),
  //     });
  //     if (!res.ok) { if (res.status === 401) navigate("/login"); throw new Error("Failed to initiate order"); }
  //     const orderData = await res.json();
  //     navigate("/AddressSelection", {
  //       state: {
  //         orderId: orderData.orderId,
  //         cartItems: cartData.cart,
  //         priceDetails: {
  //           bagMrp: cartData.bagMrp, bagDiscount: cartData.bagDiscount,
  //           autoDiscount: cartData.autoDiscount, couponDiscount: cartData.couponDiscount,
  //           shipping: cartData.shipping, taxableAmount: cartData.taxableAmount,
  //           gstRate: cartData.gstRate, gstAmount: cartData.gstAmount,
  //           gstMessage: cartData.gstMessage, payable: cartData.payable,
  //           appliedCoupon: cartData.appliedCoupon, totalSavings: cartData.totalSavings,
  //           savingsMessage: cartData.savingsMessage,
  //         },
  //       },
  //     });
  //   } catch (err) {
  //     console.error("Checkout Error:", err);
  //     alert(err.message || "Something went wrong during checkout.");
  //   } finally {
  //     setInitiating(false);
  //   }
  // };



  const handleProceed = async () => {
    const effectiveItemIds = selectedCartItems.map(i => i.cartItemId);
    if (effectiveItemIds.length === 0) {
      alert("Please select at least one item to proceed to checkout.");
      return;
    }

    if (selectedStockOffender) {
      alert(`Cannot checkout: ${selectedStockOffender.name} is out of stock. Please deselect it to proceed.`);
      return;
    }

    try {
      setInitiating(true);

      // 🔐 Check login first
      if (!user || user.guest || !user.authenticated) {
        setInitiating(false);
        toast.info("Please log in to proceed with checkout", { toastId: "checkout-login-required" });
        navigate("/login", {
          state: {
            from: "/AddressSelection",
            message: "Please log in to proceed with checkout",
          },
        });
        return;
      }

      const body = {
        discountCode: cartData?.appliedCoupon?.code || null,
        pointsToUse: summaryPricing.pointsDiscount > 0 ? (cartData?.wallet?.pointsUsed || Math.round(summaryPricing.pointsDiscount / (cartData?.wallet?.pointsRate || 0.1))) : 0,
        giftCardCode: cartData?.giftCardApplied?.code || null,
        giftCardPin: cartData?.giftCardApplied?.pin || null,
        giftCardAmount: cartData?.giftCardApplied?.amount || 0,
        taxableAmount: summaryPricing.taxableAmount || 0,
        gstAmount: summaryPricing.gstAmount || 0,
        gstRate: summaryPricing.gstRate || "0%",
        selectedCartItemIds: effectiveItemIds,
      };

      const res = await fetch(INITIATE_ORDER_API, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        if (res.status === 401) {
          setInitiating(false);
          toast.info("Please log in to proceed with checkout", { toastId: "checkout-login-required" });
          navigate("/login", {
            state: {
              from: "/AddressSelection",
              message: "Please log in to proceed with checkout",
            },
          });
          return;
        }
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || "Failed to initiate order");
      }

      const orderData = await res.json();

      // 🧠 Add delay BEFORE redirect (smooth UX)
      setTimeout(() => {
        navigate("/AddressSelection", {
          state: {
            orderId: orderData.orderId,
            selectedCartItemIds: selectedCartItemIds,
            cartItems: selectedCartItems,
            priceDetails: {
              bagMrp: summaryPricing.bagMrp,
              bagDiscount: summaryPricing.bagDiscount,
              autoDiscount: cartData.autoDiscount || 0,
              couponDiscount: summaryPricing.couponDiscount,
              pointsDiscount: summaryPricing.pointsDiscount,
              pointsUsed: summaryPricing.pointsDiscount > 0 ? (cartData?.wallet?.pointsUsed || Math.round(summaryPricing.pointsDiscount / (cartData?.wallet?.pointsRate || 0.1))) : 0,
              referralPointsUsed: summaryPricing.pointsDiscount > 0 ? (cartData?.wallet?.pointsUsed || Math.round(summaryPricing.pointsDiscount / (cartData?.wallet?.pointsRate || 0.1))) : 0,
              shipping: summaryPricing.shipping,
              shippingMessage: summaryPricing.shippingMessage,
              convenienceFee: summaryPricing.convenienceFee,
              brandCharges: summaryPricing.brandCharges,
              taxableAmount: summaryPricing.taxableAmount,
              gstRate: summaryPricing.gstRate,
              gstAmount: summaryPricing.gstAmount,
              gstMessage: summaryPricing.gstMessage,
              payable: summaryPricing.payable,
              appliedCoupon: cartData.appliedCoupon,
              totalSavings: summaryPricing.totalSavings,
              savingsMessage: summaryPricing.savingsMessage,
            },
          },
        });
      }, 1500); // 🔥 control loader duration here

    } catch (err) {
      console.error("Checkout Error:", err);
      alert(err.message || "Something went wrong during checkout.");
      setInitiating(false);
    }
  };

  // ── Pending toast check on mount ─────────────────────────────────────────────
  useEffect(() => {
    const pendingToast = sessionStorage.getItem("cartPendingToast");
    if (pendingToast) {
      try {
        const { message, type } = JSON.parse(pendingToast);
        if (type === "success") {
          toast.success(message);
        } else if (type === "error") {
          toast.error(message);
        } else if (type === "info") {
          toast.info(message);
        } else if (type === "warning") {
          toast.warn(message);
        }
      } catch (e) {
        console.error("Error showing pending toast:", e);
      }
      sessionStorage.removeItem("cartPendingToast");
    }
  }, []);

  // ── mount ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      const applyCode = location.state?.applyCouponCode;
      const savedCoupon = localStorage.getItem("appliedCoupon");
      if (applyCode) await fetchCart(applyCode);
      else if (savedCoupon) await fetchCart(savedCoupon);
      else await fetchCart();
      await syncCartFromBackend();
    };
    load();
    fetchRecommendations();
  }, []);

  // ── Handle pending cart action after login ───────────────────────────────────
  useEffect(() => {
    const handlePendingCartAction = async () => {
      if (!user || user.guest) return; // Wait until authenticated user is loaded

      const pendingActionStr = localStorage.getItem("pendingCartAction");
      if (pendingActionStr) {
        try {
          const { type, productId, sku } = JSON.parse(pendingActionStr);
          localStorage.removeItem("pendingCartAction");

          if (type === "move-to-wishlist") {
            const res = await fetch(`https://beauty.joyory.com/api/user/cart/${productId}/move-to-wishlist`, {
              method: "POST",
              credentials: "include",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ sku }),
            });

            if (res.ok) {
              sessionStorage.setItem("cartPendingToast", JSON.stringify({ message: "Product moved to wishlist successfully!", type: "success" }));
              window.location.reload();
            } else {
              console.error("Failed to move item to wishlist");
            }
          }
        } catch (e) {
          console.error("Error executing pending cart action:", e);
        }
      }
    };
    handlePendingCartAction();
  }, [user, syncWishlist]);

  // ── Auto-clear coupon message ──────────────────────────────────────────────
  useEffect(() => {
    if (couponMessage) {
      const timer = setTimeout(() => {
        setCouponMessage("");
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [couponMessage]);

  // ── Clear reward points from localStorage if cart is empty ─────────────────
  useEffect(() => {
    if (cartData && cartData.cart.length === 0 && cartData.freebies?.length === 0) {
      localStorage.removeItem("useRewardPoints");
      localStorage.removeItem("rewardPointsAmount");
      localStorage.removeItem("appliedCoupon");
      setUsePoints(false);
      setPointsToUseState(0);
    }
  }, [cartData]);

  // ── Clean up showPointsConfetti localStorage key ───────────────────────────
  useEffect(() => {
    if (localStorage.getItem("showPointsConfetti") === "true") {
      setShowPointsConfetti(true);
      const timer = setTimeout(() => {
        setShowPointsConfetti(false);
      }, 3000);
      localStorage.removeItem("showPointsConfetti");
      return () => clearTimeout(timer);
    }
  }, []);

  // ── loading / empty states ──────────────────────────────────────────────────
  if (loading)
    return (
      <div
        className="fullscreen-loader page-title-main-name"
        style={{
          minHeight: "100vh",
          width: "100%",
        }}
      >
        <div className="text-center">
          <DotLottieReact className='foryoulanding-css'
            src="https://lottie.host/73673e65-df58-41a5-87e7-b837c5d00fe8/dJVGVbJuYJ.lottie"
            loop
            autoplay
          />
          <p className="text-muted mb-0">
            Please wait while we prepare the best products for you...
          </p>
        </div>
      </div>
    );

  if (!cartData || (cartData.cart.length === 0 && cartData.freebies?.length === 0)) {
    return (
      <>
        <Header />
        <div className="container mt-0 pt-xl-5">
          <div className="p-4 text-center mt-5 cartpage-empty-Main-section">
            <h2 className="page-title-main-name cartpage-titles playfair-font-bold">Oops!</h2>
            <h5 className="mb-2 page-title-main-name empty-cart-message">Your cart is empty 🛒</h5>
            <button
              className="page-title-main-name Shop-now-Button"
              onClick={() => navigate("/")}
            >
              Shop Now
            </button>
          </div>

          {/* ✅ ADD FROM HERE */}
          <div className="container mt-4">
            {!recoLoading && recommendations.length > 0 && (
              <div className="mt-4">
                {recommendations.map((section) => {
                  const filteredProducts = (section.products || []).filter((product) => {
                    if (!product) return false;

                    const variants = product.variants || [];
                    if (variants.length > 0) {
                      return variants.some((v) => (v.stock ?? 0) > 0);
                    }

                    return (product.stock ?? 0) > 0;
                  });

                  if (filteredProducts.length === 0) return null;

                  return (
                    <CartRecommendationSection
                      key={section.key}
                      sectionKey={section.key}
                      title={section.title || "Trending Products"}
                      products={filteredProducts}
                      navigate={navigate}
                      user={user}
                      onAddToCartSuccess={handleAddToCartSuccess}
                    />
                  );
                })}
              </div>
            )}
          </div>
          {/* ✅ END HERE */}
        </div>
        <Footer />
      </>
    );
  }

  // ── render ──────────────────────────────────────────────────────────────────
  return (
    <>


      {initiating && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "#fff",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
          }}
        >
          <DotLottieReact
            src="https://lottie.host/73673e65-df58-41a5-87e7-b837c5d00fe8/dJVGVbJuYJ.lottie"
            loop
            autoplay
            style={{ width: "250px" }}
          />
          <p className="mt-3 text-muted">Preparing your checkout...</p>
        </div>
      )}
      <Header />
      {/* <ToastContainer position="top-right" autoClose={3000} /> */}
      <div className="container-lg Conatiner-fluid mt-0 pt-xl-5">
        <h2 className="page-title-main-name mb-4 cartpage-titlesss pt-lg-3 mt-0 mt-md-4 pt-5">Your Cart</h2>
        <div className="row">

          {/* ── Left column: cart items + freebies + recommendations ── */}
          <div className="col-xxl-8 col-12">
            {/* ── Selective checkout toolbar ── */}
            {cartData.cart.length > 0 && (
              <div className="cart-selection-toolbar d-flex align-items-center justify-content-between mb-3">
                <div className="d-flex align-items-center gap-3">
                  <label className={`joyory-checkbox-container m-0 d-flex align-items-center gap-2 ${selectableItems.length === 0 ? 'disabled' : ''}`} style={{ cursor: selectableItems.length > 0 ? "pointer" : "not-allowed" }}>
                    <input
                      type="checkbox"
                      ref={selectAllCheckboxRef}
                      checked={selectedCartItems.length === selectableItems.length && selectableItems.length > 0}
                      disabled={selectableItems.length === 0}
                      onChange={handleToggleSelectAll}
                      aria-label="Select all cart items for checkout"
                    />
                    <span className="joyory-checkbox-checkmark"></span>
                    <span className="fw-semibold text-dark page-title-main-name" style={{ fontSize: "14px" }}>
                      Select All ({selectableItems.length})
                    </span>
                  </label>
                  <span className="text-muted page-title-main-name d-none d-sm-inline" style={{ fontSize: "13px" }}>
                    {selectedCartItems.length} of {cartData.cart.length} item{cartData.cart.length > 1 ? "s" : ""} selected for checkout
                  </span>
                </div>

                <div className="d-flex align-items-center gap-2">
                  <span className="text-muted page-title-main-name small d-none d-md-inline">Selected:</span>
                  <span className="fw-bold text-dark page-title-main-name" style={{ fontSize: "14px" }}>
                    {selectedCartItems.length} item{selectedCartItems.length === 1 ? "" : "s"} (₹{summaryPricing.subTotal.toFixed(2)})
                  </span>
                </div>
              </div>
            )}

            {brandSections.map((section) => {
              const sectionSelectable = section.items.filter((i) => i.stockStatus !== "out_of_stock" && i.canCheckout !== false);
              const sectionSelectedCount = sectionSelectable.filter((i) => selectedCartItems.some((si) => si.cartItemId === i.cartItemId)).length;
              const charges = sectionSelectedCount > 0 ? brandChargeById.get(section.brandId || "") : null;
              const next = charges?.nextShipping;
              const progress = next ? Math.min(100, Math.round((charges.subtotal / next.minSubtotal) * 100)) : 100;
              return (
            <div key={section.key} className="cart-brand-section mb-3" data-testid="cart-brand-section">
              <div className="cart-brand-header">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  <label className={`joyory-checkbox-container m-0 d-flex align-items-center gap-2 ${sectionSelectable.length === 0 ? "disabled" : ""}`} style={{ cursor: sectionSelectable.length ? "pointer" : "not-allowed" }}>
                    <input
                      type="checkbox"
                      checked={sectionSelectable.length > 0 && sectionSelectedCount === sectionSelectable.length}
                      disabled={sectionSelectable.length === 0}
                      onChange={() => handleToggleSelectBrand(section)}
                      aria-label={`Select all ${section.name} items for checkout`}
                    />
                    <span className="joyory-checkbox-checkmark"></span>
                    <span className="cart-brand-name page-title-main-name">{section.name}</span>
                  </label>
                  {brandSections.length > 1 && (
                    <span className="cart-brand-ships page-title-main-name">
                      <i className="bi bi-box-seam me-1" aria-hidden="true"></i>Ships separately
                    </span>
                  )}
                </div>
                {charges && (charges.message || charges.shippingCharge > 0) && (
                  <div className="cart-brand-delivery page-title-main-name">
                    {next ? (
                      <>
                        <div className="cart-brand-nudge"><i className="bi bi-truck me-1" aria-hidden="true"></i>{charges.message}</div>
                        <div className="cart-brand-progress" aria-hidden="true"><div className="cart-brand-progress-fill" style={{ width: `${progress}%` }}></div></div>
                      </>
                    ) : charges.shippingCharge === 0 ? (
                      <div className="cart-brand-nudge cart-brand-nudge-done"><i className="bi bi-check-circle me-1" aria-hidden="true"></i>{charges.message}</div>
                    ) : null}
                  </div>
                )}
              </div>
            <ul className="list-group">
              {section.items.map((item) => {
                const variant = item.selectedVariant || {};
                const shadeName = variant.shadeName || variant.name;
                const shadeHex = variant.hex;
                const isOutOfStock = item.stockStatus === "out_of_stock" || item.canCheckout === false;
                const isSelected = !isOutOfStock && selectedCartItems.some(si => si.cartItemId === item.cartItemId);
                return (
                  <li key={item.cartItemId} className={`list-group-item d-flex justify-content-between align-items-end border-black ${isSelected ? 'cart-item-selected' : ''} ${isOutOfStock ? 'cart-item-out-of-stock opacity-75' : ''}`}>
                    <div className="d-flex align-items-center gap-2 flex-grow-1" style={{ cursor: "pointer", minWidth: 0 }} onClick={() => navigate(`/product/${getCleanProductSlug(item)}`)}>
                      {/* Checkbox wrapper */}
                      <div
                        className="cart-item-checkbox-wrapper pe-1 flex-shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label className={`joyory-checkbox-container m-0 ${isOutOfStock ? 'disabled' : ''}`} style={{ cursor: isOutOfStock ? "not-allowed" : "pointer" }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={isOutOfStock}
                            onChange={() => !isOutOfStock && handleToggleSelectItem(item.cartItemId)}
                            aria-label={`Select ${item.name} for checkout`}
                          />
                          <span className="joyory-checkbox-checkmark"></span>
                        </label>
                      </div>

                      <img src={item.image} alt={item.name} style={{ width: "80px", height: "80px", objectFit: "cover", borderRadius: "8px", flexShrink: 0 }} />
                      <div className="w-75 flex-grow-1" style={{ minWidth: 0 }}>
                        <strong className="page-title-main-name">
                          {item.name}
                        </strong>
                        {isOutOfStock && (
                          <div className="small text-danger fw-semibold page-title-main-name">{item.stockMessage || "Out of stock"}</div>
                        )}
                        <div className="small d-flex align-items-center page-title-main-name">
                          {variant.originalPrice && variant.originalPrice > item.price ? (
                            <>
                              <span className="fw-bold me-1">₹{item.price}</span>
                              <span className="text-muted text-decoration-line-through">₹{variant.originalPrice}</span>
                            </>
                          ) : (
                            <span className="fw-400 page-title-main-name">₹{item.price}</span>
                          )}
                          <div className="ms-2">
                            {item.discounts?.length > 0 && (
                              <ul className="mt-1 small text-success p-0 m-0 page-title-main-name" type="none">
                                {item.discounts.map((d) => (
                                  <li key={`${item.cartItemId}-${d.type}-${d.note}`} className="backgound-colors-discount page-title-main-name">
                                    <i className="bi bi-tag page-title-main-name"></i>&nbsp;
                                    {d.note || `${d.type} - ₹${d.amount} off`}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="d-flex align-items-center gap-2 page-title-main-name justify-content-between" style={{ margin: "5px 0" }}>
                      <div className="border-for-minu-plush">
                        <button className="btn btn-sm btn-outline-secondary page-title-main-name" style={{ border: "none", background: "#FFF", boxShadow: "none" }} onClick={() => handleQuantityChange(item.cartItemId, item.quantity - 1)} disabled={item.stockStatus === "out_of_stock"}>−</button>
                        <span className={`px-2 ${item.stockStatus === "out_of_stock" ? "text-muted text-decoration-line-through" : ""} page-title-main-name`}>{item.quantity}</span>
                        <button className="btn btn-sm btn-outline-secondary page-title-main-name" style={{ border: "none", background: "#FFF", boxShadow: "none" }} onClick={() => handleQuantityChange(item.cartItemId, item.quantity + 1)} disabled={item.stockStatus === "out_of_stock"}>+</button>
                      </div>
                      {item.promoDiscount > 0 && isSelected ? (
                        <span className="d-inline-flex flex-column align-items-end page-title-main-name">
                          <span className="text-muted text-decoration-line-through small">₹{item.subTotal.toFixed(2)}</span>
                          <span className="fw-bold">₹{Math.max(0, item.subTotal - item.promoDiscount).toFixed(2)}</span>
                        </span>
                      ) : (
                        <span className={`fw-bold page-title-main-name ${item.stockStatus === "out_of_stock" ? "text-muted" : ""}`}>₹{item.subTotal.toFixed(2)}</span>
                      )}
                      <button onClick={() => handleShowConfirm(item)} className="btn btn-outline-danger" title="Remove item from cart">
                        <i className="bi bi-trash3"></i>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
              {charges && (
                <div className="cart-brand-footer page-title-main-name">
                  <span>Delivery from {section.name}</span>
                  <span className="d-inline-flex align-items-center gap-2">
                    {charges.shippingCharge > 0 ? (
                      <span className="fw-semibold">₹{charges.shippingCharge.toFixed(2)}</span>
                    ) : (
                      <span className="shipping-free-badge">FREE</span>
                    )}
                    {charges.convenienceFee > 0 && (
                      <span className="text-muted">+ ₹{charges.convenienceFee.toFixed(2)} convenience fee</span>
                    )}
                  </span>
                </div>
              )}
            </div>
              );
            })}

            {/* Free Gifts */}
            {cartData.freebies?.length > 0 && (
              <div className="mt-4">
                <h5 className="ms-3 page-title-main-name">Free Gifts 🎁</h5>
                <ul className="list-group">
                  {cartData.freebies.map((freebie, idx) => {
                    const fv = freebie.variant || {};
                    const img = fv.images?.[0] || fv.image || "/placeholder.png";
                    return (
                      <li key={idx} className="list-group-item d-flex align-items-center gap-3">
                        <img src={img} alt={freebie.name} style={{ width: "80px", height: "80px", objectFit: "cover", borderRadius: "8px" }} />
                        <div>
                          <strong className="page-title-main-name">{freebie.name}</strong>
                          {freebie.qty > 1 && <div className="small page-title-main-name">Quantity: {freebie.qty}</div>}
                          <div className="text-success fw-bold page-title-main-name">FREE</div>
                          {freebie.message && <div className="small text-muted page-title-main-name">{freebie.message}</div>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Reco loading skeleton */}
            {recoLoading && (
              <div className="mt-5 d-flex gap-3" style={{ overflowX: "hidden" }}>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} style={{ minWidth: "200px" }}>
                    <div className="bg-light rounded" style={{ height: "200px", marginBottom: "8px" }} />
                    <div className="bg-light rounded" style={{ height: "16px", marginBottom: "6px", width: "60%" }} />
                    <div className="bg-light rounded" style={{ height: "14px", width: "40%" }} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Right column: Joy Points & Order Summary ── */}
          <div className="col-xxl-4 col-12 mt-4 mt-lg-0">
            <div className="border-color-width">
              {/* ── Use Joy Points Widget (Joyory Reward Points) ── */}
              <div className="reward-points-card">
                <div className="reward-points-header">
                  <div className="reward-points-title m-0">
                    <div className="reward-points-icon-wrapper">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="gold-coin-svg">
                        <circle cx="12" cy="12" r="10" fill="url(#goldGradient)" stroke="#D4AF37" strokeWidth="1.5" />
                        <circle cx="12" cy="12" r="7" fill="none" stroke="#F3E5C8" strokeWidth="1" strokeDasharray="3 2" />
                        <path d="M12 7.5 L13.35 10.65 L16.8 11.15 L14.3 13.6 L14.9 17.05 L12 15.4 L9.1 17.05 L9.7 13.6 L7.2 11.15 L10.65 10.65 Z" fill="#8A6D1C" />
                        <defs>
                          <linearGradient id="goldGradient" x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#FFE082" />
                            <stop offset="50%" stopColor="#FFB300" />
                            <stop offset="100%" stopColor="#FFA000" />
                          </linearGradient>
                        </defs>
                      </svg>
                    </div>
                    <div>
                      <div className="d-flex align-items-center gap-2">
                        <span className="reward-points-title-text fw-bold">Use Joy Points</span>
                        <span className="badge bg-warning text-dark px-2 py-0" style={{ fontSize: "10px", fontWeight: "600" }}>10 pts = ₹1</span>
                      </div>
                      <small className="text-muted d-block" style={{ fontSize: "11px" }}>Joyory Reward Points</small>
                    </div>
                  </div>

                  {/* Toggle Switch (Only for logged-in users with points) */}
                  {user && !user.guest && (cartData?.wallet?.rewardPoints || 0) > 0 && (
                    <div className="reward-points-toggle-wrapper">
                      <div
                        className="form-check form-switch m-0"
                        title={
                          summaryPricing.subTotal < 499
                            ? `Joy Points can only be used on orders ₹499 and above. Add ₹${Math.max(0, 499 - summaryPricing.subTotal).toFixed(0)} more to unlock.`
                            : "Redeem Joy Points"
                        }
                      >
                        <input
                          className="form-check-input reward-switch-input"
                          type="checkbox"
                          id="useRewardPointsCheckbox"
                          checked={usePoints && summaryPricing.subTotal >= 499}
                          disabled={summaryPricing.subTotal < 499}
                          onChange={async (e) => {
                            const checked = e.target.checked;
                            localStorage.setItem("useRewardPoints", checked ? "true" : "false");
                            setUsePoints(checked);

                            const pointsToUse = checked ? (cartData?.wallet?.rewardPoints || 99999999) : 0;
                            setPointsToUseState(pointsToUse);

                            if (checked) {
                              localStorage.setItem("rewardPointsAmount", String(pointsToUse));
                              setShowPointsConfetti(true);
                              setTimeout(() => setShowPointsConfetti(false), 4000);
                            } else {
                              localStorage.removeItem("rewardPointsAmount");
                              setShowPointsConfetti(false);
                            }

                            try {
                              const savedCoupon = localStorage.getItem("appliedCoupon");
                              await fetchCart(savedCoupon, true, pointsToUse);
                              await syncCartFromBackend();
                            } catch (err) {
                              console.error("Error updating cart points:", err);
                            }
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="reward-points-body mt-3">
                  {/* Case 1: Guest / Unauthenticated */}
                  {(!user || user.guest) ? (
                    <div className="guest-points-box text-start">
                      <p className="mb-2 text-muted" style={{ fontSize: "12px", lineHeight: "1.4" }}>
                        Have Joy Points? Log in to view your points balance and redeem them on orders <strong>₹499 & above</strong>.
                      </p>
                      <button
                        type="button"
                        className="btn btn-outline-dark btn-sm py-1 px-3 fw-semibold"
                        style={{ fontSize: "12px", borderRadius: "6px" }}
                        onClick={() => navigate("/login", { state: { from: "/cartpage" } })}
                      >
                        Log In to Use Points
                      </button>
                      <div className="mt-2 text-success" style={{ fontSize: "11px", fontWeight: "500" }}>
                        ✨ Earn Joy Points equal to your order value after purchase!
                      </div>
                    </div>
                  ) : (
                    /* Case 2: Logged-in User */
                    <>
                      <div className="reward-points-balance-info d-flex align-items-center justify-content-between">
                        <span className="reward-points-label">Available Balance</span>
                        <div className="reward-points-badge">
                          <span className="reward-points-count">{cartData?.wallet?.rewardPoints || 0}</span>
                          <span className="reward-points-unit">pts</span>
                        </div>
                      </div>

                      <div className="reward-points-value-info mt-1">
                        <span className="reward-points-value-text">
                          Worth <strong className="reward-points-value-amount">₹{(cartData?.wallet?.pointsValue || 0).toFixed(2)}</strong>
                        </span>
                      </div>

                      {/* Warnings / Messages */}
                      {(cartData?.wallet?.rewardPoints || 0) <= 0 ? (
                        <div className="reward-points-message msg-info mt-2 p-2 rounded text-start" style={{ fontSize: "12px" }}>
                          ℹ️ You have 0 Joy Points. You'll earn ~<strong>{Math.floor(summaryPricing.payable || 0)} Joy Points</strong> on this order!
                        </div>
                      ) : summaryPricing.subTotal < 499 ? (
                        <div className="reward-points-warning mt-3 d-flex align-items-start gap-2">
                          <span className="warning-icon">⚠️</span>
                          <span className="warning-text">
                            Joy Points can only be used on orders ₹499 and above. Add ₹<strong>{Math.max(0, 499 - summaryPricing.subTotal).toFixed(0)}</strong> more to redeem!
                          </span>
                        </div>
                      ) : usePoints && summaryPricing.pointsDiscount > 0 ? (
                        <div className="reward-points-message msg-success mt-3 p-2 rounded text-center fw-semibold">
                          🎉 Applied ₹{summaryPricing.pointsDiscount.toFixed(2)} from your Joy Points! (Max 50% order discount allowed)
                        </div>
                      ) : (
                        <div className="text-muted mt-2" style={{ fontSize: "11px" }}>
                          👉 Turn on the toggle switch above to apply your Joy Points discount.
                        </div>
                      )}

                      {/* Earning Preview */}
                      {summaryPricing.payable > 0 && (
                        <div className="points-earning-row mt-2 d-flex align-items-center justify-content-between">
                          <span>✨ Earning on this order:</span>
                          <span className="text-success fw-bold">+{Math.floor(summaryPricing.payable)} Joy Points</span>
                        </div>
                      )}
                    </>
                  )}

                  {/* Rules Accordion / Dropdown */}
                  <div className="mt-2 text-end">
                    <button
                      type="button"
                      className="points-rules-btn"
                      onClick={() => setShowPointsRules(!showPointsRules)}
                    >
                      {showPointsRules ? "Hide rules ▲" : "Joy Points Rules ▼"}
                    </button>
                  </div>

                  {showPointsRules && (
                    <div className="points-rules-box mt-2">
                      <div className="fw-semibold text-dark mb-1">Joy Points Rules & Benefits:</div>
                      <div>• <strong>10 Joy Points = ₹1</strong> (1 pt = ₹0.10 discount).</div>
                      <div>• Redeemable on orders of <strong>₹499 and above</strong>.</div>
                      <div>• Points can cover up to <strong>50%</strong> of the order value (you pay min 50% real money).</div>
                      <div>• <strong>Cashback:</strong> Get Joy Points equal to what you spend (up to 20% cashback) credited to your wallet!</div>
                    </div>
                  )}
                </div>
              </div>
              <hr className="border-color-blacks" />

              <h5 className="ms-3 fs-5 fw-600 page-title-main-name mt-3">Order Summary</h5>
              <hr className="border-color-blacks" />


              <div className="mb-3 page-title-main-name">
                <div className="d-flex justify-content-between mb-1 margin-left-right-repert">
                  <span className="page-title-main-name">Bag MRP :</span>
                  <span className="page-title-main-name">₹{summaryPricing.bagMrp?.toFixed(2) || "0.00"}</span>
                </div>
                {summaryPricing.bagDiscount > 0 && (
                  <div className="d-flex justify-content-between mb-1 text-success margin-left-right-repert">
                    <span className="page-title-main-name text-black">Bag Discount :</span>
                    <span className="page-title-main-name">-₹{summaryPricing.bagDiscount?.toFixed(2) || "0.00"}</span>
                  </div>
                )}
                {(cartData?.multiBuyOffers || []).map((offer) => {
                  // Offers come back for the selected items, so they match what checkout charges.
                  const showApplied = Boolean(offer.applied);
                  if (!showApplied && !offer.next) return null;
                  return (
                    <div key={offer.promoId} className="margin-left-right-repert mb-2 small page-title-main-name">
                      {showApplied && (
                        <div className="text-success">
                          <i className="bi bi-tag-fill me-1" aria-hidden="true"></i>{offer.applied.message}
                        </div>
                      )}
                      {offer.next && (
                        <div className="text-muted">
                          <i className="bi bi-plus-circle me-1" aria-hidden="true"></i>{offer.next.message}
                          {offer.name ? <> ({offer.name})</> : null}
                        </div>
                      )}
                    </div>
                  );
                })}
                <div className="d-flex justify-content-between align-items-start mb-1 shipping-margin-left-right" data-testid="summary-shipping">
                  <div className="d-block">
                    <span className="page-title-main-name">Shipping :</span>
                    {summaryPricing.shippingMessage && (
                      <div className="shipping-promo-message mb-2 page-title-main-name">
                        <i className="bi bi-truck me-1"></i>{summaryPricing.shippingMessage}
                      </div>
                    )}
                  </div>
                  <span className="d-inline-flex align-items-center gap-2 flex-shrink-0 shipping-price-group">
                    {summaryPricing.shipping > 0 ? (
                      <span className="page-title-main-name fw-semibold">₹{summaryPricing.shipping.toFixed(2)}</span>
                    ) : summaryPricing.itemCount > 0 ? (
                      <>
                        <span className="shipping-free-zero">₹0.00</span>
                        <span className="shipping-free-badge">FREE</span>
                      </>
                    ) : (
                      <span className="shipping-free-zero">₹0.00</span>
                    )}
                  </span>
                </div>
                {summaryPricing.brandCharges?.length > 1 && summaryPricing.shipping > 0 && (
                  <div className="summary-brand-breakdown shipping-margin-left-right mb-2 page-title-main-name" data-testid="summary-brand-breakdown">
                    {summaryPricing.brandCharges.map((g) => (
                      <div key={g.brandId || g.brandName} className="d-flex justify-content-between">
                        <span>{g.brandName}</span>
                        <span>{g.shippingCharge > 0 ? `₹${g.shippingCharge.toFixed(2)}` : "Free"}</span>
                      </div>
                    ))}
                  </div>
                )}
                {summaryPricing.convenienceFee > 0 && (
                  <div className="d-flex justify-content-between mb-1 margin-left-right-repert page-title-main-name" data-testid="summary-convenience">
                    <span>Convenience fee :</span>
                    <span>₹{summaryPricing.convenienceFee.toFixed(2)}</span>
                  </div>
                )}
                {summaryPricing.couponDiscount > 0 && (
                  <div className="d-flex justify-content-between mb-1 text-success margin-left-right-repert pb-2 page-title-main-name">
                    <span>Coupon Discount:</span>
                    <span>-₹{summaryPricing.couponDiscount?.toFixed(2) || "0.00"}</span>
                  </div>
                )}

                <hr className="border-color-blacks" />
                <div className="d-flex justify-content-between mb-1 pt-2 margin-left-right-repert">
                  <span className="font-weight-in-tablable-amount page-title-main-name">Taxable Amount :</span>
                  <span className="fw-semibold page-title-main-name">₹{summaryPricing.taxableAmount?.toFixed(2) || "0.00"}</span>
                </div>
                <div className="d-flex justify-content-between mb-1 margin-left-right-repert page-title-main-name">
                  <span className="page-title-main-name">GST ({summaryPricing.gstRate})</span>
                  <span className="page-title-main-name">+₹{summaryPricing.gstAmount?.toFixed(2) || "0.00"}</span>
                </div>
                {usePoints && summaryPricing.pointsDiscount > 0 && (
                  <div className="d-flex justify-content-between mb-1 text-success margin-left-right-repert pb-2 page-title-main-name">
                    <span>Points Discount:</span>
                    <span>-₹{summaryPricing.pointsDiscount.toFixed(2)}</span>
                  </div>
                )}
                {/* {cartData.gstMessage && (
                  <div className="small text-muted mb-2 margin-left-right-repert page-title-main-name">
                    <i className="bi bi-receipt me-1"></i>{cartData.gstMessage}
                  </div>
                )} */}
                <hr className="border-color-blacks" />
                <div className="d-flex justify-content-between mb-3 pt-2 margin-left-right-repert align-items-center">
                  <span className="fw-semibold fs-6 page-title-main-name">Total Payable :</span>
                  <span className="fw-bold text-primary fs-5 page-title-main-name text-black">₹{summaryPricing.payable?.toFixed(2) || "0.00"}</span>
                </div>
                <hr className="border-color-blacks" />
                {summaryPricing.savingsMessage && (
                  <div className="py-2 small margin-left-right-repert page-title-main-name">
                    {/* <i className="bi bi-coin me-1"></i> */}
                    {summaryPricing.savingsMessage}
                  </div>
                )}
              </div>

              {cartData.appliedCoupon?.code && (
                <div className="applied-coupon-box">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <strong>Applied Coupon:</strong> <br /> {cartData.appliedCoupon.code}
                      {cartData.appliedCoupon.discount && <span className="ms-2">- ₹{cartData.appliedCoupon.discount} off</span>}
                    </div>
                    <button className="applied-coupon-remove-btn" onClick={handleRemoveCoupon}>Remove</button>
                  </div>
                </div>
              )}

              {selectedStockOffender && (
                <Alert variant="warning" className="mb-2">
                  <strong>{selectedStockOffender.name || "Item"}</strong>{" – "}{selectedStockOffender.stockMessage || "Item is out of stock. Please deselect it to proceed."}
                </Alert>
              )}

              <button
                className="page-title-main-name bg-black text-white checkout-button w-100 mt-3 py-2 fw-bold"
                onClick={handleProceed}
                disabled={initiating || selectedCartItemIds.length === 0 || !!selectedStockOffender}
              >
                {initiating ? (
                  <><span className="spinner-border spinner-border-sm me-2" role="status"></span>Processing...</>
                ) : selectedCartItemIds.length === 0 ? (
                  <>Select items to checkout</>
                ) : (
                  <><i className="bi bi-lock-fill me-2"></i>Proceed to Checkout (₹{summaryPricing.payable?.toFixed(2)})</>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Recommendations + From Your Wishlist (with filtering) ── */}
      <div className="container">
        {!recoLoading && recommendations.length > 0 && (
          <div className="mt-5">
            {recommendations.map((section) => {
              // Detect wishlist section
              const isWishlistSection =
                section.key === "wishlist" ||
                section.title?.toLowerCase().includes("wishlist");

              // Filter only AVAILABLE products
              const filteredProducts = (section.products || []).filter((product) => {
                if (!product) return false;
                const variants = product.variants || [];
                if (variants.length > 0) {
                  return variants.some((v) => (v.stock ?? 0) > 0);
                }
                return (product.stock ?? 0) > 0;
              });

              // If wishlist section has NO available products, completely hide it
              if (isWishlistSection && filteredProducts.length === 0) {
                return null;
              }

              // Determine which products to render
              const productsToRender = isWishlistSection ? filteredProducts : (section.products || []);

              return (
                <CartRecommendationSection
                  key={section.key}
                  sectionKey={section.key}
                  title={section.title}
                  products={productsToRender}
                  navigate={navigate}
                  user={user}
                  onAddToCartSuccess={handleAddToCartSuccess}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm Remove Modal */}
      <Modal className="page-title-main-name" show={showConfirm} onHide={handleCloseConfirm} centered>
        <Modal.Header style={{ position: 'relative' }}>
          <Modal.Title>Confirm Removal</Modal.Title>
          <button
            type="button"
            onClick={handleCloseConfirm}
            style={{
              position: 'absolute',
              right: '20px',
              top: '12px',
              background: 'none',
              border: 'none',
              fontSize: '28px',
              color: '#000',
              cursor: 'pointer',
              lineHeight: '1',
              padding: '0',
              opacity: '0.8',
              transition: 'opacity 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.opacity = '1'}
            onMouseOut={(e) => e.currentTarget.style.opacity = '0.8'}

            className="removel-cross-btn"
          >
            &times;
          </button>
        </Modal.Header>
        <Modal.Body className="page-title-main-name">Are you sure you want to remove "{itemToRemove?.name}" from your cart?</Modal.Body>
        <Modal.Footer>
          <button
            className="modal-footer-btn"
            onClick={handleConfirmRemove}
            disabled={movingToWishlist}
          >
            Remove
          </button>
          <button
            className="modal-footer-btn"
            onClick={handleMoveToWishlist}
            disabled={movingToWishlist}
          >
            {movingToWishlist ? "Moving..." : "Move to Wishlist"}
          </button>
        </Modal.Footer>
      </Modal>



      {/* Celebratory Confetti Burst */}
      <ConfettiBurst active={showPointsConfetti || (couponMessageColor === "success" && couponMessage.includes("applied successfully"))} />

      {/* Floating Animated Coupon Toast */}
      {couponMessage && (
        <div className="coupon-toast-container">
          <div className={`coupon-toast ${couponMessageColor}`}>
            <span className={`coupon-toast-icon ${couponMessageColor}`}>
              {couponMessageColor === "success" && <i className="bi bi-check-circle-fill text-success"></i>}
              {couponMessageColor === "danger" && <i className="bi bi-x-circle-fill text-danger"></i>}
              {couponMessageColor === "warning" && <i className="bi bi-exclamation-circle-fill text-warning"></i>}
              {couponMessageColor === "info" && <i className="bi bi-info-circle-fill text-info"></i>}
            </span>
            <div className="coupon-toast-content">
              {couponMessage}
            </div>
            <button
              onClick={() => setCouponMessage("")}
              style={{
                background: "none",
                border: "none",
                fontSize: "18px",
                cursor: "pointer",
                padding: "0 0 0 10px",
                marginLeft: "auto",
                display: "flex",
                alignItems: "center",
                color: "#666",
                lineHeight: "1"
              }}
            >
              &times;
            </button>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
};

export default CartPage;






//======================================================Done-Code===========================================================================================
