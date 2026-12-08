import React from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "../../styles/SliderNavButtons.css";

/**
 * Circular Previous / Next slider navigation buttons (hidden on mobile <= 767px).
 */
const SliderNavButtons = ({ swiperInstance, navState, label = "items" }) => (
    <div className="slider-nav-buttons">
        <button
            type="button"
            className="slider-nav-btn"
            onClick={() => swiperInstance?.slidePrev()}
            disabled={!swiperInstance || navState.isBeginning}
            aria-label={`Previous ${label}`}
            title="Previous"
        >
            <FaChevronLeft />
        </button>
        <button
            type="button"
            className="slider-nav-btn"
            onClick={() => swiperInstance?.slideNext()}
            disabled={!swiperInstance || navState.isEnd}
            aria-label={`Next ${label}`}
            title="Next"
        >
            <FaChevronRight />
        </button>
    </div>
);

export default SliderNavButtons;
