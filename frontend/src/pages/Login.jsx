import React from 'react';
import { Link } from 'react-router-dom';

const Login = () => {
    return (
        <div className="w-full h-[calc(100vh-64px)] flex flex-col gap-4 items-center justify-center bg-gray-50">
            <h1 className="text-2xl font-bold text-gray-800">로그인 페이지</h1>
            <Link to="/signup" className="text-blue-500 hover:underline">회원가입 하러가기</Link>
        </div>
    );
};

export default Login;
