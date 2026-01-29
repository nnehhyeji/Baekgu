import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const CoverLetterWrite = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const job = location.state?.job;

    return (
        <div className="min-h-screen bg-gray-50 pt-20 px-4">
            <div className="max-w-4xl mx-auto bg-white rounded-lg shadow p-8">
                <h1 className="text-2xl font-bold mb-4">자기소개서 작성</h1>
                {job ? (
                    <div className="mb-6 p-4 bg-blue-50 rounded border border-blue-100">
                        <p className="font-bold text-lg text-blue-900">{job.company}</p>
                        <p className="text-blue-800">{job.title}</p>
                    </div>
                ) : (
                    <p className="text-red-500 mb-6">선택된 공고가 없습니다.</p>
                )}

                <div className="space-y-4">
                    <textarea
                        className="w-full h-96 p-4 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                        placeholder="자유롭게 자기소개서를 작성해주세요."
                    ></textarea>

                    <div className="flex justify-end gap-2">
                        <button
                            onClick={() => navigate(-1)}
                            className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                        >
                            취소
                        </button>
                        <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                            저장하기
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CoverLetterWrite;
