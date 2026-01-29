import React from 'react';

const Home = () => {
    return (
        <div className="w-full h-[calc(100vh-64px)] flex flex-col">
            {/* Top Section - White Background */}
            <div className="flex-1 bg-white flex flex-col items-center justify-center pt-20 pb-20">
                <h1 className="text-center text-3xl md:text-4xl font-normal leading-relaxed text-gray-900">
                    합격의 힘을 모두에게.<br />
                    누구나 마주할 준비의 어려움, 백구가 바꿉니다.
                </h1>
            </div>

            {/* Bottom Section - Olive Green Background */}
            <div className="flex-[1.5] bg-[#9FAA7C] w-full">
                {/* Existing content or empty as per design */}
            </div>
        </div>
    );
};

export default Home;
