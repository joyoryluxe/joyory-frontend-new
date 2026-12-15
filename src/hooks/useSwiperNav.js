import { useState, useCallback, useMemo } from "react";

/**
 * Tracks Swiper navigation state (isBeginning / isEnd) for external prev/next controls.
 */
const useSwiperNav = () => {
    const [swiperInstance, setSwiperInstance] = useState(null);
    const [navState, setNavState] = useState({ isBeginning: true, isEnd: false });

    const syncNavState = useCallback((swiper) => {
        if (!swiper) return;
        setNavState((prev) =>
            prev.isBeginning === swiper.isBeginning && prev.isEnd === swiper.isEnd
                ? prev
                : { isBeginning: swiper.isBeginning, isEnd: swiper.isEnd }
        );
    }, []);

    const swiperNavProps = useMemo(
        () => ({
            onSwiper: (swiper) => {
                setSwiperInstance(swiper);
                syncNavState(swiper);
            },
            onAfterInit: syncNavState,
            onSlideChange: syncNavState,
            onReachBeginning: syncNavState,
            onReachEnd: syncNavState,
            onFromEdge: syncNavState,
            onResize: syncNavState,
            onBreakpoint: syncNavState,
            onSlidesLengthChange: syncNavState,
        }),
        [syncNavState]
    );

    return { swiperInstance, navState, swiperNavProps };
};

export default useSwiperNav;
