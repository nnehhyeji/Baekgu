import React, { useState, useEffect } from 'react';

const DeadlineCard = ({ job, onClick }) => {
    const [timeLeft, setTimeLeft] = useState('');

    useEffect(() => {
        const calculateTimeLeft = () => {
            if (!job.endDate) {
                setTimeLeft("상시채용");
                return;
            }

            const now = new Date();
            const end = new Date(job.endDate);
            const diff = end - now;

            if (diff <= 0) {
                setTimeLeft("마감");
                return;
            }

            // 24시간(ms) = 24 * 60 * 60 * 1000 = 86400000
            if (diff < 86400000) {
                const hours = Math.floor(diff / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                setTimeLeft(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
            } else {
                const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
                setTimeLeft(`D-${days}`);
            }
        };

        calculateTimeLeft();
        const timer = setInterval(calculateTimeLeft, 1000);

        return () => clearInterval(timer);
    }, [job.endDate]);

    return (
        <div
            onClick={onClick}
            className="w-full h-[180px] bg-white rounded-[10px] flex flex-col items-center justify-center p-4 cursor-pointer hover:shadow-lg transition-shadow"
        >
            {/* D-Day / Timer Badge */}
            <div className="mb-4 px-4 py-1 rounded-full font-noto font-medium text-[16px] bg-[#FF6E70] text-[#FFF4F4]">
                {timeLeft}
            </div>

            {/* Company Name */}
            <h4 className="font-noto font-normal text-[18px] text-center text-black line-clamp-1 w-full px-2">
                {job.companyName}
            </h4>
            <p className="font-wix text-[14px] text-gray-500 line-clamp-1 mt-1">
                {job.recruitTitle}
            </p>
        </div>
    );
};

export default DeadlineCard;
