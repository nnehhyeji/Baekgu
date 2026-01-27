import React from 'react';

const Button = ({ children, variant = 'primary', className = '', ...props }) => {
    const baseStyles = "w-full py-3 px-4 rounded-full flex items-center justify-center gap-2 font-medium transition-colors duration-200 cursor-pointer text-sm";

    const variants = {
        primary: "bg-[#9FAA7C] text-white hover:bg-[#8F996F]",
        outline: "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50",
        "outline-gray": "bg-white border border-[#7A7777] text-gray-700 hover:bg-gray-50",
    };

    return (
        <button
            className={`${baseStyles} ${variants[variant]} ${className}`}
            {...props}
        >
            {children}
        </button>
    );
};

export default Button;
