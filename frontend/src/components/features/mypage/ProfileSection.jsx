import React from 'react';
import { Mail, Github, MapPin, Calendar, Camera } from 'lucide-react';

const ProfileSection = () => {
    return (
        <div className="flex flex-col items-center sm:items-start max-w-xs">
            {/* Profile Image & Badge */}
            <div className="relative mb-4">
                <div className="w-32 h-32 rounded-full bg-[#A3B18A] flex items-center justify-center text-white text-5xl font-light">
                    j
                </div>
                <button className="absolute bottom-0 right-0 p-2 bg-[#D9E3CC] rounded-full border-2 border-white text-[#5F6C4B] hover:bg-[#C5D1B8] transition-colors">
                    <Camera size={18} />
                </button>
            </div>

            {/* Name & Greeting */}
            <h2 className="text-2xl font-bold text-gray-900 mb-1">jerry</h2>
            <p className="text-sm text-gray-600 mb-6 font-medium">안나루 반가워 취업하자</p>

            {/* Info List */}
            <div className="flex flex-col space-y-3 w-full">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Mail size={16} />
                    <span className="underline decoration-gray-300 underline-offset-2">hyejiyang214@gmail.com</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Github size={16} />
                    <a href="https://github.com/nnehhyeji" target="_blank" rel="noopener noreferrer" className="underline decoration-gray-300 underline-offset-2 break-all">
                        https://github.com/nnehhyeji
                    </a>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <MapPin size={16} />
                    <span>서울특별시</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Calendar size={16} />
                    <span>2026년 1월 가입</span>
                </div>
            </div>
        </div>
    );
};

export default ProfileSection;
