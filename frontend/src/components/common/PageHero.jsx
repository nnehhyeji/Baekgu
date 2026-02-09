import React from 'react';

const PageHero = ({
    title,
    description,
    cloudImage,  // e.g. "/bluecloud.svg" or "/pinkcloud.svg"
    cloudAlt = "Cloud"
}) => {
    return (
        <div className="w-full bg-black flex justify-center items-center overflow-hidden mt-8 mb-4">
            <div className="relative w-[1440px] h-[400px] shrink-0 origin-top transform md:scale-[0.8] sm:scale-[0.5] scale-[0.45] flex items-center justify-between px-[210px]">
                {/* Left: IF Logo */}
                <div className="flex-shrink-0 z-20 relative animate-fly-in" style={{ opacity: 0, animationFillMode: 'forwards' }}>
                    <img src="/IF.svg" alt="IF Logo" className="w-[225px] object-contain" />
                </div>

                {/* Center: Cloud */}
                <div className="absolute left-[43%] top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center animate-fly-in" style={{ animationDelay: '0.2s', opacity: 0, animationFillMode: 'forwards' }}>
                    <div className="relative w-[500px] h-[500px] flex items-center justify-center">
                        {/* Cloud - z-index 0 */}
                        <img src={cloudImage} alt={cloudAlt} className="absolute w-[315px] object-contain z-0" />
                    </div>
                </div>

                {/* Right: Text */}
                <div className="text-right z-10 animate-fly-in" style={{ animationDelay: '0.4s', opacity: 0, animationFillMode: 'forwards' }}>
                    <h1 className="text-[40px] font-bold leading-tight mb-4 font-['Wix_Madefor_Text'] text-white">
                        {title}
                    </h1>
                    <p className="text-[24px] font-bold leading-normal font-['Wix_Madefor_Text'] text-white opacity-90 whitespace-pre-line">
                        {description}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default PageHero;
