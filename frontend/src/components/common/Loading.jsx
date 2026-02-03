import React from 'react';

const Loading = () => {
    return (
        <div className="flex justify-center items-center h-full w-full min-h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        </div>
    );
};

export default Loading;
