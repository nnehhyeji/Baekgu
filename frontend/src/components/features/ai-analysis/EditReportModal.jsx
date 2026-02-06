import React, { useState, useEffect } from 'react';
import Modal from '../../common/Modal';

const EditReportModal = ({ isOpen, onClose, onSubmit, initialTitle }) => {
    const [title, setTitle] = useState('');

    useEffect(() => {
        setTitle(initialTitle || '');
    }, [initialTitle, isOpen]);

    const handleSubmit = () => {
        if (!title.trim()) {
            alert("이름을 입력해주세요.");
            return;
        }
        onSubmit(title);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="리포트 이름 수정"
            footer={
                <>
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        취소
                    </button>
                    <button
                        onClick={handleSubmit}
                        className="px-4 py-2 text-sm font-medium text-white bg-black rounded-lg hover:bg-gray-800 transition-colors"
                    >
                        저장
                    </button>
                </>
            }
        >
            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-700">리포트 이름</label>
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-black transition-all"
                    placeholder="리포트 이름을 입력하세요"
                    autoFocus
                />
            </div>
        </Modal>
    );
};

export default EditReportModal;
