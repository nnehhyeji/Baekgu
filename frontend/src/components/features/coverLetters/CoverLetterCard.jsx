import React from 'react';

const CoverLetterCard = ({ coverLetter, onClick }) => {
    return (
        <div
            onClick={onClick}
            className="flex flex-col border border-gray-200 bg-white rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer group"
        >
            <div className="p-6 flex flex-col h-full justify-between">
                <div>
                    <div className="flex justify-between items-start mb-4">
                        <div className={`px-2 py-1 rounded text-xs font-bold ${coverLetter.status === 'WRITING' ? 'bg-blue-50 text-blue-700' :
                                coverLetter.status === 'COMPLETED' ? 'bg-green-50 text-green-700' :
                                    coverLetter.status === 'PASSED' ? 'bg-indigo-50 text-indigo-700' :
                                        coverLetter.status === 'FAILED' ? 'bg-red-50 text-red-700' :
                                            'bg-gray-50 text-gray-600'
                            }`}>
                            {
                                coverLetter.status === 'WRITING' ? '작성 중' :
                                    coverLetter.status === 'COMPLETED' ? '작성 완료' :
                                        coverLetter.status === 'PASSED' ? '합격' :
                                            coverLetter.status === 'FAILED' ? '불합격' :
                                                '-'
                            }
                        </div>
                        <span className="text-gray-400 text-xs">
                            마지막 수정: {coverLetter.lastModified}
                        </span>
                    </div>

                    <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors line-clamp-1">
                        {coverLetter.title}
                    </h3>
                    <p className="text-gray-600 text-sm mb-4 line-clamp-1">
                        {coverLetter.company}
                    </p>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
                    <button className="px-4 py-2 bg-white border border-gray-200 text-gray-600 text-sm rounded hover:bg-gray-50 transition-colors">
                        이어서 작성
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CoverLetterCard;
